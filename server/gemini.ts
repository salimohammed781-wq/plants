import { GoogleGenAI, Type } from '@google/genai';

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface WeatherContextPayload {
  locationName?: string;
  tempC?: number;
  humidity?: number;
  uvIndex?: number;
  conditionText?: string;
}

export interface DiagnoseInput {
  imageBase64: string;
  mimeType: string;
  userNotes?: string;
  lang?: 'ar' | 'en';
  weatherContext?: WeatherContextPayload;
}

export async function diagnosePlantImage(input: DiagnoseInput) {
  const ai = getClient();
  const lang = input.lang === 'en' ? 'en' : 'ar';

  const cleanBase64 = input.imageBase64.replace(/^data:[^;]+;base64,/, '');
  const mimeType = input.mimeType || 'image/jpeg';

  const weatherLine = input.weatherContext?.locationName
    ? lang === 'en'
      ? `Current local weather in ${input.weatherContext.locationName}: ${input.weatherContext.tempC}°C, humidity ${input.weatherContext.humidity}%, UV index ${input.weatherContext.uvIndex}, condition: ${input.weatherContext.conditionText}.`
      : `حالة الطقس المحلية الحالية في ${input.weatherContext.locationName}: الحرارة ${input.weatherContext.tempC}°م، الرطوبة ${input.weatherContext.humidity}%، مؤشر الأشعة فوق البنفسجية ${input.weatherContext.uvIndex}، الجو: ${input.weatherContext.conditionText}.`
    : '';

  const prompt =
    lang === 'en'
      ? [
          'You are an expert indoor botanist and horticulturist in the "Nabtati" app.',
          'Analyze the attached plant photo accurately in clear, helpful English.',
          weatherLine,
          input.userNotes ? `User notes: ${input.userNotes}` : '',
          'Identify the plant species, current health status, visible issues or pests or watering/light mistakes on the leaves or soil, and provide prioritized practical solutions plus exact watering and sunlight schedules.',
          'For healthStatus choose strictly one of: healthy, attention, or critical.',
          'For sunlightPlan.level choose strictly one of: low, indirect, partial, or direct.',
        ]
          .filter(Boolean)
          .join('\n')
      : [
          'أنت خبير نباتات منزلية ومهندس زراعي متخصص في تطبيق "نبتتي".',
          'قم بتحليل صورة النبتة المرفقة بدقة عالية باللغة العربية الفصحى المبسطة.',
          weatherLine,
          input.userNotes ? `ملاحظات المستخدم حول النبتة: ${input.userNotes}` : '',
          'حدد نوع النبتة، حالتها الصحية الحالية، المشكلات أو الآفات أو أخطاء الري/الضوء الظاهرة على الأوراق أو التربة، وقدّم حلولاً عملية مرقمة وخطتي ري وإضاءة شمسية دقيقة.',
          'في حقل healthStatus اختر فقط إحدى القيم: healthy أو attention أو critical.',
          'في حقل sunlightPlan.level اختر فقط إحدى القيم: low أو indirect أو partial أو direct.',
        ]
          .filter(Boolean)
          .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: cleanBase64,
          },
        },
        { text: prompt },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          identifiedNameAr: {
            type: Type.STRING,
            description: lang === 'en' ? 'Common plant name in English' : 'الاسم الشائع للنبتة بالعربية',
          },
          scientificName: { type: Type.STRING },
          healthStatus: { type: Type.STRING, description: 'healthy | attention | critical' },
          confidenceLabelAr: {
            type: Type.STRING,
            description: lang === 'en' ? 'Diagnostic clarity note in English' : 'درجة وضوح التشخيص بالعربية',
          },
          summaryAr: {
            type: Type.STRING,
            description: lang === 'en' ? 'Two-sentence health summary in English' : 'ملخص الحالة الصحية للنبتة في جملتين',
          },
          detectedIssues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                titleAr: { type: Type.STRING },
                severityAr: { type: Type.STRING },
                causeAr: { type: Type.STRING },
              },
              required: ['titleAr', 'severityAr', 'causeAr'],
            },
          },
          solutionsAr: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          wateringPlan: {
            type: Type.OBJECT,
            properties: {
              intervalDays: { type: Type.INTEGER },
              amountLabelAr: { type: Type.STRING },
              soilCheckAr: { type: Type.STRING },
            },
            required: ['intervalDays', 'amountLabelAr', 'soilCheckAr'],
          },
          sunlightPlan: {
            type: Type.OBJECT,
            properties: {
              level: { type: Type.STRING, description: 'low | indirect | partial | direct' },
              labelAr: { type: Type.STRING },
              dailyHours: { type: Type.STRING },
              idealLux: { type: Type.STRING },
              windowAdviceAr: { type: Type.STRING },
            },
            required: ['level', 'labelAr', 'dailyHours', 'idealLux', 'windowAdviceAr'],
          },
          immediateActionAr: {
            type: Type.STRING,
            description: lang === 'en' ? 'Most important step to take today in English' : 'أهم خطوة يجب فعلها اليوم',
          },
        },
        required: [
          'identifiedNameAr',
          'scientificName',
          'healthStatus',
          'confidenceLabelAr',
          'summaryAr',
          'detectedIssues',
          'solutionsAr',
          'wateringPlan',
          'sunlightPlan',
          'immediateActionAr',
        ],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText);

  const normalizedStatus =
    parsed.healthStatus === 'healthy' ||
    parsed.healthStatus === 'attention' ||
    parsed.healthStatus === 'critical'
      ? parsed.healthStatus
      : 'attention';

  const normalizedSunLevel =
    parsed.sunlightPlan?.level === 'low' ||
    parsed.sunlightPlan?.level === 'indirect' ||
    parsed.sunlightPlan?.level === 'partial' ||
    parsed.sunlightPlan?.level === 'direct'
      ? parsed.sunlightPlan.level
      : 'indirect';

  return {
    ...parsed,
    healthStatus: normalizedStatus,
    sunlightPlan: {
      ...parsed.sunlightPlan,
      level: normalizedSunLevel,
    },
  };
}

