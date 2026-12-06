const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function getMapsApiKey(): string {
  const key = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (!key) {
    throw new Error('Google Maps Platform API key is not configured.');
  }
  return key;
}

export class WeatherQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WeatherQuotaError';
  }
}

async function fetchJsonChecked(url: string, headers: Record<string, string>) {
  const response = await fetch(url, { method: 'GET', headers });
  const text = await response.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  const errObj = data.error as { status?: string; message?: string } | undefined;
  if (response.status === 429 || errObj?.status === 'RESOURCE_EXHAUSTED') {
    throw new WeatherQuotaError(errObj?.message || 'Google Maps Platform quota exceeded.');
  }

  if (!response.ok) {
    throw new Error(errObj?.message || `Weather service error (${response.status})`);
  }

  return data;
}

export async function geocodeCity(city: string, lang: 'ar' | 'en') {
  const apiKey = getMapsApiKey();
  const url = new URL(
    `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(city)}`
  );
  url.searchParams.set('languageCode', lang);

  const data = await fetchJsonChecked(url.toString(), {
    'Content-Type': 'application/json',
    'X-Goog-Api-Key': apiKey,
    'X-Goog-FieldMask': 'results.placeId,results.location,results.formattedAddress',
    'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
  });

  const results = Array.isArray(data.results) ? data.results : [];
  const first = results[0] as
    | { location?: { latitude?: number; longitude?: number }; formattedAddress?: string }
    | undefined;

  if (!first?.location?.latitude || !first?.location?.longitude) {
    throw new Error(
      lang === 'ar'
        ? `تعذر العثور على المدينة "${city}". جرّب كتابة اسم المدينة بوضوح.`
        : `Could not find coordinates for "${city}". Try a clearer city name.`
    );
  }

  return {
    latitude: first.location.latitude,
    longitude: first.location.longitude,
    locationName: first.formattedAddress || city,
  };
}

export async function reverseGeocodeCoords(lat: number, lng: number, lang: 'ar' | 'en') {
  const apiKey = getMapsApiKey();
  const url = new URL('https://geocode.googleapis.com/v4/geocode/location');
  url.searchParams.set('location.latitude', String(lat));
  url.searchParams.set('location.longitude', String(lng));
  url.searchParams.set('languageCode', lang);

  try {
    const data = await fetchJsonChecked(url.toString(), {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'results.formattedAddress,results.addressComponents',
      'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
    });

    const results = Array.isArray(data.results) ? data.results : [];
    const first = results[0] as
      | {
          formattedAddress?: string;
          addressComponents?: Array<{ longText?: string; types?: string[] }>;
        }
      | undefined;

    const locality = first?.addressComponents?.find(
      (c) => c.types?.includes('locality') || c.types?.includes('administrative_area_level_1')
    )?.longText;

    return locality || first?.formattedAddress || `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
  } catch (err) {
    if (err instanceof WeatherQuotaError) throw err;
    return `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
  }
}

