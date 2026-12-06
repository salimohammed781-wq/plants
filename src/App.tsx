import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, BookOpen, Camera, Leaf, Plus, User } from 'lucide-react';
import { AddPlantSheet } from './components/AddPlantSheet';
import { AlertsAndSunView } from './components/AlertsAndSunView';
import { EncyclopediaView } from './components/EncyclopediaView';
import { GardenView } from './components/GardenView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlantDetailAgentView } from './components/PlantDetailAgentView';
import { ProfileView } from './components/ProfileView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScannerView } from './components/ScannerView';
import { PLANTS_DATABASE } from './data/plantsDatabase';
import { getUiText } from './i18n/translations';
import type {
  AppLanguage,
  PlantSpecies,
  ThemeMode,
  UserPlant,
  UserProfile,
  WeatherData,
} from './types/plant';
import { computeSmartAlerts, createUserPlantFromSpecies } from './utils/careEngine';

type AppTab = 'garden' | 'scanner' | 'encyclopedia' | 'alerts' | 'profile';

const PLANTS_STORAGE_KEY = 'nabtati_garden_plants_v1';
const PROFILE_STORAGE_KEY = 'nabtati_user_profile_v1';
const LANG_STORAGE_KEY = 'nabtati_lang_v1';
const THEME_STORAGE_KEY = 'nabtati_theme_v1';

const DEFAULT_PROFILE: UserProfile = {
  name: 'سالي',
  email: 'alwaylysaly26@gmail.com',
  city: 'Riyadh',
  experienceLevel: 'intermediate',
  homeLightProfile: 'bright',
  hasPets: false,
  weatherSyncEnabled: true,
};

