import { useState } from 'react';
import {
  Cloud,
  CloudRain,
  Droplets,
  Loader2,
  MapPin,
  Navigation,
  Sun,
  Wind,
} from 'lucide-react';
import { getUiText } from '../i18n/translations';
import type { AppLanguage, WeatherData } from '../types/plant';
import { analyzeWeatherImpactOnGarden } from '../utils/weatherCare';

interface WeatherWidgetProps {
  lang: AppLanguage;
  weather: WeatherData | null;
  loading: boolean;
  error: string | null;
  onSearchCity: (city: string) => void;
  onUseGps: () => void;
}

export function WeatherWidget({
  lang,
  weather,
  loading,
  error,
  onSearchCity,
  onUseGps,
}: WeatherWidgetProps) {
  const t = getUiText(lang);
  const [cityInput, setCityInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cityInput.trim()) {
      onSearchCity(cityInput.trim());
    }
  };

  const impact = weather ? analyzeWeatherImpactOnGarden(weather, lang) : null;

  const ConditionIcon =
    weather && weather.rainChance >= 50
      ? CloudRain
      : weather && weather.cloudCover >= 50
        ? Cloud
        : Sun;

  return (
    <section className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#EEF5F0] dark:bg-[#1E3327] text-[#1B5E3F] dark:text-[#6EE7B7] flex items-center justify-center shrink-0">
            <ConditionIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#17211B] dark:text-[#ECF2ED]">
              {t.weather.title}
            </h2>
            <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{weather ? weather.locationName : t.weather.noLocation}</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            placeholder={t.weather.searchPlaceholder}
            className="min-h-[42px] w-44 sm:w-56 px-3 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-xs text-[#17211B] dark:text-[#ECF2ED] focus:outline-none focus:border-[#1B5E3F]"
          />
          <button
            type="submit"
            disabled={loading || !cityInput.trim()}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
          >
            {t.weather.updateBtn}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onUseGps}
            className="min-h-[42px] px-3 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#1B2A22] hover:bg-[#EFF4EC] dark:hover:bg-[#22342A] text-[#17211B] dark:text-[#ECF2ED] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            title={t.weather.detectGps}
          >
            <Navigation className="w-3.5 h-3.5 text-[#1B5E3F] dark:text-[#6EE7B7]" />
            <span className="hidden sm:inline">{t.weather.detectGps}</span>
          </button>
        </form>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#5B695F] dark:text-[#9CB0A2] py-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#1B5E3F] dark:text-[#6EE7B7]" />
          <span>{t.weather.loading}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-[#FEF3C7] dark:bg-[#3A2B12] border border-[#F59E0B]/30 px-3.5 py-2.5 text-xs text-[#92400E] dark:text-[#FDE68A]">
          {error}
        </div>
      )}

      {weather && impact && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Metrics */}
          <div className="lg:col-span-5 grid grid-cols-4 gap-2">
            <div className="rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E6EBE2] dark:border-[#24342B] p-3 text-center">
              <div className="text-xl font-bold font-mono tabular-nums text-[#17211B] dark:text-[#ECF2ED]">
                {weather.tempC}°
              </div>
              <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2] mt-0.5 truncate">
                {weather.conditionText}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E6EBE2] dark:border-[#24342B] p-3 text-center">
              <div className="text-lg font-bold font-mono tabular-nums text-[#1B5E3F] dark:text-[#6EE7B7] flex items-center justify-center gap-1">
                <Droplets className="w-3.5 h-3.5" />
                <span>{weather.humidity}%</span>
              </div>
              <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2] mt-0.5">
                {t.weather.humidity}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E6EBE2] dark:border-[#24342B] p-3 text-center">
              <div className="text-lg font-bold font-mono tabular-nums text-[#B45309] dark:text-[#FCD34D]">
                {weather.uvIndex}
              </div>
              <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2] mt-0.5">
                {t.weather.uv}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E6EBE2] dark:border-[#24342B] p-3 text-center">
              <div className="text-lg font-bold font-mono tabular-nums text-[#17211B] dark:text-[#ECF2ED] flex items-center justify-center gap-1">
                <Wind className="w-3.5 h-3.5 text-[#5B695F]" />
                <span>{weather.windKmh}</span>
              </div>
              <div className="text-[11px] text-[#5B695F] dark:text-[#9CB0A2] mt-0.5">
                {t.weather.wind}
              </div>
            </div>
          </div>

          {/* Plant Care Weather Advisory */}
          <div className="lg:col-span-7 rounded-xl bg-[#EEF5F0] dark:bg-[#1A2D23] border border-[#CFE2D5] dark:border-[#2B4637] p-3.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#1B5E3F] dark:text-[#6EE7B7]">
                <span>{impact.headline}</span>
                <span>{impact.wateringFactorLabel}</span>
              </div>
              <p className="text-xs text-[#233229] dark:text-[#D5E3D9] mt-1 leading-relaxed">
                {impact.guidance}
              </p>
            </div>

            {weather.forecast.length > 0 && (
              <div className="mt-3 pt-2.5 border-t border-[#D3E4D8] dark:border-[#2B4637] flex items-center gap-4 overflow-x-auto no-scrollbar text-[11px] text-[#35463B] dark:text-[#B6C8BC]">
                {weather.forecast.map((day, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
                    <span className="font-semibold">{day.dateLabel}:</span>
                    <span className="font-mono tabular-nums">
                      {day.maxTempC}°/{day.minTempC}°
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{day.humidity}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
