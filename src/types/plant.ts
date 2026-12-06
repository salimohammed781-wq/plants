export type SunLevel = 'low' | 'indirect' | 'partial' | 'direct';

export type WindowDirection = 'north' | 'east' | 'south' | 'west';

export type HealthStatus = 'healthy' | 'attention' | 'critical';

export type PlantCategory = 'indoor' | 'sunny' | 'succulent' | 'herbs';

export type LeafMotif = 'monstera' | 'upright' | 'trailing' | 'rosette' | 'herb' | 'tree' | 'flower';

export interface PlantIssueGuide {
  symptomAr: string;
  causeAr: string;
  solutionAr: string;
}

export interface PlantSpecies {
  id: string;
  nameAr: string;
  nameEn: string;
  scientificName: string;
  category: PlantCategory;
  difficulty: 'سهل' | 'متوسط' | 'متقدم';
  imageUrl?: string;
  motifColor: string;
  leafMotif: LeafMotif;
  summaryAr: string;
  watering: {
    summerDays: number;
    winterDays: number;
    amountMl: number;
    soilRuleAr: string;
    humidityPercent: string;
  };
  sunlight: {
    level: SunLevel;
    labelAr: string;
    dailyHoursMin: number;
    dailyHoursMax: number;
    idealLuxMin: number;
    idealLuxMax: number;
    idealWindows: WindowDirection[];
    distanceMeters: string;
    placementTipAr: string;
  };
  climate: {
    tempMinC: number;
    tempMaxC: number;
    soilMixAr: string;
    fertilizerAr: string;
    petSafe: boolean;
    toxicityNoteAr: string;
  };
  commonIssues: PlantIssueGuide[];
}

export interface DiagnosisIssue {
  titleAr: string;
  severityAr: string;
  causeAr: string;
}

export interface DiagnosisReport {
  identifiedNameAr: string;
  scientificName: string;
  healthStatus: HealthStatus;
  confidenceLabelAr: string;
  summaryAr: string;
  detectedIssues: DiagnosisIssue[];
  solutionsAr: string[];
  wateringPlan: {
    intervalDays: number;
    amountLabelAr: string;
    soilCheckAr: string;
  };
  sunlightPlan: {
    level: SunLevel;
    labelAr: string;
    dailyHours: string;
    idealLux: string;
    windowAdviceAr: string;
  };
  immediateActionAr: string;
}

export interface CareLogEntry {
  id: string;
  type: 'water' | 'fertilize' | 'rotate' | 'diagnose' | 'note';
  timestamp: string;
  noteAr: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  imageDataUrl?: string;
}

export interface UserPlant {
  id: string;
  speciesId?: string;
  nickname: string;
  nameAr: string;
  scientificName: string;
  roomAr: string;
  windowDirection: WindowDirection;
  distanceFromWindowM: number;
  photoUrl?: string;
  leafMotif: LeafMotif;
  motifColor: string;
  healthStatus: HealthStatus;
  wateringIntervalDays: number;
  amountMl: number;
  lastWateredAt: string;
  lastRotatedAt?: string;
  lastFertilizedAt?: string;
  sunLevel: SunLevel;
  dailyHoursMin: number;
  dailyHoursMax: number;
  idealLuxMin: number;
  idealLuxMax: number;
  notesAr?: string;
  latestDiagnosis?: DiagnosisReport;
  careLogs: CareLogEntry[];
  agentMessages: AgentMessage[];
}

export interface SmartAlert {
  id: string;
  plantId: string;
  plantNameAr: string;
  priority: 'urgent' | 'today' | 'upcoming' | 'tip';
  category: 'water' | 'sun' | 'health' | 'rotate';
  titleAr: string;
  titleEn?: string;
  descriptionAr: string;
  descriptionEn?: string;
  actionLabelAr: string;
  actionLabelEn?: string;
}

export type AppLanguage = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';

export interface WeatherForecastDay {
  dateLabel: string;
  conditionType: string;
  conditionText: string;
  maxTempC: number;
  minTempC: number;
  humidity: number;
  uvIndex: number;
  rainChance: number;
}

export interface WeatherData {
  locationName: string;
  latitude: number;
  longitude: number;
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  uvIndex: number;
  windKmh: number;
  cloudCover: number;
  rainChance: number;
  isDaytime: boolean;
  conditionType: string;
  conditionText: string;
  iconUri?: string;
  forecast: WeatherForecastDay[];
  fetchedAt: string;
}

export interface UserProfile {
  name: string;
  email: string;
  city: string;
  latitude?: number;
  longitude?: number;
  experienceLevel: 'beginner' | 'intermediate' | 'expert';
  homeLightProfile: 'bright' | 'moderate' | 'sunny_balcony';
  hasPets: boolean;
  weatherSyncEnabled: boolean;
}
