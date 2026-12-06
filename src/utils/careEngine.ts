import type {
  AppLanguage,
  PlantSpecies,
  SmartAlert,
  SunLevel,
  UserPlant,
  WindowDirection,
} from '../types/plant';

export const WINDOW_DIRECTION_LABELS: Record<WindowDirection, string> = {
  south: 'جنوبية (شمس قوية معظم اليوم)',
  east: 'شرقية (شمس صباح لطيفة)',
  west: 'غربية (شمس عصر دافئة)',
  north: 'شمالية (ضوء ساطع غير مباشر)',
};

export const WINDOW_SHORT_LABELS: Record<WindowDirection, string> = {
  south: 'جنوبية',
  east: 'شرقية',
  west: 'غربية',
  north: 'شمالية',
};

export const SUN_LEVEL_LABELS: Record<SunLevel, string> = {
  low: 'ضوء خافت',
  indirect: 'ضوء ساطع غير مباشر',
  partial: 'شمس جزئية',
  direct: 'شمس مباشرة',
};

export function estimateHomeLightProfile(
  direction: WindowDirection,
  distanceM: number,
  lang: AppLanguage = 'ar'
): {
  estimatedLux: number;
  directHours: number;
  qualityLabelAr: string;
} {
  const baseLuxByWindow: Record<WindowDirection, number> = {
    south: 28000,
    west: 21000,
    east: 16000,
    north: 5500,
  };
  const directHoursByWindow: Record<WindowDirection, number> = {
    south: 6.5,
    west: 4.5,
    east: 3.5,
    north: 0.5,
  };

  const clampedDist = Math.max(0.2, Math.min(6, distanceM));
  const attenuation = 1 / Math.pow(1 + clampedDist * 0.65, 1.7);
  const estimatedLux = Math.round(baseLuxByWindow[direction] * attenuation);
  const directHours = Number(
    Math.max(0, directHoursByWindow[direction] * (clampedDist <= 1.2 ? 1 : 1 / clampedDist)).toFixed(1)
  );

  let qualityLabelAr = lang === 'en' ? 'Low Light' : 'إضاءة خافتة';
  if (estimatedLux >= 12000) qualityLabelAr = lang === 'en' ? 'Strong Direct Sun' : 'شمس مباشرة قوية';
  else if (estimatedLux >= 5500) qualityLabelAr = lang === 'en' ? 'Very Bright Light' : 'ضوء ساطع جداً';
  else if (estimatedLux >= 2000) qualityLabelAr = lang === 'en' ? 'Bright Indirect' : 'ضوء ساطع غير مباشر';
  else if (estimatedLux >= 900) qualityLabelAr = lang === 'en' ? 'Medium Light' : 'ضوء متوسط';

  return { estimatedLux, directHours, qualityLabelAr };
}

export function evaluateSunCompatibility(
  plant: Pick<
    UserPlant,
    'sunLevel' | 'idealLuxMin' | 'idealLuxMax' | 'dailyHoursMin' | 'windowDirection' | 'distanceFromWindowM'
  >,
  lang: AppLanguage = 'ar'
): {
  status: 'optimal' | 'low' | 'excess';
  titleAr: string;
  adviceAr: string;
  estimatedLux: number;
  directHours: number;
} {
  const { estimatedLux, directHours } = estimateHomeLightProfile(
    plant.windowDirection,
    plant.distanceFromWindowM,
    lang
  );

  if (estimatedLux < plant.idealLuxMin * 0.75) {
    return {
      status: 'low',
      titleAr: lang === 'en' ? 'Light below ideal target' : 'الإضاءة أقل من الاحتياج المثالي',
      adviceAr:
        lang === 'en'
          ? `Estimated light (${estimatedLux.toLocaleString('en-US')} Lux) is below the ${plant.idealLuxMin.toLocaleString('en-US')} Lux target. Move closer to the window or try an east/south exposure.`
          : `الضوء المقدر حالياً (${estimatedLux.toLocaleString('en-US')} لوكس) أضعف من المطلوب (${plant.idealLuxMin.toLocaleString('en-US')} لوكس). قرّب النبتة من النافذة أو انقلها لواجهة شرقية/جنوبية.`,
      estimatedLux,
      directHours,
    };
  }

  if (estimatedLux > plant.idealLuxMax * 1.25 && plant.sunLevel !== 'direct') {
    return {
      status: 'excess',
      titleAr: lang === 'en' ? 'Excessive direct sun exposure' : 'تعرض زائد لأشعة الشمس',
      adviceAr:
        lang === 'en'
          ? `Estimated intensity (${estimatedLux.toLocaleString('en-US')} Lux) may scorch leaf tips. Step the pot back slightly or filter with a sheer curtain.`
          : `الإضاءة (${estimatedLux.toLocaleString('en-US')} لوكس) قد تسبب احتراق أطراف الأوراق. أبعد الأصيص قليلاً أو ضع ستارة شيفون رقيقة.`,
      estimatedLux,
      directHours,
    };
  }

  return {
    status: 'optimal',
    titleAr: lang === 'en' ? 'Ideal light & sun placement' : 'موقع الشمس والضوء مثالي',
    adviceAr:
      lang === 'en'
        ? `Estimated light (${estimatedLux.toLocaleString('en-US')} Lux) matches this plant's daily need (${plant.dailyHoursMin}+ hrs/day).`
        : `الإضاءة المقدرة (${estimatedLux.toLocaleString('en-US')} لوكس) تتوافق بدقة مع احتياج النبتة (${plant.dailyHoursMin}+ ساعات يومياً).`,
    estimatedLux,
    directHours,
  };
}

