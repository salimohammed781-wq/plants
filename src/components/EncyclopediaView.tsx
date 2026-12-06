import { useMemo, useState } from 'react';
import {
  Check,
  Droplets,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Thermometer,
  X,
} from 'lucide-react';
import { PLANTS_DATABASE } from '../data/plantsDatabase';
import { getSunLevelLabel, getUiText, getWindowLabel } from '../i18n/translations';
import type { AppLanguage, PlantCategory, PlantSpecies, SunLevel } from '../types/plant';
import { getLocalizedSpeciesInfo } from '../utils/weatherCare';
import { PlantVisual } from './PlantVisual';

interface EncyclopediaViewProps {
  lang: AppLanguage;
  hasPets: boolean;
  onAddSpeciesToGarden: (species: PlantSpecies) => void;
}

export function EncyclopediaView({
  lang,
  hasPets,
  onAddSpeciesToGarden,
}: EncyclopediaViewProps) {
  const t = getUiText(lang);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | PlantCategory>('all');
  const [sunFilter, setSunFilter] = useState<'all' | SunLevel>('all');
  const [selectedSpecies, setSelectedSpecies] = useState<PlantSpecies | null>(null);

  const categoryTabs: Array<{ id: 'all' | PlantCategory; label: string }> =
    lang === 'en'
      ? [
          { id: 'all', label: 'All' },
          { id: 'indoor', label: 'Indoor' },
          { id: 'sunny', label: 'Sun-Loving' },
          { id: 'succulent', label: 'Succulents' },
          { id: 'herbs', label: 'Herbs' },
        ]
      : [
          { id: 'all', label: 'الكل' },
          { id: 'indoor', label: 'نباتات داخلية' },
          { id: 'sunny', label: 'نباتات شمسية' },
          { id: 'succulent', label: 'عصاريات وصبار' },
          { id: 'herbs', label: 'أعشاب عطرية' },
        ];

  const sunFilters: Array<{ id: 'all' | SunLevel; label: string }> =
    lang === 'en'
      ? [
          { id: 'all', label: 'All Light' },
          { id: 'low', label: 'Low Light' },
          { id: 'indirect', label: 'Bright Indirect' },
          { id: 'direct', label: 'Direct Sun' },
        ]
      : [
          { id: 'all', label: 'كل مستويات الضوء' },
          { id: 'low', label: 'إضاءة خافتة' },
          { id: 'indirect', label: 'ضوء غير مباشر' },
          { id: 'direct', label: 'شمس مباشرة' },
        ];

  const filteredPlants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PLANTS_DATABASE.filter((sp) => {
      if (category !== 'all' && sp.category !== category) return false;
      if (sunFilter !== 'all' && sp.sunlight.level !== sunFilter) return false;
      if (!q) return true;
      return (
        sp.nameAr.toLowerCase().includes(q) ||
        sp.nameEn.toLowerCase().includes(q) ||
        sp.scientificName.toLowerCase().includes(q) ||
        sp.summaryAr.toLowerCase().includes(q)
      );
    });
  }, [query, category, sunFilter]);

  const selectedInfo = selectedSpecies ? getLocalizedSpeciesInfo(selectedSpecies, lang) : null;

  return (
    <div className="space-y-5 pb-8">
      <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5 space-y-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#17211B] dark:text-[#ECF2ED]">
            {t.encyclopedia.title}
          </h1>
          <p className="text-sm text-[#5B695F] dark:text-[#9CB0A2] mt-1">
            {t.encyclopedia.subtitle}
          </p>
        </div>

        <div className="relative">
          <Search
            className={`w-4 h-4 text-[#6B796F] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
              lang === 'en' ? 'left-3.5' : 'right-3.5'
            }`}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.encyclopedia.searchPlaceholder}
            className={`w-full min-h-[46px] rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED] focus:outline-none focus:border-[#1B5E3F] ${
              lang === 'en' ? 'pl-10 pr-4' : 'pr-10 pl-4'
            }`}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            {categoryTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  category === tab.id
                    ? 'bg-[#1B5E3F] text-white'
                    : 'bg-[#F2F5EF] dark:bg-[#1B2A22] text-[#3B473F] dark:text-[#C8D6CC] hover:bg-[#E5ECE0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {sunFilters.map((sf) => (
              <button
                key={sf.id}
                type="button"
                onClick={() => setSunFilter(sf.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  sunFilter === sf.id
                    ? 'border-[#1B5E3F] bg-[#EEF5F0] dark:bg-[#1E3327] text-[#1B5E3F] dark:text-[#6EE7B7]'
                    : 'border-[#E3E7DF] dark:border-[#24342B] bg-white dark:bg-[#101914] text-[#526056] dark:text-[#9CB0A2]'
                }`}
              >
                {sf.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filteredPlants.length === 0 ? (
        <div className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-8 text-center">
          <p className="text-base font-semibold text-[#17211B] dark:text-[#ECF2ED]">
            {t.encyclopedia.noResults}
          </p>
          <p className="text-sm text-[#5B695F] dark:text-[#9CB0A2] mt-1">
            {t.encyclopedia.noResultsHint}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlants.map((sp) => {
            const info = getLocalizedSpeciesInfo(sp, lang);
            return (
              <article
                key={sp.id}
                className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] overflow-hidden flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => setSelectedSpecies(sp)}
                  className="text-start block w-full focus-visible:outline-2 focus-visible:outline-[#1B5E3F]"
                >
                  <PlantVisual
                    imageUrl={sp.imageUrl}
                    alt={info.name}
                    leafMotif={sp.leafMotif}
                    motifColor={sp.motifColor}
                    className="h-44 w-full"
                  />
                  <div className="p-4 space-y-2">
                    <div className="text-xs text-[#5B695F] dark:text-[#9CB0A2] flex items-center gap-1.5 flex-wrap">
                      <span>{info.difficultyLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{sp.scientificName}</span>
                      {hasPets && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              sp.climate.petSafe
                                ? 'text-[#1B5E3F] dark:text-[#6EE7B7] font-medium'
                                : 'text-[#B45309] dark:text-[#FCD34D] font-medium'
                            }
                          >
                            {sp.climate.petSafe
                              ? lang === 'en'
                                ? 'Pet Safe'
                                : 'آمنة للحيوانات'
                              : lang === 'en'
                                ? 'Keep from Pets'
                                : 'تنبيه للحيوانات'}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-[#17211B] dark:text-[#ECF2ED]">
                      {info.name}
                    </h2>
                    <p className="text-xs text-[#526056] dark:text-[#9CB0A2] line-clamp-2 leading-relaxed">
                      {info.summary}
                    </p>

                    <div className="pt-2 border-t border-[#EFF2EC] dark:border-[#24342B] grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-[#2E3C33] dark:text-[#D5E3D9]">
                        <Droplets className="w-3.5 h-3.5 text-[#1B5E3F] dark:text-[#6EE7B7] shrink-0" />
                        <span className="tabular-nums">
                          {t.encyclopedia.everyDays(sp.watering.summerDays)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#2E3C33] dark:text-[#D5E3D9]">
                        <Sun className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FCD34D] shrink-0" />
                        <span className="truncate tabular-nums">
                          {sp.sunlight.dailyHoursMin}-{sp.sunlight.dailyHoursMax}{' '}
                          {t.encyclopedia.hoursUnit}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>

                <div className="px-4 py-3 bg-[#FAFBF8] dark:bg-[#101914] border-t border-[#EFF2EC] dark:border-[#24342B] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSpecies(sp)}
                    className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#3B473F] dark:text-[#C8D6CC] hover:text-[#17211B]"
                  >
                    {t.encyclopedia.fullDetails}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddSpeciesToGarden(sp)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#EEF5F0] dark:bg-[#1E3327] hover:bg-[#DFECE3] text-[#1B5E3F] dark:text-[#6EE7B7] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.encyclopedia.addToGarden}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedSpecies && selectedInfo && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={selectedInfo.name}
        >
          <div className="w-full max-w-2xl bg-white dark:bg-[#15201A] rounded-t-3xl md:rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] max-h-[92vh] flex flex-col overflow-hidden">
            <div className="md:hidden w-10 h-1.5 bg-[#D4DBD0] dark:bg-[#2F4338] rounded-full mx-auto mt-3" />

            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAEDE6] dark:border-[#24342B]">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-[#17211B] dark:text-[#ECF2ED] truncate">
                  {selectedInfo.name}
                </h2>
                <p className="text-xs font-mono text-[#5B695F] dark:text-[#9CB0A2]">
                  {selectedSpecies.scientificName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpecies(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#526056] dark:text-[#9CB0A2] hover:bg-[#F1F4EE] dark:hover:bg-[#1E2E25]"
                aria-label={t.actions.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              <PlantVisual
                imageUrl={selectedSpecies.imageUrl}
                alt={selectedInfo.name}
                leafMotif={selectedSpecies.leafMotif}
                motifColor={selectedSpecies.motifColor}
                className="h-52 w-full rounded-2xl"
              />

              <p className="text-sm text-[#2A372E] dark:text-[#D5E3D9] leading-relaxed">
                {selectedInfo.summary}
              </p>

              <div className="rounded-2xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E3E7DF] dark:border-[#24342B] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]">
                    <Sun className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D]" />
                    <span>{t.encyclopedia.sunSection}</span>
                  </div>
                  <span className="text-xs font-semibold text-[#1B5E3F] dark:text-[#6EE7B7]">
                    {getSunLevelLabel(selectedSpecies.sunlight.level, lang)}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="text-[#5B695F] dark:text-[#9CB0A2]">
                      {t.encyclopedia.dailyHours}
                    </div>
                    <div className="font-bold text-[#17211B] dark:text-[#ECF2ED] tabular-nums mt-0.5">
                      {selectedSpecies.sunlight.dailyHoursMin} -{' '}
                      {selectedSpecies.sunlight.dailyHoursMax} {t.encyclopedia.hoursUnit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5B695F] dark:text-[#9CB0A2]">
                      {t.encyclopedia.luxRange}
                    </div>
                    <div className="font-bold font-mono text-[#17211B] dark:text-[#ECF2ED] tabular-nums mt-0.5">
                      {selectedSpecies.sunlight.idealLuxMin.toLocaleString('en-US')} -{' '}
                      {selectedSpecies.sunlight.idealLuxMax.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5B695F] dark:text-[#9CB0A2]">
                      {t.encyclopedia.idealWindows}
                    </div>
                    <div className="font-bold text-[#17211B] dark:text-[#ECF2ED] mt-0.5">
                      {selectedSpecies.sunlight.idealWindows
                        .map((w) => getWindowLabel(w, lang, true))
                        .join(', ')}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#3B473F] dark:text-[#B8CABD] pt-2 border-t border-[#E8ECE3] dark:border-[#24342B]">
                  <strong>{t.encyclopedia.distanceLocation}</strong> {selectedInfo.distanceMeters} —{' '}
                  {selectedInfo.placementTip}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E3E7DF] dark:border-[#24342B] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]">
                    <Droplets className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                    <span>{t.encyclopedia.waterSection}</span>
                  </div>
                  <div className="text-xs text-[#2A372E] dark:text-[#D5E3D9] space-y-1">
                    <div>
                      {lang === 'en' ? 'Summer:' : 'صيفاً:'}{' '}
                      <strong className="tabular-nums">
                        {t.encyclopedia.everyDays(selectedSpecies.watering.summerDays)}
                      </strong>{' '}
                      · {lang === 'en' ? 'Winter:' : 'شتاءً:'}{' '}
                      <strong className="tabular-nums">
                        {t.encyclopedia.everyDays(selectedSpecies.watering.winterDays)}
                      </strong>
                    </div>
                    <div>
                      {lang === 'en' ? 'Amount:' : 'الكمية:'}{' '}
                      <strong className="tabular-nums">{selectedSpecies.watering.amountMl} ml</strong>{' '}
                      · {t.weather.humidity}:{' '}
                      <strong className="tabular-nums">
                        {selectedSpecies.watering.humidityPercent}
                      </strong>
                    </div>
                    <p className="text-[#5B695F] dark:text-[#9CB0A2] pt-1">{selectedInfo.soilRule}</p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E3E7DF] dark:border-[#24342B] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]">
                    <Thermometer className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                    <span>{t.encyclopedia.climateSection}</span>
                  </div>
                  <div className="text-xs text-[#2A372E] dark:text-[#D5E3D9] space-y-1">
                    <div>
                      {lang === 'en' ? 'Ideal temp:' : 'الحرارة المثالية:'}{' '}
                      <strong className="tabular-nums">
                        {selectedSpecies.climate.tempMinC}° - {selectedSpecies.climate.tempMaxC}°C
                      </strong>
                    </div>
                    <p>
                      <strong>{lang === 'en' ? 'Soil:' : 'التربة:'}</strong> {selectedInfo.soilMix}
                    </p>
                    <p>
                      <strong>{lang === 'en' ? 'Feed:' : 'التسميد:'}</strong>{' '}
                      {selectedInfo.fertilizer}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E3E7DF] dark:border-[#24342B] p-3.5 flex items-start gap-2.5 text-xs">
                {selectedSpecies.climate.petSafe ? (
                  <ShieldCheck className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0 mt-0.5" />
                )}
                <span className="text-[#526056] dark:text-[#C8D6CC]">{selectedInfo.toxicityNote}</span>
              </div>

              {lang === 'ar' && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]">
                    {t.encyclopedia.commonIssues}
                  </h3>
                  <div className="space-y-2">
                    {selectedSpecies.commonIssues.map((issue, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#E3E7DF] dark:border-[#24342B] p-3 text-xs space-y-1"
                      >
                        <div className="font-bold text-[#17211B] dark:text-[#ECF2ED]">
                          {issue.symptomAr}
                        </div>
                        <div className="text-[#5B695F] dark:text-[#9CB0A2]">
                          السبب: {issue.causeAr}
                        </div>
                        <div className="text-[#1B5E3F] dark:text-[#6EE7B7] flex items-center gap-1 font-medium">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>الحل: {issue.solutionAr}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#EAEDE6] dark:border-[#24342B] bg-white dark:bg-[#15201A]">
              <button
                type="button"
                onClick={() => {
                  const sp = selectedSpecies;
                  setSelectedSpecies(null);
                  onAddSpeciesToGarden(sp);
                }}
                className="w-full min-h-[48px] rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {t.encyclopedia.addToGarden}: {selectedInfo.shortName}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
