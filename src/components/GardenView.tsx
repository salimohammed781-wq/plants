import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';
import { PLANTS_DATABASE, HERO_GARDEN_IMAGE } from '../data/plantsDatabase';
import { getSunLevelLabel, getUiText, getWindowLabel } from '../i18n/translations';
import type { AppLanguage, PlantSpecies, UserPlant, WeatherData } from '../types/plant';
import {
  evaluateSunCompatibility,
  formatRelativeArabicDate,
  getDaysUntilNextWatering,
  getWateringProgressPercent,
} from '../utils/careEngine';
import { getLocalizedSpeciesInfo } from '../utils/weatherCare';
import { PlantVisual } from './PlantVisual';
import { WeatherWidget } from './WeatherWidget';

interface GardenViewProps {
  plants: UserPlant[];
  lang: AppLanguage;
  weather: WeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  onSearchWeatherCity: (city: string) => void;
  onUseGpsWeather: () => void;
  onWaterPlant: (plantId: string) => void;
  onSelectPlant: (plantId: string) => void;
  onOpenAddPlant: () => void;
  onOpenScanner: () => void;
  onOpenEncyclopedia: () => void;
  onQuickAddSpecies: (species: PlantSpecies) => void;
  onLoadDemoGarden: () => void;
}

const WEEKDAY_NAMES_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEKDAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function WateringRing({ percent, overdue }: { percent: number; overdue: boolean }) {
  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;
  const strokeColor = overdue ? '#C2410C' : percent >= 85 ? '#B45309' : '#1B5E3F';

  return (
    <svg className="w-11 h-11 -rotate-90 shrink-0" viewBox="0 0 42 42" aria-hidden="true">
      <circle
        cx="21"
        cy="21"
        r={radius}
        fill="none"
        className="stroke-[#E5EAE1] dark:stroke-[#26382E]"
        strokeWidth="3.5"
      />
      <circle
        cx="21"
        cy="21"
        r={radius}
        fill="none"
        stroke={strokeColor}
        strokeWidth="3.5"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GardenView({
  plants,
  lang,
  weather,
  weatherLoading,
  weatherError,
  onSearchWeatherCity,
  onUseGpsWeather,
  onWaterPlant,
  onSelectPlant,
  onOpenAddPlant,
  onOpenScanner,
  onOpenEncyclopedia,
  onQuickAddSpecies,
  onLoadDemoGarden,
}: GardenViewProps) {
  const t = getUiText(lang);
  const [selectedDayOffset, setSelectedDayOffset] = useState(0);

  const upcomingDays = useMemo(() => {
    const names = lang === 'en' ? WEEKDAY_NAMES_EN : WEEKDAY_NAMES_AR;
    return Array.from({ length: 7 }, (_, offset) => {
      const d = new Date(Date.now() + offset * 24 * 60 * 60 * 1000);
      const dayPlants = plants.filter((p) => {
        const left = getDaysUntilNextWatering(p);
        if (offset === 0) return left <= 0;
        return left === offset;
      });
      return {
        offset,
        dayName: offset === 0 ? t.schedule.today : offset === 1 ? t.schedule.tomorrow : names[d.getDay()],
        dayNumber: d.getDate(),
        count: dayPlants.length,
        plants: dayPlants,
      };
    });
  }, [plants, lang, t.schedule.today, t.schedule.tomorrow]);

  const activeDay = upcomingDays[selectedDayOffset] || upcomingDays[0];
  const dueTodayCount = plants.filter((p) => getDaysUntilNextWatering(p) <= 0).length;
  const attentionCount = plants.filter((p) => p.healthStatus !== 'healthy').length;
  const ChevronDir = lang === 'en' ? ChevronRight : ChevronLeft;
  const starterSuggestions = useMemo(() => PLANTS_DATABASE.slice(0, 3), []);

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#E3E7DF] dark:border-[#24342B] bg-[#16281E]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 relative min-h-[210px] lg:min-h-[260px]">
            <img
              src={HERO_GARDEN_IMAGE}
              alt={t.hero.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover absolute inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E1E15]/85 via-[#0E1E15]/35 to-transparent lg:bg-gradient-to-l lg:from-[#16281E] lg:via-[#16281E]/40 lg:to-transparent" />
            <div className="relative h-full flex flex-col justify-end p-5 lg:hidden">
              <h1 className="text-xl font-bold text-white leading-snug">{t.hero.title}</h1>
              <p className="text-xs text-white/85 mt-1">{t.hero.subtitle}</p>
            </div>
          </div>

          <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between bg-[#16281E] text-white">
            <div className="hidden lg:block">
              <p className="text-xs text-[#9CC5AE] font-medium">{t.hero.eyebrow}</p>
              <h1 className="text-2xl font-bold text-white mt-1 leading-snug">{t.hero.title}</h1>
              <p className="text-sm text-white/80 mt-2 leading-relaxed">{t.hero.subtitle}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 py-3 lg:py-4 border-y border-white/10 text-center">
              <div>
                <div className="text-xl font-bold tabular-nums font-mono text-white">
                  {plants.length}
                </div>
                <div className="text-xs text-white/70 mt-0.5">{t.hero.activePlants}</div>
              </div>
              <div>
                <div className="text-xl font-bold tabular-nums font-mono text-[#A7F3D0]">
                  {dueTodayCount}
                </div>
                <div className="text-xs text-white/70 mt-0.5">{t.hero.needWater}</div>
              </div>
              <div>
                <div className="text-xl font-bold tabular-nums font-mono text-[#FDE68A]">
                  {attentionCount}
                </div>
                <div className="text-xs text-white/70 mt-0.5">{t.hero.healthWatch}</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-3">
              <button
                type="button"
                onClick={onOpenScanner}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#277A52] hover:bg-[#2F8E60] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>{t.actions.scanPlant}</span>
              </button>
              <button
                type="button"
                onClick={onOpenAddPlant}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{t.actions.addShort}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Weather & Plant Impact */}
      <WeatherWidget
        lang={lang}
        weather={weather}
        loading={weatherLoading}
        error={weatherError}
        onSearchCity={onSearchWeatherCity}
        onUseGps={onUseGpsWeather}
      />

      {plants.length === 0 ? (
        <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5 sm:p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#ECEFE8] dark:border-[#24342B] pb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#17211B] dark:text-[#ECF2ED]">
                {t.schedule.emptyGardenTitle}
              </h2>
              <p className="text-sm text-[#5B695F] dark:text-[#9CB0A2] mt-1">
                {t.schedule.emptyGardenSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenScanner}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] text-white text-xs font-semibold flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>{t.actions.scanPlant}</span>
              </button>
              <button
                type="button"
                onClick={onOpenEncyclopedia}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#101914] text-[#17211B] dark:text-[#ECF2ED] text-xs font-semibold"
              >
                {t.nav.encyclopedia}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]">
                {lang === 'en' ? 'Quick-Start Popular Plants' : 'إضافة سريعة لأشهر النباتات المنزلية'}
              </h3>
              <button
                type="button"
                onClick={onLoadDemoGarden}
                className="text-xs font-semibold text-[#1B5E3F] dark:text-[#6EE7B7] hover:underline"
              >
                {lang === 'en' ? 'Load 4 sample plants' : 'تحميل حديقة تجريبية (4 نباتات)'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {starterSuggestions.map((sp) => {
                const info = getLocalizedSpeciesInfo(sp, lang);
                return (
                  <div
                    key={sp.id}
                    className="rounded-xl border border-[#E3E7DF] dark:border-[#24342B] bg-[#FAFBF8] dark:bg-[#101914] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PlantVisual
                        imageUrl={sp.imageUrl}
                        alt={info.name}
                        leafMotif={sp.leafMotif}
                        motifColor={sp.motifColor}
                        className="w-12 h-12 rounded-xl shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#17211B] dark:text-[#ECF2ED] truncate">
                          {info.shortName}
                        </div>
                        <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2] truncate">
                          {t.encyclopedia.everyDays(sp.watering.summerDays)} ·{' '}
                          {getSunLevelLabel(sp.sunlight.level, lang)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickAddSpecies(sp)}
                      className="min-h-[40px] px-3 rounded-lg bg-[#EEF5F0] dark:bg-[#1E3327] text-[#1B5E3F] dark:text-[#6EE7B7] text-xs font-semibold shrink-0"
                    >
                      {t.actions.addShort}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Weekly Watering Scroller */}
          <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base sm:text-lg font-bold text-[#17211B] dark:text-[#ECF2ED]">
                {t.schedule.title}
              </h2>
              <span className="text-xs text-[#5B695F] dark:text-[#9CB0A2] tabular-nums">
                {t.schedule.tasksCount(activeDay.count)}
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {upcomingDays.map((day) => {
                const isSelected = day.offset === selectedDayOffset;
                return (
                  <button
                    key={day.offset}
                    type="button"
                    onClick={() => setSelectedDayOffset(day.offset)}
                    className={`min-h-[58px] min-w-[74px] px-3 py-2 rounded-xl flex flex-col items-center justify-center transition-colors shrink-0 ${
                      isSelected
                        ? 'bg-[#1B5E3F] text-white'
                        : 'bg-[#F4F6F1] dark:bg-[#101914] text-[#35433A] dark:text-[#C8D6CC] hover:bg-[#E9EEE4] dark:hover:bg-[#1B2A22]'
                    }`}
                  >
                    <span className="text-[11px] font-medium whitespace-nowrap">{day.dayName}</span>
                    <span className="text-base font-bold font-mono tabular-nums mt-0.5">
                      {day.dayNumber}
                    </span>
                    {day.count > 0 && (
                      <span
                        className={`text-[10px] mt-0.5 tabular-nums ${
                          isSelected ? 'text-[#BCE6CF]' : 'text-[#1B5E3F] dark:text-[#6EE7B7] font-semibold'
                        }`}
                      >
                        {day.count} {lang === 'en' ? 'due' : 'للري'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[#ECEFE8] dark:border-[#24342B]">
              {activeDay.plants.length === 0 ? (
                <p className="text-sm text-[#5E6B61] dark:text-[#9CB0A2] py-2">
                  {selectedDayOffset === 0
                    ? t.schedule.emptyToday
                    : t.schedule.emptyOther(activeDay.dayName)}
                </p>
              ) : (
                <div className="divide-y divide-[#ECEFE8] dark:divide-[#24342B]">
                  {activeDay.plants.map((plant) => {
                    const daysLeft = getDaysUntilNextWatering(plant);
                    const isOverdue = daysLeft < 0;
                    return (
                      <div key={plant.id} className="py-3 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectPlant(plant.id)}
                          className="flex items-center gap-3 text-start min-w-0 flex-1 min-h-[44px]"
                        >
                          <PlantVisual
                            imageUrl={plant.photoUrl}
                            alt={plant.nickname}
                            leafMotif={plant.leafMotif}
                            motifColor={plant.motifColor}
                            className="w-12 h-12 rounded-xl shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED] truncate">
                              {plant.nickname}
                            </div>
                            <div className="text-xs text-[#5B695F] dark:text-[#9CB0A2] flex items-center gap-1.5 mt-0.5 truncate">
                              <span>{plant.roomAr}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{plant.amountMl} ml</span>
                              <span aria-hidden="true">·</span>
                              <span className={isOverdue ? 'text-[#B45309] dark:text-[#FCD34D] font-medium' : ''}>
                                {isOverdue
                                  ? t.schedule.overdueDays(Math.abs(daysLeft))
                                  : daysLeft === 0
                                    ? t.schedule.dueToday
                                    : t.schedule.dueInDays(daysLeft)}
                              </span>
                            </div>
                          </div>
                        </button>

                        {selectedDayOffset === 0 && (
                          <button
                            type="button"
                            onClick={() => onWaterPlant(plant.id)}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#EEF5F0] dark:bg-[#1D3327] hover:bg-[#DFECE4] text-[#1B5E3F] dark:text-[#6EE7B7] text-xs font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
                          >
                            <Droplets className="w-4 h-4" />
                            <span>{t.actions.watered}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Personal Plants Grid */}
          <section>
            <div className="flex items-center justify-between mb-3.5">
              <div>
                <h2 className="text-lg font-bold text-[#17211B] dark:text-[#ECF2ED]">
                  {t.schedule.myPlantsTitle(plants.length)}
                </h2>
                <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2]">{t.schedule.myPlantsHint}</p>
              </div>
              <button
                type="button"
                onClick={onOpenAddPlant}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-white dark:bg-[#15201A] hover:bg-[#F7F9F5] dark:hover:bg-[#1B2A22] text-[#17211B] dark:text-[#ECF2ED] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                <span>{t.actions.addPlant}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plants.map((plant) => {
                const daysLeft = getDaysUntilNextWatering(plant);
                const progress = getWateringProgressPercent(plant);
                const overdue = daysLeft < 0;
                const sunCheck = evaluateSunCompatibility(plant, lang);

                return (
                  <article
                    key={plant.id}
                    className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onSelectPlant(plant.id)}
                        className="w-full text-start block focus-visible:outline-2 focus-visible:outline-[#1B5E3F]"
                      >
                        <div className="relative h-44 w-full">
                          <PlantVisual
                            imageUrl={plant.photoUrl}
                            alt={plant.nickname}
                            leafMotif={plant.leafMotif}
                            motifColor={plant.motifColor}
                            className="w-full h-full"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                          <div className="absolute bottom-3 inset-x-3 flex items-end justify-between gap-2 text-white">
                            <div className="min-w-0">
                              <h3 className="text-base font-bold truncate">{plant.nickname}</h3>
                              <p className="text-xs text-white/85 truncate">
                                {plant.roomAr} · {getWindowLabel(plant.windowDirection, lang, true)}
                              </p>
                            </div>
                            <ChevronDir className="w-5 h-5 shrink-0 text-white/90" />
                          </div>
                        </div>
                      </button>

                      <div className="p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 font-medium text-[#17211B] dark:text-[#ECF2ED]">
                            {plant.healthStatus === 'healthy' ? (
                              <CheckCircle2 className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D]" />
                            )}
                            <span>
                              {plant.healthStatus === 'healthy'
                                ? t.schedule.healthy
                                : plant.healthStatus === 'attention'
                                  ? t.schedule.attention
                                  : t.schedule.critical}
                            </span>
                          </span>

                          <span className="flex items-center gap-1 text-[#5B695F] dark:text-[#9CB0A2]">
                            <Sun className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FCD34D]" />
                            <span>{getSunLevelLabel(plant.sunLevel, lang)}</span>
                          </span>
                        </div>

                        <div className="text-xs text-[#5B695F] dark:text-[#9CB0A2] flex items-center justify-between pt-2 border-t border-[#EFF2EC] dark:border-[#24342B]">
                          <span>
                            {t.schedule.estimatedLight}{' '}
                            <strong className="text-[#17211B] dark:text-[#ECF2ED] font-mono tabular-nums">
                              {sunCheck.estimatedLux.toLocaleString('en-US')}
                            </strong>{' '}
                            {t.schedule.luxUnit}
                          </span>
                          <span
                            className={
                              sunCheck.status === 'optimal'
                                ? 'text-[#1B5E3F] dark:text-[#6EE7B7] font-medium'
                                : 'text-[#B45309] dark:text-[#FCD34D] font-medium'
                            }
                          >
                            {sunCheck.status === 'optimal'
                              ? t.schedule.lightOptimal
                              : t.schedule.lightAdjust}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#EFF2EC] dark:border-[#24342B]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="relative flex items-center justify-center">
                              <WateringRing percent={progress} overdue={overdue} />
                              <Droplets className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7] absolute" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] tabular-nums">
                                {overdue
                                  ? t.schedule.overdueDays(Math.abs(daysLeft))
                                  : daysLeft === 0
                                    ? t.schedule.dueToday
                                    : t.schedule.dueInDays(daysLeft)}
                              </div>
                              <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2] truncate">
                                {t.schedule.lastWatered}{' '}
                                {formatRelativeArabicDate(plant.lastWateredAt, lang)}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onWaterPlant(plant.id)}
                            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F1F5EE] dark:bg-[#1D3327] hover:bg-[#E2ECE0] text-[#1B5E3F] dark:text-[#6EE7B7] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                          >
                            {t.actions.watered}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-2.5 bg-[#FAFBF8] dark:bg-[#101914] border-t border-[#EFF2EC] dark:border-[#24342B]">
                      <button
                        type="button"
                        onClick={() => onSelectPlant(plant.id)}
                        className="w-full min-h-[40px] flex items-center justify-center gap-1.5 text-xs font-semibold text-[#1B5E3F] dark:text-[#6EE7B7]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t.actions.openAgent}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