export function getDaysUntilNextWatering(
  plant: Pick<UserPlant, 'lastWateredAt' | 'wateringIntervalDays'>
): number {
  const last = new Date(plant.lastWateredAt).getTime();
  const next = last + plant.wateringIntervalDays * 24 * 60 * 60 * 1000;
  const diffMs = next - Date.now();
  return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
}

export function getWateringProgressPercent(
  plant: Pick<UserPlant, 'lastWateredAt' | 'wateringIntervalDays'>
): number {
  const last = new Date(plant.lastWateredAt).getTime();
  const totalMs = Math.max(1, plant.wateringIntervalDays) * 24 * 60 * 60 * 1000;
  const elapsed = Math.max(0, Date.now() - last);
  return Math.min(100, Math.round((elapsed / totalMs) * 100));
}

export function formatRelativeArabicDate(isoDate: string, lang: AppLanguage = 'ar'): string {
  const diffDays = Math.floor((Date.now() - new Date(isoDate).getTime()) / (24 * 60 * 60 * 1000));
  if (lang === 'en') {
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
  }
  if (diffDays <= 0) return 'اليوم';
  if (diffDays === 1) return 'أمس';
  if (diffDays === 2) return 'منذ يومين';
  if (diffDays <= 10) return `منذ ${diffDays} أيام`;
  return `منذ ${diffDays} يوماً`;
}

