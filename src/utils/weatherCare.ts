import type { AppLanguage, PlantSpecies, WeatherData } from '../types/plant';

export interface WeatherCareImpact {
  wateringFactorLabel: string;
  headline: string;
  guidance: string;
  severity: 'normal' | 'warm' | 'humid' | 'cold';
}

export function analyzeWeatherImpactOnGarden(
  weather: WeatherData,
  lang: AppLanguage
): WeatherCareImpact {
  const { tempC, humidity, uvIndex, rainChance } = weather;

  if (tempC >= 32 || (tempC >= 27 && humidity <= 35)) {
    return {
      severity: 'warm',
      wateringFactorLabel:
        lang === 'ar' ? 'تبخر سريع — راقب التربة يومياً' : 'Fast evaporation — check soil daily',
      headline:
        lang === 'ar'
          ? 'طقس حار أو جاف اليوم'
          : 'Hot or dry weather today',
      guidance:
        lang === 'ar'
          ? `الحرارة ${tempC}°م والرطوبة ${humidity}%. اسقِ في الصباح الباكر، وظلّل النباتات القريبة من النوافذ الجنوبية (UV ${uvIndex}) مع زيادة رطوبة المونستيرا والكالاتيا.`
          : `Temp is ${tempC}°C with ${humidity}% humidity. Water early in the morning, shield plants near south windows (UV ${uvIndex}), and boost humidity around tropical foliage.`,
    };
  }

  if (tempC <= 13) {
    return {
      severity: 'cold',
      wateringFactorLabel:
        lang === 'ar' ? 'نمو بطيء — باعِد بين الريات' : 'Slower uptake — space out watering',
      headline:
        lang === 'ar'
          ? 'انخفاض ملموس في الحرارة'
          : 'Cooler weather alert',
      guidance:
        lang === 'ar'
          ? `الحرارة ${tempC}°م. أدخل النباتات الاستوائية الحساسة من الشرفات المفتوحة وقلل كمية الري لتفادي برودة الجذور.`
          : `Temp is ${tempC}°C. Bring sensitive tropicals inside from open balconies and reduce watering volume to keep roots warm.`,
    };
  }

  if (humidity >= 75 || rainChance >= 60) {
    return {
      severity: 'humid',
      wateringFactorLabel:
        lang === 'ar' ? 'رطوبة مرتفعة — أخر الري يوماً' : 'High humidity — delay watering 1–2 days',
      headline:
        lang === 'ar'
          ? 'أجواء رطبة أو ممطرة'
          : 'Humid or rainy conditions',
      guidance:
        lang === 'ar'
          ? `الرطوبة ${humidity}% واحتمال المطر ${rainChance}%. التربة تجف أبطأ اليوم؛ افحص السطح قبل الري وزد التهوية حول الأوراق.`
          : `Humidity is ${humidity}% with ${rainChance}% rain chance. Soil dries slower today—check top 5 cm before watering and ensure airflow.`,
    };
  }

  return {
    severity: 'normal',
    wateringFactorLabel:
      lang === 'ar' ? 'ظروف مثالية — التزم بالجدول' : 'Balanced climate — follow schedule',
    headline:
      lang === 'ar'
        ? 'أجواء معتدلة ومناسبة للنباتات'
        : 'Ideal climate for home plants',
    guidance:
      lang === 'ar'
        ? `الحرارة ${tempC}°م والرطوبة ${humidity}% مثالية للنمو النشط؛ استمر على مواعيد الري والتدوير الأسبوعية.`
        : `${tempC}°C and ${humidity}% humidity provide balanced conditions for steady growth—stay on your regular schedule.`,
  };
}

const ENGLISH_CATEGORY_LABELS: Record<PlantSpecies['category'], string> = {
  indoor: 'Indoor Foliage',
  sunny: 'Sun-Loving',
  succulent: 'Succulents & Cacti',
  herbs: 'Culinary Herbs',
};

const ENGLISH_DIFFICULTY_LABELS: Record<PlantSpecies['difficulty'], string> = {
  'سهل': 'Easy',
  'متوسط': 'Moderate',
  'متقدم': 'Advanced',
};

const SPECIES_EN_OVERRIDES: Record<
  string,
  {
    summaryEn: string;
    soilRuleEn: string;
    placementTipEn: string;
    soilMixEn: string;
    fertilizerEn: string;
    toxicityNoteEn: string;
  }
