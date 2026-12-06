import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Droplets,
  ImagePlus,
  Loader2,
  RotateCw,
  Send,
  Sparkles,
  Sprout,
  Sun,
  Trash2,
} from 'lucide-react';
import { getSunLevelLabel, getUiText, getWindowLabel } from '../i18n/translations';
import type {
  AppLanguage,
  HealthStatus,
  UserPlant,
  WeatherData,
  WindowDirection,
} from '../types/plant';
import {
  evaluateSunCompatibility,
  formatRelativeArabicDate,
  getDaysUntilNextWatering,
} from '../utils/careEngine';
import { compressImageDataUrl, safeParseApiResponse } from '../utils/imageUtils';
import { PlantVisual } from './PlantVisual';

interface PlantDetailAgentViewProps {
  plant: UserPlant;
  lang: AppLanguage;
  weather: WeatherData | null;
  onBack: () => void;
  onUpdatePlant: (updated: UserPlant) => void;
  onDeletePlant: (plantId: string) => void;
  onWaterPlant: (plantId: string) => void;
  onRotatePlant: (plantId: string) => void;
}

const QUICK_PROMPTS_AR = [
  'ما أفضل جدول عناية لها هذا الأسبوع بناءً على حالتها والطقس؟',
  'هل إضاءة وموقع النافذة الحالية مناسبة لها؟',
  'لاحظت تغيّراً في لون بعض الأوراق، ما السبب المحتمل؟',
];

const QUICK_PROMPTS_EN = [
  'What is the best care routine for this week given its condition and local weather?',
  'Is its current window direction and distance right for its light needs?',
  'I noticed some leaf discoloration — what could be causing it?',
];