export interface PlantAgentInput {
  plant: {
    nickname: string;
    nameAr: string;
    scientificName: string;
    roomAr: string;
    windowDirection: string;
    distanceFromWindowM: number;
    healthStatus: string;
    wateringIntervalDays: number;
    amountMl: number;
    lastWateredAt: string;
    sunLevel: string;
    dailyHoursMin: number;
    dailyHoursMax: number;
    notesAr?: string;
    latestDiagnosisSummary?: string;
    recentLogs?: string[];
  };
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  userMessage: string;
  imageBase64?: string;
  mimeType?: string;
  lang?: 'ar' | 'en';
  weatherContext?: WeatherContextPayload;
}

export async function askPlantAgent(input: PlantAgentInput) {
  const ai = getClient();
  const lang = input.lang === 'en' ? 'en' : 'ar';
  const p = input.plant;

  const weatherLine = input.weatherContext?.locationName
    ? lang === 'en'
      ? `- Local weather (${input.weatherContext.locationName}): ${input.weatherContext.tempC}°C, ${input.weatherContext.humidity}% humidity, UV ${input.weatherContext.uvIndex}, ${input.weatherContext.conditionText}.`
      : `- الطقس المحلي (${input.weatherContext.locationName}): الحرارة ${input.weatherContext.tempC}°م، الرطوبة ${input.weatherContext.humidity}%، مؤشر الأشعة ${input.weatherContext.uvIndex}، الحالة: ${input.weatherContext.conditionText}.`
    : '';

  const systemInstruction =
    lang === 'en'
      ? [
          `You are the dedicated personal AI care agent for "${p.nickname}" (${p.nameAr} - ${p.scientificName}) inside the Nabtati app.`,
          'Respond warmly, clearly, and practically in English based on this specific plant profile and live local weather:',
          `- Placement: ${p.roomAr}, near a ${p.windowDirection} window at ${p.distanceFromWindowM}m distance.`,
          `- Health status: ${p.healthStatus}.`,
          `- Watering schedule: every ${p.wateringIntervalDays} days (~${p.amountMl} ml). Last watered: ${p.lastWateredAt}.`,
          `- Light target: ${p.dailyHoursMin}-${p.dailyHoursMax} hrs/day (${p.sunLevel}).`,
          weatherLine,
          p.latestDiagnosisSummary ? `- Latest diagnosis: ${p.latestDiagnosisSummary}` : '',
          p.recentLogs && p.recentLogs.length > 0 ? `- Recent logs: ${p.recentLogs.slice(0, 4).join(' | ')}` : '',
          'Give direct, actionable advice for today. If the watering frequency or health status should change, suggest it in the JSON fields; otherwise leave suggestedHealthStatus as "none" and suggestedWateringDays as 0.',
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `أنت الوكيل الذكي الشخصي المخصص لنبتة "${p.nickname}" (${p.nameAr} - ${p.scientificName}) داخل تطبيق "نبتتي".`,
          'تحدث بصيغة دافئة وخبيرة وعملية باللغة العربية، واعتمد حصرياً على بيانات هذه النبتة وظروفها المنزلية والطقس الحالي:',
          `- الموقع في المنزل: ${p.roomAr}، بجوار نافذة (${p.windowDirection}) على بعد ${p.distanceFromWindowM} متر.`,
          `- الحالة الصحية الحالية: ${p.healthStatus}.`,
          `- جدول الري المضبوط: كل ${p.wateringIntervalDays} أيام بمقدار ${p.amountMl} مل تقريباً. آخر ري مسجل: ${p.lastWateredAt}.`,
          `- احتياج الضوء المستهدف: ${p.dailyHoursMin} إلى ${p.dailyHoursMax} ساعات يومياً (مستوى: ${p.sunLevel}).`,
          weatherLine,
          p.latestDiagnosisSummary ? `- ملخص آخر تشخيص: ${p.latestDiagnosisSummary}` : '',
          p.recentLogs && p.recentLogs.length > 0 ? `- آخر سجلات العناية: ${p.recentLogs.slice(0, 4).join(' | ')}` : '',
          'قدم إجابة مباشرة وخطوات عملية قابلة للتنفيذ اليوم. إذا وجدت أن جدول الري الحالي أو الحالة الصحية تستدعي التحديث، اقترح القيمة الجديدة في حقول JSON، وإلا اترك suggestedHealthStatus كـ none و suggestedWateringDays كـ 0.',
        ]
          .filter(Boolean)
          .join('\n');

  const conversationLines = input.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? (lang === 'en' ? 'User' : 'المستخدم') : (lang === 'en' ? 'Plant Agent' : 'وكيل النبتة')}: ${m.text}`)
    .join('\n');

  const textPrompt = [
    conversationLines ? `${lang === 'en' ? 'Previous conversation' : 'سياق المحادثة السابقة'}:\n${conversationLines}` : '',
    `${lang === 'en' ? 'Current question' : 'رسالة المستخدم الحالية'}: ${input.userMessage}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (input.imageBase64) {
    parts.push({
      inlineData: {
        mimeType: input.mimeType || 'image/jpeg',
        data: input.imageBase64.replace(/^data:[^;]+;base64,/, ''),
      },
    });
  }
  parts.push({ text: textPrompt });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          replyAr: {
            type: Type.STRING,
            description: lang === 'en' ? 'Personalized plant agent response in English' : 'رد وكيل النبتة المخصص والعملي بالعربية',
          },
          suggestedActionTitleAr: {
            type: Type.STRING,
            description: lang === 'en' ? 'Short action title if applicable, or empty string' : 'عنوان نصيحة أو إجراء سريع قصير إن وجد، أو نص فارغ',
          },
          suggestedHealthStatus: {
            type: Type.STRING,
            description: 'none | healthy | attention | critical',
          },
          suggestedWateringDays: {
            type: Type.INTEGER,
            description: 'Recommended watering interval in days, or 0 if unchanged',
          },
        },
        required: ['replyAr', 'suggestedActionTitleAr', 'suggestedHealthStatus', 'suggestedWateringDays'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  return JSON.parse(rawText);
}