function buildInitialStarterGarden(): UserPlant[] {
  const monstera = PLANTS_DATABASE.find((p) => p.id === 'monstera-deliciosa')!;
  const snake = PLANTS_DATABASE.find((p) => p.id === 'sansevieria-snake')!;
  const mint = PLANTS_DATABASE.find((p) => p.id === 'mint-basil-herbs')!;
  const fig = PLANTS_DATABASE.find((p) => p.id === 'ficus-lyrata')!;

  const p1 = createUserPlantFromSpecies(monstera, {
    nickname: 'مونستيرا الصالة',
    roomAr: 'غرفة المعيشة',
    windowDirection: 'east',
    distanceFromWindowM: 1.4,
    daysAgoWatered: 7,
  });

  const p2 = createUserPlantFromSpecies(mint, {
    nickname: 'نعناع وريحان الشرفة',
    roomAr: 'المطبخ',
    windowDirection: 'south',
    distanceFromWindowM: 0.4,
    daysAgoWatered: 3,
  });

  const p3 = createUserPlantFromSpecies(fig, {
    nickname: 'فيكس الكمان',
    roomAr: 'غرفة المعيشة',
    windowDirection: 'north',
    distanceFromWindowM: 2.8,
    daysAgoWatered: 4,
  });

  const p4 = createUserPlantFromSpecies(snake, {
    nickname: 'جلد النمر',
    roomAr: 'غرفة النوم',
    windowDirection: 'east',
    distanceFromWindowM: 2.0,
    daysAgoWatered: 6,
  });

  return [p1, p2, p3, p4];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('garden');
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [preselectedSpecies, setPreselectedSpecies] = useState<PlantSpecies | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const [lang, setLang] = useState<AppLanguage>(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_PROFILE;
  });

  const [plants, setPlants] = useState<UserPlant[]>(() => {
    try {
      const saved = localStorage.getItem(PLANTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const t = getUiText(lang);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.title =
      lang === 'en'
        ? 'Nabtati — Smart Home Plant Care & AI Companion'
        : 'نبتتي — رفيقك الذكي للعناية بالنباتات المنزلية';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(PLANTS_STORAGE_KEY, JSON.stringify(plants));
    } catch {
      // ignore
    }
  }, [plants]);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const loadWeather = useCallback(
    async (opts: { city?: string; lat?: number; lng?: number; langOverride?: AppLanguage }) => {
      const activeLang = opts.langOverride || lang;
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const url = new URL('/api/weather', window.location.origin);
        url.searchParams.set('lang', activeLang);
        if (typeof opts.lat === 'number' && typeof opts.lng === 'number') {
          url.searchParams.set('lat', String(opts.lat));
          url.searchParams.set('lng', String(opts.lng));
        } else if (opts.city) {
          url.searchParams.set('city', opts.city);
        }

        const res = await fetch(url.toString());
        const data = await res.json();
        if (res.status === 429 || data.quotaExceeded) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          throw new Error(data.error || 'Quota exceeded');
        }
        if (!res.ok) {
          throw new Error(data.error || 'Weather lookup failed');
        }
        setWeather(data.weather);
        if (data.weather?.locationName) {
          setProfile((prev) => ({
            ...prev,
            city: data.weather.locationName,
            latitude: data.weather.latitude,
            longitude: data.weather.longitude,
          }));
        }
      } catch (err) {
        setWeatherError(
          err instanceof Error
            ? err.message
            : activeLang === 'en'
              ? 'Unable to fetch local weather.'
              : 'تعذر جلب بيانات الطقس المحلية.'
        );
      } finally {
        setWeatherLoading(false);
      }
    },
    [lang]
  );

  useEffect(() => {
    if (profile.weatherSyncEnabled) {
      if (typeof profile.latitude === 'number' && typeof profile.longitude === 'number') {
        loadWeather({ lat: profile.latitude, lng: profile.longitude });
      } else {
        loadWeather({ city: profile.city || 'Riyadh' });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const handleUseGpsWeather = () => {
    if (!navigator.geolocation) {
      setWeatherError(
        lang === 'en'
          ? 'Geolocation is unavailable in this browser; please enter a city.'
          : 'تحديد الموقع غير متاح في هذا المتصفح؛ يرجى كتابة اسم المدينة.'
      );
      return;
    }
    setWeatherLoading(true);
    setWeatherError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        loadWeather({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setWeatherLoading(false);
        setWeatherError(
          lang === 'en'
            ? 'Location permission was declined. You can search by city name instead.'
            : 'لم يتم منح إذن الموقع الجغرافي. يمكنك البحث باسم المدينة يدوياً.'
        );
      },
      { timeout: 10000 }
    );
  };

  const smartAlerts = useMemo(() => computeSmartAlerts(plants, lang), [plants, lang]);
  const urgentCount = smartAlerts.filter(
    (a) => a.priority === 'urgent' || a.priority === 'today'
  ).length;

  const selectedPlant = useMemo(
    () => plants.find((p) => p.id === selectedPlantId) || null,
    [plants, selectedPlantId]
  );

  const handleWaterPlant = (plantId: string) => {
    const now = new Date().toISOString();
    setPlants((prev) =>
      prev.map((p) =>
        p.id === plantId
          ? {
              ...p,
              lastWateredAt: now,
              careLogs: [
                {
                  id: `water-${Date.now()}`,
                  type: 'water',
                  timestamp: now,
                  noteAr:
                    lang === 'en'
                      ? `Watered (${p.amountMl} ml)`
                      : `تم ري النبتة (${p.amountMl} مل)`,
                },
                ...p.careLogs,
              ],
            }
          : p
      )
    );
  };

  const handleRotatePlant = (plantId: string) => {
    const now = new Date().toISOString();
    setPlants((prev) =>
      prev.map((p) =>
        p.id === plantId
          ? {
              ...p,
              lastRotatedAt: now,
              careLogs: [
                {
                  id: `rot-${Date.now()}`,
                  type: 'rotate',
                  timestamp: now,
                  noteAr:
                    lang === 'en'
                      ? 'Rotated pot a quarter-turn for even light'
                      : 'تدوير الأصيص ربع دورة لتوزيع الضوء بالتساوي',
                },
                ...p.careLogs,
              ],
            }
          : p
      )
    );
  };

  const handleUpdatePlant = (updated: UserPlant) => {
    setPlants((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDeletePlant = (plantId: string) => {
    setPlants((prev) => prev.filter((p) => p.id !== plantId));
    setSelectedPlantId(null);
  };

  const handleAddPlant = (newPlant: UserPlant) => {
    setPlants((prev) => [newPlant, ...prev]);
    setSelectedPlantId(null);
    setActiveTab('garden');
  };

  const handleOpenAddWithSpecies = (species: PlantSpecies) => {
    setPreselectedSpecies(species);
    setAddSheetOpen(true);
  };

  const handleNavChange = (tab: AppTab) => {
    setSelectedPlantId(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: typeof Leaf;
    badge?: number;
  }> = [
    { id: 'garden', label: t.nav.garden, shortLabel: t.nav.garden, icon: Leaf },
    { id: 'scanner', label: t.nav.scanner, shortLabel: t.nav.scanner, icon: Camera },
    { id: 'encyclopedia', label: t.nav.encyclopedia, shortLabel: t.nav.encyclopedia, icon: BookOpen },
    {
      id: 'alerts',
      label: t.nav.alerts,
      shortLabel: t.nav.alertsShort,
      icon: Bell,
      badge: urgentCount,
    },
    { id: 'profile', label: t.nav.profile, shortLabel: t.nav.profile, icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F4] dark:bg-[#0D1410] text-[#17211B] dark:text-[#ECF2ED]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 h-[54px] md:h-16 bg-white/90 dark:bg-[#121C16]/90 backdrop-blur-md border-b border-[#E3E7DF] dark:border-[#24342B]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavChange('garden')}
            className="font-display text-xl font-bold tracking-tight text-[#1B5E3F] dark:text-[#6EE7B7] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4B5950] dark:text-[#A4B8AA]"
            aria-label="Primary Navigation"
          >
            {navItems.map((item) => {
              const active = !selectedPlant && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavChange(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[#1B5E3F] dark:text-[#6EE7B7] font-semibold border-[#1B5E3F] dark:border-[#6EE7B7]'
                      : 'border-transparent hover:text-[#17211B] dark:hover:text-[#ECF2ED]'
                  }`}
                >
                  {item.label}
                  {item.badge && item.badge > 0 ? ` (${item.badge})` : ''}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton lang={lang} variant="header" />
            <button
              type="button"
              onClick={() => {
                setPreselectedSpecies(null);
                setAddSheetOpen(true);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.actions.addPlant}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {selectedPlant ? (
          <PlantDetailAgentView
            plant={selectedPlant}
            lang={lang}
            weather={weather}
            onBack={() => setSelectedPlantId(null)}
            onUpdatePlant={handleUpdatePlant}
            onDeletePlant={handleDeletePlant}
            onWaterPlant={handleWaterPlant}
            onRotatePlant={handleRotatePlant}
          />
        ) : activeTab === 'garden' ? (
          <GardenView
            plants={plants}
            lang={lang}
            weather={weather}
            weatherLoading={weatherLoading}
            weatherError={weatherError}
            onSearchWeatherCity={(city) => loadWeather({ city })}
            onUseGpsWeather={handleUseGpsWeather}
            onWaterPlant={handleWaterPlant}
            onSelectPlant={(id) => {
              setSelectedPlantId(id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAddPlant={() => {
              setPreselectedSpecies(null);
              setAddSheetOpen(true);
            }}
            onOpenScanner={() => handleNavChange('scanner')}
            onOpenEncyclopedia={() => handleNavChange('encyclopedia')}
            onQuickAddSpecies={(sp) => handleAddPlant(createUserPlantFromSpecies(sp))}
            onLoadDemoGarden={() => setPlants(buildInitialStarterGarden())}
          />
        ) : activeTab === 'scanner' ? (
          <ScannerView
            lang={lang}
            weather={weather}
            onSaveDiagnosedPlant={(plant) => {
              setPlants((prev) => [plant, ...prev]);
              setSelectedPlantId(plant.id);
              setActiveTab('garden');
            }}
          />
        ) : activeTab === 'encyclopedia' ? (
          <EncyclopediaView
            lang={lang}
            hasPets={profile.hasPets}
            onAddSpeciesToGarden={handleOpenAddWithSpecies}
          />
        ) : activeTab === 'alerts' ? (
          <AlertsAndSunView
            lang={lang}
            alerts={smartAlerts}
            plants={plants}
            onWaterPlant={handleWaterPlant}
            onRotatePlant={handleRotatePlant}
            onSelectPlant={(id) => {
              setSelectedPlantId(id);
              setActiveTab('garden');
            }}
          />
        ) : (
          <ProfileView
            profile={profile}
            onUpdateProfile={setProfile}
            lang={lang}
            onChangeLang={setLang}
            theme={theme}
            onChangeTheme={setTheme}
            plants={plants}
            onRefreshWeatherByCity={(city) => loadWeather({ city })}
            onUseGpsWeather={handleUseGpsWeather}
            onRestoreBackup={(data) => {
              if (data.plants) setPlants(data.plants);
              if (data.profile) setProfile((prev) => ({ ...prev, ...data.profile }));
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation Bar (5 Tabs) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#121C16]/95 backdrop-blur-md border-t border-[#E3E7DF] dark:border-[#24342B] pb-safe"
        aria-label="Mobile Navigation"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = !selectedPlant && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavChange(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center relative transition-colors ${
                  active
                    ? 'text-[#1B5E3F] dark:text-[#6EE7B7]'
                    : 'text-[#5C6A60] dark:text-[#9CB0A2]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -left-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B45309] text-white text-[10px] font-mono tabular-nums flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span
                  className={`text-[10px] mt-1 whitespace-nowrap ${
                    active ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <AddPlantSheet
        open={addSheetOpen}
        onClose={() => {
          setAddSheetOpen(false);
          setPreselectedSpecies(null);
        }}
        onAddPlant={handleAddPlant}
        initialSpecies={preselectedSpecies}
        lang={lang}
      />

      <OfflineIndicator lang={lang} />
    </div>
  );
}