export function PlantDetailAgentView({
  plant,
  lang,
  weather,
  onBack,
  onUpdatePlant,
  onDeletePlant,
  onWaterPlant,
  onRotatePlant,
}: PlantDetailAgentViewProps) {
  const t = getUiText(lang);
  const quickPrompts = lang === 'en' ? QUICK_PROMPTS_EN : QUICK_PROMPTS_AR;
  const BackArrow = lang === 'en' ? ArrowLeft : ArrowRight;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [question, setQuestion] = useState('');
  const [attachedPhoto, setAttachedPhoto] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [suggestedUpdate, setSuggestedUpdate] = useState<{
    healthStatus?: HealthStatus;
    wateringDays?: number;
    titleAr?: string;
  } | null>(null);

  const daysLeft = getDaysUntilNextWatering(plant);
  const sunCheck = evaluateSunCompatibility(plant, lang);

  const handleHealthChange = (status: HealthStatus) => {
    const label =
      status === 'healthy'
        ? t.schedule.healthy
        : status === 'attention'
          ? t.schedule.attention
          : t.schedule.critical;
    onUpdatePlant({
      ...plant,
      healthStatus: status,
      careLogs: [
        {
          id: `health-${Date.now()}`,
          type: 'note',
          timestamp: new Date().toISOString(),
          noteAr: lang === 'en' ? `Health status updated to: ${label}` : `تحديث الحالة الصحية إلى: ${label}`,
        },
        ...plant.careLogs,
      ],
    });
  };

  const handleFertilize = () => {
    const now = new Date().toISOString();
    onUpdatePlant({
      ...plant,
      lastFertilizedAt: now,
      careLogs: [
        {
          id: `fert-${Date.now()}`,
          type: 'fertilize',
          timestamp: now,
          noteAr: lang === 'en' ? 'Applied balanced diluted fertilizer' : 'إضافة جرعة سماد متوازن مخفف',
        },
        ...plant.careLogs,
      ],
    });
  };

  const handleIntervalDelta = (delta: number) => {
    const nextInterval = Math.max(1, Math.min(45, plant.wateringIntervalDays + delta));
    onUpdatePlant({
      ...plant,
      wateringIntervalDays: nextInterval,
    });
  };

  const handleLocationChange = (dir: WindowDirection, dist: number) => {
    onUpdatePlant({
      ...plant,
      windowDirection: dir,
      distanceFromWindowM: dist,
    });
  };

  const handlePhotoAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const { base64 } = await compressImageDataUrl(reader.result);
        setAttachedPhoto(base64);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const sendMessageToAgent = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed && !attachedPhoto) return;

    const userMsgText =
      trimmed ||
      (lang === 'en'
        ? 'Please inspect this updated photo of my plant and advise.'
        : 'افحص هذه الصورة المحدّثة للنبتة وأخبرني برأيك.');
    const now = new Date().toISOString();
    const userMessage = {
      id: `u-${Date.now()}`,
      role: 'user' as const,
      text: userMsgText,
      timestamp: now,
      imageDataUrl: attachedPhoto || undefined,
    };

    const nextMessages = [...plant.agentMessages, userMessage];
    onUpdatePlant({
      ...plant,
      agentMessages: nextMessages,
    });

    setQuestion('');
    const photoPayload = attachedPhoto;
    setAttachedPhoto(null);
    setSending(true);
    setAgentError(null);
    setSuggestedUpdate(null);

    try {
      const compressedPayload = photoPayload
        ? await compressImageDataUrl(photoPayload)
        : null;

      const res = await fetch('/api/plants/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          weatherContext: weather
            ? {
                locationName: weather.locationName,
                tempC: weather.tempC,
                humidity: weather.humidity,
                uvIndex: weather.uvIndex,
                conditionText: weather.conditionText,
              }
            : undefined,
          plant: {
            nickname: plant.nickname,
            nameAr: plant.nameAr,
            scientificName: plant.scientificName,
            roomAr: plant.roomAr,
            windowDirection: plant.windowDirection,
            distanceFromWindowM: plant.distanceFromWindowM,
            healthStatus: plant.healthStatus,
            wateringIntervalDays: plant.wateringIntervalDays,
            amountMl: plant.amountMl,
            lastWateredAt: plant.lastWateredAt,
            sunLevel: plant.sunLevel,
            dailyHoursMin: plant.dailyHoursMin,
            dailyHoursMax: plant.dailyHoursMax,
            latestDiagnosisSummary: plant.latestDiagnosis?.summaryAr,
            recentLogs: plant.careLogs.slice(0, 5).map((l) => l.noteAr),
          },
          history: plant.agentMessages.map((m) => ({ role: m.role, text: m.text })),
          userMessage: userMsgText,
          imageBase64: compressedPayload?.base64,
          mimeType: compressedPayload?.mimeType,
        }),
      });

      const data = await safeParseApiResponse<{
        replyAr?: string;
        suggestedHealthStatus?: string;
        suggestedWateringDays?: number;
        suggestedActionTitleAr?: string;
      }>(
        res,
        lang === 'en'
          ? 'Could not reach the plant AI agent. Please try again.'
          : 'تعذر الاتصال بالوكيل الذكي الآن. يرجى المحاولة مجدداً.'
      );

      const assistantMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant' as const,
        text: data.replyAr || 'Done.',
        timestamp: new Date().toISOString(),
      };

      onUpdatePlant({
        ...plant,
        agentMessages: [...nextMessages, assistantMessage],
      });

      const validHealth =
        data.suggestedHealthStatus === 'healthy' ||
        data.suggestedHealthStatus === 'attention' ||
        data.suggestedHealthStatus === 'critical'
          ? (data.suggestedHealthStatus as HealthStatus)
          : undefined;
      const validDays =
        typeof data.suggestedWateringDays === 'number' && data.suggestedWateringDays > 0
          ? data.suggestedWateringDays
          : undefined;

      if (validHealth || validDays) {
        setSuggestedUpdate({
          healthStatus: validHealth,
          wateringDays: validDays,
          titleAr: data.suggestedActionTitleAr || t.detail.applicableTip,
        });
      }
    } catch (err) {
      setAgentError(
        err instanceof Error
          ? err.message
          : lang === 'en'
            ? 'Unable to reach plant AI agent.'
            : 'حدث خطأ أثناء الاتصال بالوكيل الذكي.'
      );
    } finally {
      setSending(false);
    }
  };

  const applySuggestedUpdate = () => {
    if (!suggestedUpdate) return;
    onUpdatePlant({
      ...plant,
      healthStatus: suggestedUpdate.healthStatus || plant.healthStatus,
      wateringIntervalDays: suggestedUpdate.wateringDays || plant.wateringIntervalDays,
      careLogs: [
        {
          id: `agent-apply-${Date.now()}`,
          type: 'note',
          timestamp: new Date().toISOString(),
          noteAr: `${suggestedUpdate.titleAr}`,
        },
        ...plant.careLogs,
      ],
    });
    setSuggestedUpdate(null);
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#15201A] border border-[#E3E7DF] dark:border-[#24342B] text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED] flex items-center gap-2 hover:bg-[#F5F7F2] dark:hover:bg-[#1B2A22]"
        >
          <BackArrow className="w-4 h-4" />
          <span>{t.actions.backToGarden}</span>
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E3E7DF] dark:border-[#24342B] bg-white dark:bg-[#15201A] text-xs font-medium text-[#7A3535] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#331B1B] flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.actions.deletePlant}</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDeletePlant(plant.id)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#B91C1C] text-white text-xs font-semibold"
            >
              {t.actions.confirmDelete}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-[#15201A] border border-[#E3E7DF] dark:border-[#24342B] text-xs font-medium text-[#17211B] dark:text-[#ECF2ED]"
            >
              {t.actions.cancel}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] overflow-hidden">
            <PlantVisual
              imageUrl={plant.photoUrl}
              alt={plant.nickname}
              leafMotif={plant.leafMotif}
              motifColor={plant.motifColor}
              className="h-52 w-full"
            />
            <div className="p-5 space-y-4">
              <div>
                <div className="text-xs text-[#5B695F] dark:text-[#9CB0A2] flex items-center gap-1.5">
                  <span>{plant.roomAr}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{plant.scientificName}</span>
                </div>
                <h1 className="text-xl font-bold text-[#17211B] dark:text-[#ECF2ED] mt-0.5">
                  {plant.nickname}
                </h1>
                <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-0.5">{plant.nameAr}</p>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-2">
                  {t.detail.healthState}
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F2F5EF] dark:bg-[#0E1612] rounded-xl">
                  {(
                    [
                      { id: 'healthy', label: t.schedule.healthy },
                      { id: 'attention', label: t.schedule.attention },
                      { id: 'critical', label: t.schedule.critical },
                    ] as Array<{ id: HealthStatus; label: string }>
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleHealthChange(st.id)}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                        plant.healthStatus === st.id
                          ? 'bg-white dark:bg-[#1D2D24] text-[#17211B] dark:text-[#ECF2ED] shadow-sm'
                          : 'text-[#526056] dark:text-[#9CB0A2]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#EFF2EC] dark:border-[#24342B]">
                <button
                  type="button"
                  onClick={() => onWaterPlant(plant.id)}
                  className="min-h-[46px] px-2 py-2 rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] text-white text-xs font-semibold flex flex-col items-center justify-center gap-1"
                >
                  <Droplets className="w-4 h-4" />
                  <span>{t.actions.watered}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRotatePlant(plant.id)}
                  className="min-h-[46px] px-2 py-2 rounded-xl bg-[#F2F5EF] dark:bg-[#1B2A22] hover:bg-[#E4EBE0] text-[#17211B] dark:text-[#ECF2ED] text-xs font-semibold flex flex-col items-center justify-center gap-1"
                >
                  <RotateCw className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                  <span>{t.actions.rotate}</span>
                </button>
                <button
                  type="button"
                  onClick={handleFertilize}
                  className="min-h-[46px] px-2 py-2 rounded-xl bg-[#F2F5EF] dark:bg-[#1B2A22] hover:bg-[#E4EBE0] text-[#17211B] dark:text-[#ECF2ED] text-xs font-semibold flex flex-col items-center justify-center gap-1"
                >
                  <Sprout className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                  <span>{t.actions.fertilize}</span>
                </button>
              </div>

              <div className="rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E5EAE1] dark:border-[#24342B] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#17211B] dark:text-[#ECF2ED]">
                    {t.detail.wateringRepeat}{' '}
                    <span className="font-mono tabular-nums">{plant.wateringIntervalDays}</span>{' '}
                    {t.detail.days}
                  </div>
                  <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2] mt-0.5 tabular-nums">
                    {t.schedule.lastWatered} {formatRelativeArabicDate(plant.lastWateredAt, lang)} ·{' '}
                    {daysLeft < 0
                      ? t.schedule.overdueDays(Math.abs(daysLeft))
                      : daysLeft === 0
                        ? t.schedule.dueToday
                        : t.schedule.dueInDays(daysLeft)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleIntervalDelta(-1)}
                    className="min-h-[40px] min-w-[40px] rounded-lg border border-[#D8DFD3] dark:border-[#2C3F34] bg-white dark:bg-[#15201A] text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]"
                    aria-label="Decrease interval"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => handleIntervalDelta(1)}
                    className="min-h-[40px] min-w-[40px] rounded-lg border border-[#D8DFD3] dark:border-[#2C3F34] bg-white dark:bg-[#15201A] text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]"
                    aria-label="Increase interval"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D]" />
                <h2 className="text-base font-bold text-[#17211B] dark:text-[#ECF2ED]">
                  {t.detail.sunAccuracy}
                </h2>
              </div>
              <span className="text-xs font-medium text-[#5B695F] dark:text-[#9CB0A2]">
                {getSunLevelLabel(plant.sunLevel, lang)}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="detail-win"
                  className="block text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1"
                >
                  {t.detail.currentWindow}
                </label>
                <select
                  id="detail-win"
                  value={plant.windowDirection}
                  onChange={(e) =>
                    handleLocationChange(
                      e.target.value as WindowDirection,
                      plant.distanceFromWindowM
                    )
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-xs text-[#17211B] dark:text-[#ECF2ED]"
                >
                  {(['south', 'east', 'west', 'north'] as WindowDirection[]).map((dir) => (
                    <option key={dir} value={dir}>
                      {getWindowLabel(dir, lang, false)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1">
                  <label htmlFor="detail-dist">{t.alerts.distanceFromWindow}</label>
                  <span className="font-mono tabular-nums text-[#1B5E3F] dark:text-[#6EE7B7]">
                    {plant.distanceFromWindowM} {t.alerts.meter}
                  </span>
                </div>
                <input
                  id="detail-dist"
                  type="range"
                  min={0.3}
                  max={4.5}
                  step={0.3}
                  value={plant.distanceFromWindowM}
                  onChange={(e) =>
                    handleLocationChange(plant.windowDirection, Number(e.target.value))
                  }
                  className="w-full accent-[#1B5E3F] h-10"
                />
              </div>
            </div>

            <div
              className={`rounded-xl p-3.5 border text-xs space-y-1 ${
                sunCheck.status === 'optimal'
                  ? 'bg-[#EEF5F0] dark:bg-[#1A2D23] border-[#CFE2D5] dark:border-[#2B4637] text-[#17211B] dark:text-[#ECF2ED]'
                  : 'bg-[#FEF3C7] dark:bg-[#3A2B12] border-[#F59E0B]/30 text-[#78350F] dark:text-[#FDE68A]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold">
                {sunCheck.status === 'optimal' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7] shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0" />
                )}
                <span>{sunCheck.titleAr}</span>
              </div>
              <p className="leading-relaxed">{sunCheck.adviceAr}</p>
            </div>
          </section>

          <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5 space-y-3">
            <h2 className="text-base font-bold text-[#17211B] dark:text-[#ECF2ED]">
              {t.detail.careLog}
            </h2>
            <div className="divide-y divide-[#ECEFE8] dark:divide-[#24342B]">
              {plant.careLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <span className="text-[#17211B] dark:text-[#ECF2ED]">{log.noteAr}</span>
                  <span className="text-[#6B796F] dark:text-[#9CB0A2] shrink-0">
                    {formatRelativeArabicDate(log.timestamp, lang)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="lg:col-span-7 bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] flex flex-col overflow-hidden min-h-[540px] lg:sticky lg:top-20">
          <div className="px-5 py-4 border-b border-[#EAEDE6] dark:border-[#24342B] bg-[#FAFBF8] dark:bg-[#101914] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1B5E3F] text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#17211B] dark:text-[#ECF2ED] truncate">
                  {t.detail.agentTitle(plant.nickname)}
                </h2>
                <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] truncate">
                  {t.detail.agentSubtitle}
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[460px]">
            {plant.agentMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-[#1B5E3F] text-white'
                      : 'bg-[#F3F6F0] dark:bg-[#101914] text-[#17211B] dark:text-[#ECF2ED] border border-[#E2E8DC] dark:border-[#24342B]'
                  }`}
                >
                  {msg.imageDataUrl && (
                    <img
                      src={msg.imageDataUrl}
                      alt="Plant photo"
                      className="w-48 h-36 object-cover rounded-xl"
                    />
                  )}
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-end">
                <div className="rounded-2xl px-4 py-3 bg-[#F3F6F0] dark:bg-[#101914] border border-[#E2E8DC] dark:border-[#24342B] text-xs text-[#526056] dark:text-[#9CB0A2] flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1B5E3F] dark:text-[#6EE7B7]" />
                  <span>{t.detail.agentThinking(plant.nickname)}</span>
                </div>
              </div>
            )}

            {suggestedUpdate && (
              <div className="rounded-xl bg-[#EEF5F0] dark:bg-[#1A2D23] border border-[#C6DEC9] dark:border-[#2B4637] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#17211B] dark:text-[#ECF2ED]">
                  <div className="font-bold text-[#1B5E3F] dark:text-[#6EE7B7]">
                    {t.detail.applicableTip}
                  </div>
                  <div className="mt-0.5">
                    {suggestedUpdate.titleAr}
                    {suggestedUpdate.wateringDays
                      ? ` · ${t.encyclopedia.everyDays(suggestedUpdate.wateringDays)}`
                      : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={applySuggestedUpdate}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#1B5E3F] text-white text-xs font-semibold shrink-0"
                >
                  {t.detail.applyRecommendation}
                </button>
              </div>
            )}

            {agentError && (
              <div className="rounded-xl bg-[#FEE2E2] dark:bg-[#3B1818] border border-[#EF4444]/30 px-3.5 py-2.5 text-xs text-[#991B1B] dark:text-[#FCA5A5] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{agentError}</span>
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[#EFF2EC] dark:border-[#24342B] bg-[#FAFBF8] dark:bg-[#101914] flex items-center gap-2 overflow-x-auto no-scrollbar">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessageToAgent(q)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#15201A] border border-[#DCE3D7] dark:border-[#2C3F34] hover:border-[#1B5E3F] text-xs font-medium text-[#2A372E] dark:text-[#D5E3D9] whitespace-nowrap shrink-0 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessageToAgent(question);
            }}
            className="p-3.5 border-t border-[#EAEDE6] dark:border-[#24342B] bg-white dark:bg-[#15201A] space-y-2.5"
          >
            {attachedPhoto && (
              <div className="flex items-center gap-3 bg-[#F6F8F4] dark:bg-[#101914] p-2 rounded-xl border border-[#DCE3D7] dark:border-[#24342B]">
                <img
                  src={attachedPhoto}
                  alt="Preview"
                  className="w-12 h-12 rounded-lg object-cover"
                />
                <span className="text-xs text-[#17211B] dark:text-[#ECF2ED] flex-1">
                  {t.detail.photoAttached}
                </span>
                <button
                  type="button"
                  onClick={() => setAttachedPhoto(null)}
                  className="text-xs text-[#B91C1C] dark:text-[#FCA5A5] font-semibold px-2 py-1"
                >
                  {t.detail.remove}
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[46px] min-w-[46px] rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#101914] hover:bg-[#EFF4EC] text-[#1B5E3F] dark:text-[#6EE7B7] flex items-center justify-center shrink-0"
                aria-label="Attach plant photo"
              >
                <ImagePlus className="w-5 h-5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoAttach}
                className="hidden"
              />

              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.detail.askPlaceholder(plant.nickname)}
                className="flex-1 min-h-[46px] px-3.5 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED] focus:outline-none focus:border-[#1B5E3F]"
              />

              <button
                type="submit"
                disabled={sending || (!question.trim() && !attachedPhoto)}
                className="min-h-[46px] min-w-[46px] px-4 rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] disabled:opacity-45 text-white flex items-center justify-center shrink-0 transition-colors"
                aria-label="Send"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