export function computeSmartAlerts(plants: UserPlant[], lang: AppLanguage = 'ar'): SmartAlert[] {
  const alerts: SmartAlert[] = [];

  for (const plant of plants) {
    const daysLeft = getDaysUntilNextWatering(plant);

    if (daysLeft < 0) {
      alerts.push({
        id: `water-overdue-${plant.id}`,
        plantId: plant.id,
        plantNameAr: plant.nickname,
        priority: 'urgent',
        category: 'water',
        titleAr:
          lang === 'en'
            ? `${plant.nickname} is overdue for watering`
            : `تأخر موعد ري ${plant.nickname}`,
        descriptionAr:
          lang === 'en'
            ? `Overdue by ${Math.abs(daysLeft)} day(s). Check top soil moisture and water ~${plant.amountMl} ml.`
            : `تجاوزت موعد الري بـ ${Math.abs(daysLeft)} ${Math.abs(daysLeft) === 1 ? 'يوم' : 'أيام'}. تفقد رطوبة أعلى التربة واسقِ نحو ${plant.amountMl} مل.`,
        actionLabelAr: lang === 'en' ? 'Water Now' : 'تسجيل الري الآن',
      });
    } else if (daysLeft === 0) {
      alerts.push({
        id: `water-today-${plant.id}`,
        plantId: plant.id,
        plantNameAr: plant.nickname,
        priority: 'today',
        category: 'water',
        titleAr:
          lang === 'en'
            ? `Water ${plant.nickname} today`
            : `موعد ري ${plant.nickname} اليوم`,
        descriptionAr:
          lang === 'en'
            ? `Scheduled every ${plant.wateringIntervalDays} days (~${plant.amountMl} ml).`
            : `حان موعد الري الدوري كل ${plant.wateringIntervalDays} أيام (${plant.amountMl} مل تقريباً).`,
        actionLabelAr: lang === 'en' ? 'Mark Watered' : 'تم الري',
      });
    } else if (daysLeft === 1) {
      alerts.push({
        id: `water-tomorrow-${plant.id}`,
        plantId: plant.id,
        plantNameAr: plant.nickname,
        priority: 'upcoming',
        category: 'water',
        titleAr:
          lang === 'en'
            ? `Water ${plant.nickname} tomorrow`
            : `ري ${plant.nickname} غداً`,
        descriptionAr:
          lang === 'en'
            ? '1 day left until the next scheduled watering.'
            : 'تبقّى يوم واحد على موعد الري القادم.',
        actionLabelAr: lang === 'en' ? 'View Plant' : 'عرض النبتة',
      });
    }

    if (plant.healthStatus === 'critical' || plant.healthStatus === 'attention') {
      alerts.push({
        id: `health-${plant.id}`,
        plantId: plant.id,
        plantNameAr: plant.nickname,
        priority: plant.healthStatus === 'critical' ? 'urgent' : 'today',
        category: 'health',
        titleAr:
          lang === 'en'
            ? plant.healthStatus === 'critical'
              ? `Urgent health check: ${plant.nickname}`
              : `Routine health review: ${plant.nickname}`
            : plant.healthStatus === 'critical'
              ? `متابعة صحية عاجلة لـ ${plant.nickname}`
              : `فحص دوري لحالة ${plant.nickname}`,
        descriptionAr:
          plant.latestDiagnosis?.immediateActionAr ||
          (lang === 'en'
            ? 'Review leaves and soil moisture with this plant’s dedicated AI agent.'
            : 'تحتاج النبتة لمراجعة حالة الأوراق والتربة عبر وكيل العناية الذكي.'),
        actionLabelAr: lang === 'en' ? 'Ask Agent' : 'استشارة الوكيل',
      });
    }

    const sunCheck = evaluateSunCompatibility(plant, lang);
    if (sunCheck.status !== 'optimal') {
      alerts.push({
        id: `sun-${plant.id}`,
        plantId: plant.id,
        plantNameAr: plant.nickname,
        priority: 'tip',
        category: 'sun',
        titleAr: `${sunCheck.titleAr}: ${plant.nickname}`,
        descriptionAr: sunCheck.adviceAr,
        actionLabelAr: lang === 'en' ? 'Adjust Light' : 'ضبط الإضاءة',
      });
    }

    const lastRotated = plant.lastRotatedAt ? new Date(plant.lastRotatedAt).getTime() : 0;
    const daysSinceRotate = Math.floor((Date.now() - lastRotated) / (24 * 60 * 60 * 1000));
    if (!plant.lastRotatedAt || daysSinceRotate >= 10) {
      alerts.push({
        id: `rotate-${plant.id}`,
        plantId: plant.id,
        plantNameAr: plant.nickname,
        priority: 'tip',
        category: 'rotate',
        titleAr:
          lang === 'en'
            ? `Rotate ${plant.nickname} toward light`
            : `تدوير أصيص ${plant.nickname} نحو الضوء`,
        descriptionAr:
          lang === 'en'
            ? 'Turning the pot a quarter-turn promotes even foliage growth and prevents leaning.'
            : 'تدوير النبتة ربع دورة يضمن نمواً متماثلاً للأوراق ويمنع ميلان الساق.',
        actionLabelAr: lang === 'en' ? 'Mark Rotated' : 'تم التدوير',
      });
    }
  }

  const priorityRank: Record<SmartAlert['priority'], number> = {
    urgent: 0,
    today: 1,
    upcoming: 2,
    tip: 3,
  };

  return alerts.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
}

export function createUserPlantFromSpecies(
  species: PlantSpecies,
  options?: {
    nickname?: string;
    roomAr?: string;
    windowDirection?: WindowDirection;
    distanceFromWindowM?: number;
    daysAgoWatered?: number;
  }
): UserPlant {
  const daysAgo = options?.daysAgoWatered ?? 3;
  const lastWateredAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
  const id = `plant-${species.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const nickname = options?.nickname?.trim() || species.nameAr.split('(')[0].trim();

  return {
    id,
    speciesId: species.id,
    nickname,
    nameAr: species.nameAr,
    scientificName: species.scientificName,
    roomAr: options?.roomAr || 'غرفة المعيشة',
    windowDirection: options?.windowDirection || species.sunlight.idealWindows[0] || 'east',
    distanceFromWindowM: options?.distanceFromWindowM ?? 1.2,
    photoUrl: species.imageUrl,
    leafMotif: species.leafMotif,
    motifColor: species.motifColor,
    healthStatus: 'healthy',
    wateringIntervalDays: species.watering.summerDays,
    amountMl: species.watering.amountMl,
    lastWateredAt,
    lastRotatedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    sunLevel: species.sunlight.level,
    dailyHoursMin: species.sunlight.dailyHoursMin,
    dailyHoursMax: species.sunlight.dailyHoursMax,
    idealLuxMin: species.sunlight.idealLuxMin,
    idealLuxMax: species.sunlight.idealLuxMax,
    careLogs: [
      {
        id: `log-${Date.now()}`,
        type: 'water',
        timestamp: lastWateredAt,
        noteAr: `إضافة النبتة وتسجيل آخر ري (${species.watering.amountMl} مل)`,
      },
    ],
    agentMessages: [
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toISOString(),
        text: `أهلاً بك! أنا الوكيل الذكي الخاص بنبتة "${nickname}". أتابع معك جدول الري كل ${species.watering.summerDays} أيام واحتياجها من الضوء (${species.sunlight.labelAr}). اسألني عن أي تغيّر تلاحظه في أوراقها أو موقعها!`,
      },
    ],
  };
}