> = {
  'monstera-deliciosa': {
    summaryEn: 'Iconic tropical climber famed for large fenestrated leaves and fast adaptation to bright indirect indoor light.',
    soilRuleEn: 'Water thoroughly when the top 5 cm of soil feels dry; drain excess water.',
    placementTipEn: 'Thrives near an east window or filtered south/west light; harsh noon sun scorches leaves.',
    soilMixEn: 'Chunky aroid mix: peat/coco coir + pine bark + perlite.',
    fertilizerEn: 'Balanced NPK 20-20-20 diluted every 3 weeks in spring and summer.',
    toxicityNoteEn: 'Toxic to cats and dogs if chewed due to calcium oxalate crystals.',
  },
  'sansevieria-snake': {
    summaryEn: 'Ultra-resilient upright succulent that tolerates low light, dry indoor air, and infrequent watering.',
    soilRuleEn: 'Water only after the potting mix has dried completely all the way down.',
    placementTipEn: 'Survives dim corners, yet grows noticeably faster with crisp variegation in medium-bright light.',
    soilMixEn: 'Fast-draining cactus and succulent mix with coarse sand and perlite.',
    fertilizerEn: 'Mild succulent feed once monthly during summer.',
    toxicityNoteEn: 'Mildly toxic to pets if ingested.',
  },
  'ficus-lyrata': {
    summaryEn: 'Statement indoor tree with violin-shaped glossy leaves that prefers a stable bright spot and steady routine.',
    soilRuleEn: 'Water when top 5–7 cm is dry without leaving standing water in the saucer.',
    placementTipEn: 'Needs abundant bright light; rotate the pot a quarter-turn weekly for upright symmetry.',
    soilMixEn: 'Rich, aerated potting mix with 25% perlite.',
    fertilizerEn: 'Nitrogen-rich foliage feed every 2 weeks in warm months.',
    toxicityNoteEn: 'Milky sap can irritate skin and pets.',
  },
  'mint-basil-herbs': {
    summaryEn: 'Fast-growing culinary herbs ideal for sunny kitchen sills; regular pinching keeps growth bushy and aromatic.',
    soilRuleEn: 'Keep soil evenly moist without waterlogging; dislikes prolonged drought.',
    placementTipEn: 'Needs at least 5 hours of direct morning sun to maintain strong essential oils and compact stems.',
    soilMixEn: 'Light organic potting mix enriched with compost and perlite.',
    fertilizerEn: 'Liquid organic kelp or compost tea every 3 weeks.',
    toxicityNoteEn: 'Completely pet-safe and edible.',
  },
  'aloe-vera': {
    summaryEn: 'Medicinal desert succulent storing moisture in thick leaves, thriving in bright sun and gritty dry soil.',
    soilRuleEn: 'Deep soak only after soil is 100% dry.',
    placementTipEn: 'South or west windowsill is ideal; move slightly back if leaves turn reddish-brown in intense heat.',
    soilMixEn: '50% potting soil + 50% coarse sand, pumice, and perlite.',
    fertilizerEn: 'Light succulent fertilizer twice across spring and summer.',
    toxicityNoteEn: 'Inner gel is soothing topically, but outer rind is unsafe for cats and dogs.',
  },
};

export function getLocalizedSpeciesInfo(species: PlantSpecies, lang: AppLanguage) {
  if (lang === 'ar') {
    return {
      name: species.nameAr,
      shortName: species.nameAr.split('(')[0].trim(),
      categoryLabel:
        species.category === 'indoor'
          ? 'نباتات داخلية'
          : species.category === 'sunny'
            ? 'نباتات شمسية'
            : species.category === 'succulent'
              ? 'عصاريات وصبار'
              : 'أعشاب عطرية',
      difficultyLabel: `${species.difficulty} العناية`,
      summary: species.summaryAr,
      soilRule: species.watering.soilRuleAr,
      placementTip: species.sunlight.placementTipAr,
      distanceMeters: species.sunlight.distanceMeters,
      soilMix: species.climate.soilMixAr,
      fertilizer: species.climate.fertilizerAr,
      toxicityNote: species.climate.toxicityNoteAr,
    };
  }

  const ov = SPECIES_EN_OVERRIDES[species.id];
  return {
    name: species.nameEn,
    shortName: species.nameEn,
    categoryLabel: ENGLISH_CATEGORY_LABELS[species.category],
    difficultyLabel: `${ENGLISH_DIFFICULTY_LABELS[species.difficulty]} Care`,
    summary:
      ov?.summaryEn ||
      `${species.nameEn} (${species.scientificName}) — thriving at ${species.sunlight.dailyHoursMin}–${species.sunlight.dailyHoursMax} daily light hours and watered every ${species.watering.summerDays} days in summer.`,
    soilRule:
      ov?.soilRuleEn ||
      `Water ~${species.watering.amountMl} ml every ${species.watering.summerDays} days in summer (${species.watering.winterDays} days in winter) when top soil dries.`,
    placementTip:
      ov?.placementTipEn ||
      `Best placed ${species.sunlight.idealLuxMin.toLocaleString('en-US')}–${species.sunlight.idealLuxMax.toLocaleString('en-US')} Lux away from harsh drafts.`,
    distanceMeters: `${species.sunlight.idealLuxMin.toLocaleString('en-US')}–${species.sunlight.idealLuxMax.toLocaleString('en-US')} Lux`,
    soilMix: ov?.soilMixEn || 'Well-draining indoor potting mix with perlite.',
    fertilizer: ov?.fertilizerEn || 'Balanced liquid fertilizer monthly during spring and summer.',
    toxicityNote: species.climate.petSafe
      ? 'Non-toxic and pet-safe for cats and dogs.'
      : ov?.toxicityNoteEn || 'Keep out of reach of curious pets.',
  };
}
