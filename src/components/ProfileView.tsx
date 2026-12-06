import { useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudSun,
  Download,
  Globe,
  Moon,
  Navigation,
  ShieldCheck,
  Sun,
  Upload,
  User,
} from 'lucide-react';
import { getUiText } from '../i18n/translations';
import type { AppLanguage, ThemeMode, UserPlant, UserProfile } from '../types/plant';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
  lang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  plants: UserPlant[];
  onRefreshWeatherByCity: (city: string) => void;
  onUseGpsWeather: () => void;
  onRestoreBackup: (data: { plants?: UserPlant[]; profile?: Partial<UserProfile> }) => void;
}

export function ProfileView({
  profile,
  onUpdateProfile,
  lang,
  onChangeLang,
  theme,
  onChangeTheme,
  plants,
  onRefreshWeatherByCity,
  onUseGpsWeather,
  onRestoreBackup,
}: ProfileViewProps) {
  const t = getUiText(lang);
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportToDownloads = () => {
    const payload = {
      app: 'nabtati',
      exportedAt: new Date().toISOString(),
      profile,
      plants,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nabtati-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setBackupFeedback(
      lang === 'en'
        ? 'Backup file saved to your Downloads folder.'
        : 'تم حفظ ملف النسخة الاحتياطية في مجلد التنزيلات.'
    );
    setTimeout(() => setBackupFeedback(null), 4000);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed && (Array.isArray(parsed.plants) || parsed.profile)) {
        onRestoreBackup({
          plants: Array.isArray(parsed.plants) ? parsed.plants : undefined,
          profile: parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : undefined,
        });
        if (parsed.profile) {
          setDraft((prev) => ({ ...prev, ...parsed.profile }));
        }
        setBackupFeedback(
          lang === 'en'
            ? 'Garden backup restored successfully.'
            : 'تمت استعادة بيانات حديقتك من الملف بنجاح.'
        );
      } else {
        throw new Error('Invalid format');
      }
    } catch {
      setBackupFeedback(
        lang === 'en'
          ? 'Could not read backup file. Please select a valid Nabtati JSON file.'
          : 'تعذر قراءة الملف. يرجى اختيار ملف نسخة احتياطية صالح من نبتتي.'
      );
    } finally {
      e.target.value = '';
      setTimeout(() => setBackupFeedback(null), 4000);
    }
  };

  const totalLogs = plants.reduce((sum, p) => sum + p.careLogs.length, 0);
  const healthyCount = plants.filter((p) => p.healthStatus === 'healthy').length;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draft);
    if (draft.city.trim() && draft.city.trim() !== profile.city.trim()) {
      onRefreshWeatherByCity(draft.city.trim());
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Summary */}
      <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[#1B5E3F] text-white flex items-center justify-center shrink-0">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#17211B] dark:text-[#ECF2ED]">
                {draft.name || t.profile.title}
              </h1>
              <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-0.5">{draft.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E6EBE2] dark:border-[#24342B] px-3.5 py-2.5">
              <div className="text-lg font-bold font-mono tabular-nums text-[#17211B] dark:text-[#ECF2ED]">
                {plants.length}
              </div>
              <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2]">
                {t.profile.totalPlants}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E6EBE2] dark:border-[#24342B] px-3.5 py-2.5">
              <div className="text-lg font-bold font-mono tabular-nums text-[#1B5E3F] dark:text-[#6EE7B7]">
                {healthyCount}
              </div>
              <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2]">
                {t.profile.healthyPlants}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E6EBE2] dark:border-[#24342B] px-3.5 py-2.5">
              <div className="text-lg font-bold font-mono tabular-nums text-[#17211B] dark:text-[#ECF2ED]">
                {totalLogs}
              </div>
              <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2]">
                {t.profile.totalLogs}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Theme & Language Preferences */}
        <section className="lg:col-span-5 bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5 space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#17211B] dark:text-[#ECF2ED]">
              {t.profile.appearanceTitle}
            </h2>
            <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-0.5">
              {t.profile.subtitle}
            </p>
          </div>

          {/* Morning / Night Theme Switcher */}
          <div>
            <div className="text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-2">
              {t.profile.themeLabel}
            </div>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F2F5EF] dark:bg-[#0E1612]">
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  theme === 'light'
                    ? 'bg-white text-[#17211B] shadow-sm'
                    : 'text-[#526056] dark:text-[#9CB0A2]'
                }`}
              >
                <Sun className="w-4 h-4 text-[#B45309]" />
                <span>{t.actions.lightMode}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#1D2D24] text-[#ECF2ED] shadow-sm'
                    : 'text-[#526056] dark:text-[#9CB0A2]'
                }`}
              >
                <Moon className="w-4 h-4 text-[#6EE7B7]" />
                <span>{t.actions.darkMode}</span>
              </button>
            </div>
          </div>

          {/* Language Switcher */}
          <div>
            <div className="text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-2">
              {t.profile.languageLabel}
            </div>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F2F5EF] dark:bg-[#0E1612]">
              <button
                type="button"
                onClick={() => onChangeLang('ar')}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  lang === 'ar'
                    ? 'bg-white dark:bg-[#1D2D24] text-[#17211B] dark:text-[#ECF2ED] shadow-sm'
                    : 'text-[#526056] dark:text-[#9CB0A2]'
                }`}
              >
                <Globe className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                <span>العربية</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  lang === 'en'
                    ? 'bg-white dark:bg-[#1D2D24] text-[#17211B] dark:text-[#ECF2ED] shadow-sm'
                    : 'text-[#526056] dark:text-[#9CB0A2]'
                }`}
              >
                <Globe className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                <span>English</span>
              </button>
            </div>
          </div>

          {/* Install App & Save Backup to Downloads */}
          <div className="pt-4 border-t border-[#ECEFE8] dark:border-[#24342B] space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]">
                {lang === 'en' ? 'Save App & Downloads Backup' : 'حفظ التطبيق والتنزيلات'}
              </h3>
              <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-0.5 leading-relaxed">
                {lang === 'en'
                  ? 'Install Nabtati on your phone/PC to use offline, or save a garden backup file to Downloads.'
                  : 'ثبّت تطبيق نبتتي على هاتفك أو جهازك ليعمل دون إنترنت، أو احفظ ملف حديقتك في التنزيلات.'}
              </p>
            </div>

            <PWAInstallButton lang={lang} variant="card" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportToDownloads}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#101914] hover:bg-[#EEF5F0] dark:hover:bg-[#1E3327] text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7] shrink-0" />
                <span>
                  {lang === 'en' ? 'Save to Downloads' : 'حفظ نسخة في التنزيلات'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#101914] hover:bg-[#EEF5F0] dark:hover:bg-[#1E3327] text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] flex items-center justify-center gap-1.5 transition-colors"
              >
                <Upload className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7] shrink-0" />
                <span>{lang === 'en' ? 'Restore Backup' : 'استعادة نسخة محفوظة'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </div>

            {backupFeedback && (
              <div className="rounded-xl bg-[#EEF5F0] dark:bg-[#1A2E23] border border-[#CFE2D5] dark:border-[#2B4637] px-3.5 py-2 text-xs font-medium text-[#1B5E3F] dark:text-[#6EE7B7]">
                {backupFeedback}
              </div>
            )}
          </div>
        </section>

        {/* Personal Details & Weather Sync Form */}
        <section className="lg:col-span-7 bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5">
          <h2 className="text-base font-bold text-[#17211B] dark:text-[#ECF2ED] mb-4">
            {t.profile.personalInfo}
          </h2>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5"
                >
                  {t.profile.nameLabel}
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED] focus:outline-none focus:border-[#1B5E3F]"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5"
                >
                  {t.profile.emailLabel}
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED] focus:outline-none focus:border-[#1B5E3F]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-city"
                className="block text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5"
              >
                {t.profile.cityLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="profile-city"
                  type="text"
                  value={draft.city}
                  onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED] focus:outline-none focus:border-[#1B5E3F]"
                />
                <button
                  type="button"
                  onClick={onUseGpsWeather}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#1B2A22] text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Navigation className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                  <span>{t.weather.detectGps}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-exp"
                  className="block text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5"
                >
                  {t.profile.experienceLabel}
                </label>
                <select
                  id="profile-exp"
                  value={draft.experienceLevel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      experienceLevel: e.target.value as UserProfile['experienceLevel'],
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED]"
                >
                  <option value="beginner">{t.profile.expLevels.beginner}</option>
                  <option value="intermediate">{t.profile.expLevels.intermediate}</option>
                  <option value="expert">{t.profile.expLevels.expert}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-light"
                  className="block text-xs font-semibold text-[#17211B] dark:text-[#ECF2ED] mb-1.5"
                >
                  {t.profile.lightProfileLabel}
                </label>
                <select
                  id="profile-light"
                  value={draft.homeLightProfile}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      homeLightProfile: e.target.value as UserProfile['homeLightProfile'],
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED]"
                >
                  <option value="bright">{t.profile.lightProfiles.bright}</option>
                  <option value="moderate">{t.profile.lightProfiles.moderate}</option>
                  <option value="sunny_balcony">{t.profile.lightProfiles.sunny_balcony}</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <label className="flex items-center gap-3 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E5EAE1] dark:border-[#24342B] bg-[#FAFBF8] dark:bg-[#101914] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.hasPets}
                  onChange={(e) => setDraft({ ...draft, hasPets: e.target.checked })}
                  className="w-4 h-4 accent-[#1B5E3F]"
                />
                <ShieldCheck className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7] shrink-0" />
                <span className="text-xs font-medium text-[#17211B] dark:text-[#ECF2ED]">
                  {t.profile.petsLabel}
                </span>
              </label>

              <label className="flex items-center gap-3 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E5EAE1] dark:border-[#24342B] bg-[#FAFBF8] dark:bg-[#101914] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.weatherSyncEnabled}
                  onChange={(e) => setDraft({ ...draft, weatherSyncEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#1B5E3F]"
                />
                <CloudSun className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7] shrink-0" />
                <span className="text-xs font-medium text-[#17211B] dark:text-[#ECF2ED]">
                  {t.profile.weatherSyncLabel}
                </span>
              </label>
            </div>

            {savedNotice && (
              <div className="rounded-xl bg-[#EEF5F0] dark:bg-[#1A2E23] border border-[#CFE2D5] dark:border-[#2B4637] px-4 py-2.5 text-xs font-semibold text-[#1B5E3F] dark:text-[#6EE7B7] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.profile.savedToast}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] text-white text-sm font-semibold transition-colors"
            >
              {t.actions.save}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
