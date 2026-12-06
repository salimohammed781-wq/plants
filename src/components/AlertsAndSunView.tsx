import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  Compass,
  Droplets,
  RotateCw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { PLANTS_DATABASE } from '../data/plantsDatabase';
import { getUiText, getWindowLabel } from '../i18n/translations';
import type { AppLanguage, SmartAlert, UserPlant, WindowDirection } from '../types/plant';
import { estimateHomeLightProfile } from '../utils/careEngine';
import { getLocalizedSpeciesInfo } from '../utils/weatherCare';

interface AlertsAndSunViewProps {
  lang: AppLanguage;
  alerts: SmartAlert[];
  plants: UserPlant[];
  onWaterPlant: (plantId: string) => void;
  onRotatePlant: (plantId: string) => void;
  onSelectPlant: (plantId: string) => void;
}

export function AlertsAndSunView({
  lang,
  alerts,
  plants,
  onWaterPlant,
  onRotatePlant,
  onSelectPlant,
}: AlertsAndSunViewProps) {
  const t = getUiText(lang);

  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const [calcDirection, setCalcDirection] = useState<WindowDirection>('east');
  const [calcDistance, setCalcDistance] = useState<number>(1.2);

  const lightProfile = useMemo(
    () => estimateHomeLightProfile(calcDirection, calcDistance, lang),
    [calcDirection, calcDistance, lang]
  );

  const matchingSpecies = useMemo(() => {
    return PLANTS_DATABASE.filter(
      (sp) =>
        lightProfile.estimatedLux >= sp.sunlight.idealLuxMin * 0.7 &&
        lightProfile.estimatedLux <= sp.sunlight.idealLuxMax * 1.4
    ).slice(0, 6);
  }, [lightProfile]);

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifFeedback(
        lang === 'en'
          ? 'This browser does not support native notifications.'
          : 'المتصفح الحالي لا يدعم إشعارات النظام المباشرة.'
      );
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === 'granted') {
        const urgentAlert = alerts[0];
        new Notification(lang === 'en' ? 'Nabtati — Smart Care Alerts Enabled' : 'نبتتي — تنبيهات العناية الذكية مفعّلة', {
          body: urgentAlert
            ? `${urgentAlert.titleAr}: ${urgentAlert.descriptionAr}`
            : lang === 'en'
              ? 'We will alert you when watering or rotation is due.'
              : 'سننبهك تلقائياً عند حلول مواعيد الري وتدوير النباتات.',
        });
        setNotifFeedback(
          lang === 'en'
            ? 'Smart notifications enabled and a test alert was sent.'
            : 'تم تفعيل التنبيهات الذكية وإرسال إشعار تجريبي.'
        );
      } else {
        setNotifFeedback(
          lang === 'en'
            ? 'Permission declined; smart alerts remain visible inside this page.'
            : 'لم يتم منح إذن الإشعارات؛ ستظل التنبيهات ظاهرة لك داخل هذه الصفحة.'
        );
      }
    } catch {
      setNotifFeedback(
        lang === 'en' ? 'Unable to request notification permission.' : 'تعذر طلب إذن الإشعارات.'
      );
    }
  };

  const handleTestNotification = () => {
    const first = alerts[0];
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      new Notification(first ? first.titleAr : lang === 'en' ? 'Nabtati Reminder' : 'تذكير نبتتي الذكي', {
        body: first
          ? first.descriptionAr
          : lang === 'en'
            ? 'Time to check top soil moisture and rotate pots.'
            : 'حان وقت فحص رطوبة تربة نباتاتك المنزلية وتدويرها نحو الضوء.',
      });
      setNotifFeedback(
        lang === 'en' ? 'Instant alert sent to your device.' : 'تم إرسال تنبيه فوري إلى جهازك.'
      );
    } else {
      setNotifFeedback(
        first
          ? `${first.titleAr} — ${first.descriptionAr}`
          : lang === 'en'
            ? 'All plants are thriving right now.'
            : 'كل نباتاتك بحالة ممتازة الآن.'
      );
    }
  };

  const handleAlertAction = (alert: SmartAlert) => {
    if (alert.category === 'water') {
      onWaterPlant(alert.plantId);
    } else if (alert.category === 'rotate') {
      onRotatePlant(alert.plantId);
    } else {
      onSelectPlant(alert.plantId);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#17211B] dark:text-[#ECF2ED]">
              {t.alerts.title}
            </h1>
            <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-1">{t.alerts.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {notifPermission !== 'granted' ? (
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] text-white text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <BellRing className="w-4 h-4" />
                <span>{t.alerts.enableNotifs}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTestNotification}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EEF5F0] dark:bg-[#1E3327] hover:bg-[#DFECE3] text-[#1B5E3F] dark:text-[#6EE7B7] text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <Bell className="w-4 h-4" />
                <span>{t.alerts.testNotif}</span>
              </button>
            )}
          </div>
        </div>

        {notifFeedback && (
          <div className="rounded-xl bg-[#F2F6F0] dark:bg-[#1A2D23] border border-[#D4E2D6] dark:border-[#2B4637] px-4 py-2.5 text-xs text-[#1B5E3F] dark:text-[#6EE7B7] font-medium">
            {notifFeedback}
          </div>
        )}

        {alerts.length === 0 ? (
          <div className="rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E7ECE3] dark:border-[#24342B] p-6 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#1B5E3F] dark:text-[#6EE7B7] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED]">
              {plants.length === 0
                ? lang === 'en'
                  ? 'No plants added to your garden yet'
                  : 'لم تُضف أي نبتة إلى حديقتك بعد'
                : t.alerts.noAlerts}
            </p>
            <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-1">
              {plants.length === 0
                ? lang === 'en'
                  ? 'Add a plant from My Garden or scan one to activate watering and rotation alerts. You can still use the Sunlight Calculator below.'
                  : 'أضف نبتتك الأولى أو افحصها بالكاميرا لتبدأ التنبيهات الذكية للري والضوء، ويمكنك استخدام حاسبة الشمس بالأسفل مباشرة.'
                : t.alerts.noAlertsHint}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#ECEFE8] dark:divide-[#24342B]">
            {alerts.map((alert) => {
              const Icon =
                alert.category === 'water'
                  ? Droplets
                  : alert.category === 'sun'
                    ? Sun
                    : alert.category === 'rotate'
                      ? RotateCw
                      : AlertTriangle;

              const priorityLabel =
                lang === 'en'
                  ? alert.priority === 'urgent'
                    ? 'Urgent'
                    : alert.priority === 'today'
                      ? 'Today'
                      : alert.priority === 'upcoming'
                        ? 'Tomorrow'
                        : 'Smart Tip'
                  : alert.priority === 'urgent'
                    ? 'عاجل'
                    : alert.priority === 'today'
                      ? 'اليوم'
                      : alert.priority === 'upcoming'
                        ? 'غداً'
                        : 'نصيحة ذكية';

              return (
                <div
                  key={alert.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        alert.priority === 'urgent'
                          ? 'bg-[#FEF3C7] dark:bg-[#3A2B12] text-[#B45309] dark:text-[#FCD34D]'
                          : 'bg-[#EEF5F0] dark:bg-[#1E3327] text-[#1B5E3F] dark:text-[#6EE7B7]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#5B695F] dark:text-[#9CB0A2]">
                        <span
                          className={
                            alert.priority === 'urgent'
                              ? 'text-[#B45309] dark:text-[#FCD34D] font-bold'
                              : 'text-[#1B5E3F] dark:text-[#6EE7B7] font-semibold'
                          }
                        >
                          {priorityLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{alert.plantNameAr}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#17211B] dark:text-[#ECF2ED] mt-0.5">
                        {alert.titleAr}
                      </h3>
                      <p className="text-xs text-[#526056] dark:text-[#9CB0A2] mt-0.5 leading-relaxed">
                        {alert.descriptionAr}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAlertAction(alert)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD0] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#101914] hover:bg-[#EEF5F0] dark:hover:bg-[#1E3327] text-[#17211B] dark:text-[#ECF2ED] text-xs font-semibold whitespace-nowrap shrink-0 self-end sm:self-center transition-colors"
                  >
                    {alert.actionLabelAr}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] dark:bg-[#3A2B12] text-[#B45309] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#17211B] dark:text-[#ECF2ED]">
              {t.alerts.sunCalcTitle}
            </h2>
            <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-0.5">
              {t.alerts.sunCalcSubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-2">
                {t.alerts.windowDir}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['south', 'east', 'west', 'north'] as WindowDirection[]).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setCalcDirection(dir)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium text-start border transition-colors ${
                      calcDirection === dir
                        ? 'border-[#1B5E3F] bg-[#EEF5F0] dark:bg-[#1E3327] text-[#1B5E3F] dark:text-[#6EE7B7] font-semibold'
                        : 'border-[#E3E7DF] dark:border-[#24342B] bg-[#FAFBF9] dark:bg-[#101914] text-[#3B473F] dark:text-[#C8D6CC]'
                    }`}
                  >
                    {getWindowLabel(dir, lang, false)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5">
                <label htmlFor="sun-calc-dist">{t.alerts.distanceFromWindow}</label>
                <span className="font-mono tabular-nums text-[#1B5E3F] dark:text-[#6EE7B7]">
                  {calcDistance} {t.alerts.meter}
                </span>
              </div>
              <input
                id="sun-calc-dist"
                type="range"
                min={0.3}
                max={4.5}
                step={0.3}
                value={calcDistance}
                onChange={(e) => setCalcDistance(Number(e.target.value))}
                className="w-full accent-[#1B5E3F] h-10"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E3E7DF] dark:border-[#24342B] p-4 flex flex-col justify-between space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-white dark:bg-[#15201A] border border-[#E8ECE3] dark:border-[#24342B] p-3">
                <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2]">
                  {t.alerts.lightIntensity}
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#17211B] dark:text-[#ECF2ED] mt-1">
                  {lightProfile.estimatedLux.toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-[#5B695F] dark:text-[#9CB0A2]">
                  {t.schedule.luxUnit}
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-[#15201A] border border-[#E8ECE3] dark:border-[#24342B] p-3">
                <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2]">
                  {t.alerts.directSun}
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#B45309] dark:text-[#FCD34D] mt-1">
                  {lightProfile.directHours}
                </div>
                <div className="text-[10px] text-[#5B695F] dark:text-[#9CB0A2]">
                  {t.alerts.hoursPerDay}
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-[#15201A] border border-[#E8ECE3] dark:border-[#24342B] p-3 flex flex-col justify-center">
                <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2]">
                  {t.alerts.classification}
                </div>
                <div className="text-xs font-bold text-[#1B5E3F] dark:text-[#6EE7B7] mt-1">
                  {lightProfile.qualityLabelAr}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#17211B] dark:text-[#ECF2ED] mb-2">
                <Sparkles className="w-3.5 h-3.5 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                <span>{t.alerts.thrivingPlants(matchingSpecies.length)}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {matchingSpecies.map((sp) => (
                  <span
                    key={sp.id}
                    className="text-xs text-[#2A372E] dark:text-[#D5E3D9] bg-white dark:bg-[#15201A] border border-[#E3E7DF] dark:border-[#24342B] px-2.5 py-1 rounded-lg"
                  >
                    {getLocalizedSpeciesInfo(sp, lang).shortName}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
