import { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { PLANTS_DATABASE } from '../data/plantsDatabase';
import { getUiText, getWindowLabel } from '../i18n/translations';
import type { AppLanguage, PlantSpecies, UserPlant, WindowDirection } from '../types/plant';
import { createUserPlantFromSpecies } from '../utils/careEngine';
import { getLocalizedSpeciesInfo } from '../utils/weatherCare';
import { PlantVisual } from './PlantVisual';

interface AddPlantSheetProps {
  open: boolean;
  onClose: () => void;
  onAddPlant: (plant: UserPlant) => void;
  initialSpecies?: PlantSpecies | null;
  lang: AppLanguage;
}

const ROOM_OPTIONS_AR = ['غرفة المعيشة', 'الشرفة', 'غرفة النوم', 'المطبخ', 'المكتب المنزلي'];
const ROOM_OPTIONS_EN = ['Living Room', 'Balcony', 'Bedroom', 'Kitchen', 'Home Office'];

export function AddPlantSheet({
  open,
  onClose,
  onAddPlant,
  initialSpecies,
  lang,
}: AddPlantSheetProps) {
  const t = getUiText(lang);
  const rooms = lang === 'en' ? ROOM_OPTIONS_EN : ROOM_OPTIONS_AR;
  const [selectedSpecies, setSelectedSpecies] = useState<PlantSpecies>(
    initialSpecies || PLANTS_DATABASE[0]
  );
  const [nickname, setNickname] = useState('');
  const [roomAr, setRoomAr] = useState(rooms[0]);
  const [windowDirection, setWindowDirection] = useState<WindowDirection>(
    (initialSpecies || PLANTS_DATABASE[0]).sunlight.idealWindows[0] || 'east'
  );
  const [distanceFromWindowM, setDistanceFromWindowM] = useState(1.2);
  const [daysAgoWatered, setDaysAgoWatered] = useState(2);

  if (!open) return null;

  const activeSpecies = initialSpecies || selectedSpecies;
  const activeInfo = getLocalizedSpeciesInfo(activeSpecies, lang);

  const handleSelectSpecies = (sp: PlantSpecies) => {
    setSelectedSpecies(sp);
    setWindowDirection(sp.sunlight.idealWindows[0] || 'east');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newPlant = createUserPlantFromSpecies(activeSpecies, {
      nickname: nickname.trim() || activeInfo.shortName,
      roomAr,
      windowDirection,
      distanceFromWindowM,
      daysAgoWatered,
    });
    onAddPlant(newPlant);
    setNickname('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t.actions.addPlant}
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#15201A] rounded-t-3xl md:rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] max-h-[90vh] flex flex-col overflow-hidden">
        <div className="md:hidden w-10 h-1.5 bg-[#D4DBD0] dark:bg-[#2F4338] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAEDE6] dark:border-[#24342B]">
          <h2 className="text-lg font-bold text-[#17211B] dark:text-[#ECF2ED]">
            {lang === 'en' ? 'Add Plant to My Garden' : 'إضافة نبتة إلى حديقتي'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#526056] dark:text-[#9CB0A2] hover:bg-[#F1F4EE] dark:hover:bg-[#1E2E25] transition-colors"
            aria-label={t.actions.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5">
          {!initialSpecies && (
            <div>
              <label className="block text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-2">
                {lang === 'en' ? 'Choose plant species' : 'اختر نوع النبتة'}
              </label>
              <div className="grid grid-cols-2 gap-2.5 max-h-48 overflow-y-auto pr-1">
                {PLANTS_DATABASE.map((sp) => {
                  const active = activeSpecies.id === sp.id;
                  const info = getLocalizedSpeciesInfo(sp, lang);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => handleSelectSpecies(sp)}
                      className={`min-h-[48px] flex items-center gap-2.5 p-2 rounded-xl border text-start transition-colors ${
                        active
                          ? 'border-[#1B5E3F] bg-[#1B5E3F]/10 dark:bg-[#1B5E3F]/25 text-[#17211B] dark:text-[#ECF2ED]'
                          : 'border-[#E3E7DF] dark:border-[#24342B] bg-white dark:bg-[#101914] hover:bg-[#F8FAF6] dark:hover:bg-[#1A2720] text-[#3B473F] dark:text-[#C8D6CC]'
                      }`}
                    >
                      <PlantVisual
                        imageUrl={sp.imageUrl}
                        alt={info.name}
                        leafMotif={sp.leafMotif}
                        motifColor={sp.motifColor}
                        className="w-10 h-10 rounded-lg shrink-0"
                      />
                      <span className="text-xs font-medium line-clamp-2">{info.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="plant-nickname"
              className="block text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5"
            >
              {lang === 'en' ? 'Custom nickname (optional)' : 'اسم مميز للنبتة (اختياري)'}
            </label>
            <input
              id="plant-nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={activeInfo.shortName}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED] focus:outline-none focus:border-[#1B5E3F]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5">
              {lang === 'en' ? 'Placement room' : 'مكان النبتة في المنزل'}
            </label>
            <div className="flex flex-wrap gap-2">
              {rooms.map((room) => (
                <button
                  key={room}
                  type="button"
                  onClick={() => setRoomAr(room)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                    roomAr === room
                      ? 'bg-[#1B5E3F] text-white'
                      : 'bg-[#F1F4EE] dark:bg-[#1D2B23] text-[#3B473F] dark:text-[#C8D6CC] hover:bg-[#E6ECE1]'
                  }`}
                >
                  {room}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="window-dir"
                className="block text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5"
              >
                {t.alerts.windowDir}
              </label>
              <select
                id="window-dir"
                value={windowDirection}
                onChange={(e) => setWindowDirection(e.target.value as WindowDirection)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED]"
              >
                {(['south', 'east', 'west', 'north'] as WindowDirection[]).map((dir) => (
                  <option key={dir} value={dir}>
                    {getWindowLabel(dir, lang, false)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="window-dist"
                className="block text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5"
              >
                {t.alerts.distanceFromWindow} (
                <span className="tabular-nums">{distanceFromWindowM}</span> {t.alerts.meter})
              </label>
              <input
                id="window-dist"
                type="range"
                min={0.3}
                max={4.5}
                step={0.3}
                value={distanceFromWindowM}
                onChange={(e) => setDistanceFromWindowM(Number(e.target.value))}
                className="w-full accent-[#1B5E3F] h-10"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="last-watered"
              className="block text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5"
            >
              {lang === 'en' ? 'Last watered' : 'آخر مرة تم ريّها'}
            </label>
            <select
              id="last-watered"
              value={daysAgoWatered}
              onChange={(e) => setDaysAgoWatered(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED]"
            >
              <option value={0}>{lang === 'en' ? 'Today' : 'اليوم'}</option>
              <option value={1}>{lang === 'en' ? 'Yesterday' : 'أمس'}</option>
              <option value={3}>{lang === 'en' ? '3 days ago' : 'منذ 3 أيام'}</option>
              <option value={5}>{lang === 'en' ? '5 days ago' : 'منذ 5 أيام'}</option>
              <option value={7}>{lang === 'en' ? '1 week ago' : 'منذ أسبوع'}</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>
              {lang === 'en'
                ? 'Save Plant & Activate AI Agent'
                : 'حفظ النبتة وتفعيل وكيل العناية'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