export async function getWeatherForLocation(params: {
  lat?: number;
  lng?: number;
  city?: string;
  lang: 'ar' | 'en';
}) {
  const apiKey = getMapsApiKey();
  const lang = params.lang === 'en' ? 'en' : 'ar';

  let latitude = params.lat;
  let longitude = params.lng;
  let locationName = params.city || '';

  if (typeof latitude !== 'number' || typeof longitude !== 'number' || Number.isNaN(latitude) || Number.isNaN(longitude)) {
    const cityQuery = params.city?.trim() || 'Riyadh';
    const geo = await geocodeCity(cityQuery, lang);
    latitude = geo.latitude;
    longitude = geo.longitude;
    locationName = geo.locationName;
  } else if (!locationName) {
    locationName = await reverseGeocodeCoords(latitude, longitude, lang);
  }

  const currentUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
  currentUrl.searchParams.set('key', apiKey);
  currentUrl.searchParams.set('location.latitude', String(latitude));
  currentUrl.searchParams.set('location.longitude', String(longitude));
  currentUrl.searchParams.set('unitsSystem', 'METRIC');
  currentUrl.searchParams.set('languageCode', lang);

  const forecastUrl = new URL('https://weather.googleapis.com/v1/forecast/days:lookup');
  forecastUrl.searchParams.set('key', apiKey);
  forecastUrl.searchParams.set('location.latitude', String(latitude));
  forecastUrl.searchParams.set('location.longitude', String(longitude));
  forecastUrl.searchParams.set('days', '3');
  forecastUrl.searchParams.set('unitsSystem', 'METRIC');
  forecastUrl.searchParams.set('languageCode', lang);

  const [currentData, forecastData] = await Promise.all([
    fetchJsonChecked(currentUrl.toString(), { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID }),
    fetchJsonChecked(forecastUrl.toString(), { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID }),
  ]);

  const wc = (currentData.weatherCondition || {}) as {
    type?: string;
    description?: { text?: string };
    iconBaseUri?: string;
  };
  const temp = (currentData.temperature || {}) as { degrees?: number };
  const feels = (currentData.feelsLikeTemperature || {}) as { degrees?: number };
  const precip = (currentData.precipitation || {}) as { probability?: { percent?: number } };
  const wind = (currentData.wind || {}) as { speed?: { value?: number } };

  const forecastDaysRaw = Array.isArray(forecastData.forecastDays) ? forecastData.forecastDays : [];
  const forecast = forecastDaysRaw.slice(0, 3).map((d: Record<string, unknown>) => {
    const displayDate = (d.displayDate || {}) as { year?: number; month?: number; day?: number };
    const daytime = (d.daytimeForecast || {}) as {
      weatherCondition?: { type?: string; description?: { text?: string } };
      relativeHumidity?: number;
      uvIndex?: number;
      precipitation?: { probability?: { percent?: number } };
    };
    const maxT = (d.maxTemperature || {}) as { degrees?: number };
    const minT = (d.minTemperature || {}) as { degrees?: number };

    const dateObj =
      displayDate.year && displayDate.month && displayDate.day
        ? new Date(displayDate.year, displayDate.month - 1, displayDate.day)
        : new Date();

    const dateLabel = dateObj.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'short',
      day: 'numeric',
    });

    return {
      dateLabel,
      conditionType: daytime.weatherCondition?.type || 'CLEAR',
      conditionText: daytime.weatherCondition?.description?.text || '',
      maxTempC: Math.round(maxT.degrees ?? 25),
      minTempC: Math.round(minT.degrees ?? 16),
      humidity: Math.round(daytime.relativeHumidity ?? 45),
      uvIndex: Math.round(daytime.uvIndex ?? 3),
      rainChance: Math.round(daytime.precipitation?.probability?.percent ?? 0),
    };
  });

  return {
    locationName,
    latitude,
    longitude,
    tempC: Math.round(temp.degrees ?? 24),
    feelsLikeC: Math.round(feels.degrees ?? temp.degrees ?? 24),
    humidity: Math.round((currentData.relativeHumidity as number | undefined) ?? 45),
    uvIndex: Math.round((currentData.uvIndex as number | undefined) ?? 2),
    windKmh: Math.round(wind.speed?.value ?? 10),
    cloudCover: Math.round((currentData.cloudCover as number | undefined) ?? 10),
    rainChance: Math.round(precip.probability?.percent ?? 0),
    isDaytime: Boolean(currentData.isDaytime ?? true),
    conditionType: wc.type || 'CLEAR',
    conditionText: wc.description?.text || (lang === 'ar' ? 'صافي' : 'Clear'),
    iconUri: wc.iconBaseUri ? `${wc.iconBaseUri}.svg` : undefined,
    forecast,
    fetchedAt: new Date().toISOString(),
  };
}
