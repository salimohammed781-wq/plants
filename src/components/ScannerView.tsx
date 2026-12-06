import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Droplets,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Sun,
  SwitchCamera,
} from 'lucide-react';
import { getUiText } from '../i18n/translations';
import type { AppLanguage, DiagnosisReport, UserPlant, WeatherData } from '../types/plant';
import { compressImageDataUrl, safeParseApiResponse } from '../utils/imageUtils';

interface ScannerViewProps {
  lang: AppLanguage;
  weather: WeatherData | null;
  onSaveDiagnosedPlant: (plant: UserPlant) => void;
}

const SYMPTOM_CHIPS_AR = [
  'اصفرار الأوراق',
  'بقع بنية أو احتراق',
  'ذبول وتهدل',
  'حشرات بيضاء أو عنكبوت',
  'تساقط الأوراق',
  'جفاف الأطراف',
];

const SYMPTOM_CHIPS_EN = [
  'Yellowing leaves',
  'Brown spots / scorch',
  'Wilting / drooping',
  'White pests / spider mites',
  'Leaf drop',
  'Crispy leaf tips',
];

export function ScannerView({ lang, weather, onSaveDiagnosedPlant }: ScannerViewProps) {
  const t = getUiText(lang);
  const chips = lang === 'en' ? SYMPTOM_CHIPS_EN : SYMPTOM_CHIPS_AR;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCamInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [capturedImageUrl, setCapturedImageUrl] = useState<string | null>(null);
  const [userNotes, setUserNotes] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<DiagnosisReport | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setCameraError(null);
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      nativeCamInputRef.current?.click();
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError(
        lang === 'en'
          ? 'Live camera preview is blocked here. Tap "Capture via Device Camera" or "Upload Photo".'
          : 'تعذر فتح معاينة الكاميرا المباشرة هنا؛ يمكنك التصوير مباشرة بكاميرا الهاتف أو رفع صورة من المعرض.'
      );
      setCameraActive(false);
    }
  };

  const handleFlipCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraActive) {
      startCamera(next);
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError(
        lang === 'en'
          ? 'Camera feed is still loading. Wait a moment and tap Capture again.'
          : 'جاري تهيئة الكاميرا، انتظر لحظة ثم اضغط التقاط مرة أخرى.'
      );
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedImageUrl(dataUrl);
    setReport(null);
    setErrorMsg(null);
    setSavedNotice(false);
    stopCamera();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const { base64 } = await compressImageDataUrl(reader.result);
        setCapturedImageUrl(base64);
        setReport(null);
        setErrorMsg(null);
        setSavedNotice(false);
        stopCamera();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleSymptom = (symptom: string) => {
    setUserNotes((prev) => {
      if (prev.includes(symptom)) return prev;
      return prev ? `${prev}, ${symptom}` : symptom;
    });
  };

  const handleAnalyze = async () => {
    if (!capturedImageUrl) return;
    setAnalyzing(true);
    setErrorMsg(null);
    setSavedNotice(false);

    try {
      const { base64, mimeType } = await compressImageDataUrl(capturedImageUrl);
      const res = await fetch('/api/plants/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          userNotes: userNotes.trim() || undefined,
          lang,
          weatherContext: weather
            ? {
                locationName: weather.locationName,
                tempC: weather.tempC,
                humidity: weather.humidity,
                uvIndex: weather.uvIndex,
                conditionText: weather.conditionText,
              }
            : undefined,
        }),
      });

      const data = await safeParseApiResponse<{ diagnosis: DiagnosisReport }>(
        res,
        lang === 'en'
          ? 'Could not complete plant analysis. Please try again with a clearer photo.'
          : 'تعذر إتمام تحليل النبتة. يرجى المحاولة مجدداً بصورة أوضح.'
      );
      setReport(data.diagnosis);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'en'
            ? 'Failed to reach diagnosis service.'
            : 'تعذر الاتصال بخدمة التشخيص.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddToGarden = () => {
    if (!report) return;
    const now = new Date().toISOString();
    const id = `scanned-${Date.now().toString(36)}`;
    const interval = Math.max(1, Math.min(30, report.wateringPlan.intervalDays || 7));

    const newPlant: UserPlant = {
      id,
      nickname: report.identifiedNameAr,
      nameAr: report.identifiedNameAr,
      scientificName: report.scientificName || 'Species',
      roomAr: lang === 'en' ? 'Living Room' : 'غرفة المعيشة',
      windowDirection: report.sunlightPlan.level === 'direct' ? 'south' : 'east',
      distanceFromWindowM: report.sunlightPlan.level === 'direct' ? 0.5 : 1.5,
      photoUrl: capturedImageUrl || undefined,
      leafMotif: 'monstera',
      motifColor: '#1B5E3F',
      healthStatus: report.healthStatus,
      wateringIntervalDays: interval,
      amountMl: 300,
      lastWateredAt: now,
      lastRotatedAt: now,
      sunLevel: report.sunlightPlan.level,
      dailyHoursMin: 4,
      dailyHoursMax: 6,
      idealLuxMin: report.sunlightPlan.level === 'direct' ? 12000 : 2000,
      idealLuxMax: report.sunlightPlan.level === 'direct' ? 32000 : 8000,
      latestDiagnosis: report,
      careLogs: [
        {
          id: `diag-${Date.now()}`,
          type: 'diagnose',
          timestamp: now,
          noteAr: report.summaryAr,
        },
      ],
      agentMessages: [
        {
          id: `agent-init-${Date.now()}`,
          role: 'assistant',
          timestamp: now,
          text:
            lang === 'en'
              ? `Saved "${report.identifiedNameAr}" diagnosis! Plan: water every ${interval} days with ${report.sunlightPlan.labelAr}. Priority action today: ${report.immediateActionAr}`
              : `تم حفظ تشخيص "${report.identifiedNameAr}" في ملفي! خطتك الحالية: الري كل ${interval} أيام، مع ${report.sunlightPlan.labelAr}. أهم خطوة اليوم: ${report.immediateActionAr}`,
        },
      ],
    };

    onSaveDiagnosedPlant(newPlant);
    setSavedNotice(true);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-white dark:bg-[#15201A] rounded-2xl border border-[#E3E7DF] dark:border-[#24342B] p-5 sm:p-6">
        <h1 className="text-xl sm:text-2xl font-bold text-[#17211B] dark:text-[#ECF2ED]">
          {t.scanner.title}
        </h1>
        <p className="text-sm text-[#5B695F] dark:text-[#9CB0A2] mt-1">{t.scanner.subtitle}</p>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-5 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="relative rounded-2xl overflow-hidden bg-[#ECEFE8] dark:bg-[#101914] border border-[#DCE2D6] dark:border-[#24342B] aspect-[4/3] flex items-center justify-center">
              {cameraActive ? (
                <>
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <div className="absolute bottom-4 inset-x-4 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#1B5E3F] text-white text-sm font-semibold shadow-lg flex items-center gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{t.scanner.captureBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleFlipCamera}
                      className="min-h-[48px] min-w-[48px] rounded-xl bg-white/90 text-[#17211B] flex items-center justify-center"
                      aria-label="Switch Camera"
                    >
                      <SwitchCamera className="w-5 h-5" />
                    </button>
                  </div>
                </>
              ) : capturedImageUrl ? (
                <>
                  <img
                    src={capturedImageUrl}
                    alt={t.scanner.title}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCapturedImageUrl(null);
                      setReport(null);
                    }}
                    className="absolute top-3 left-3 min-h-[40px] px-3 py-1.5 rounded-xl bg-black/65 text-white text-xs font-medium flex items-center gap-1.5 backdrop-blur-sm"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t.scanner.changePhoto}</span>
                  </button>
                </>
              ) : (
                <div className="text-center p-6 max-w-xs">
                  <Camera className="w-10 h-10 text-[#1B5E3F] dark:text-[#6EE7B7] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED]">
                    {t.scanner.promptTitle}
                  </p>
                  <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-1">
                    {t.scanner.promptHint}
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="rounded-xl bg-[#FEF3C7] dark:bg-[#3A2B12] border border-[#F59E0B]/30 px-4 py-3 text-xs text-[#92400E] dark:text-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{cameraError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => nativeCamInputRef.current?.click()}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1B5E3F] text-white text-xs font-semibold whitespace-nowrap shrink-0 self-end sm:self-center"
                >
                  {lang === 'en' ? 'Device Camera' : 'كاميرا الجهاز'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => startCamera()}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#D4DDD0] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#101914] hover:bg-[#F0F4EC] dark:hover:bg-[#1B2A22] text-[#17211B] dark:text-[#ECF2ED] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Camera className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                <span>{cameraActive ? t.scanner.reopenCamera : t.scanner.openCamera}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#D4DDD0] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#101914] hover:bg-[#F0F4EC] dark:hover:bg-[#1B2A22] text-[#17211B] dark:text-[#ECF2ED] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <ImagePlus className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                <span>{t.scanner.uploadGallery}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                ref={nativeCamInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className="space-y-2.5 pt-2">
              <label
                htmlFor="symptom-notes"
                className="block text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED]"
              >
                {t.scanner.symptomsLabel}
              </label>
              <div className="flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleSymptom(chip)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F2F5EF] dark:bg-[#1C2A22] hover:bg-[#E4EBE0] text-xs font-medium text-[#2F3D34] dark:text-[#D1DFD4] transition-colors"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
              <textarea
                id="symptom-notes"
                rows={2}
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                placeholder={t.scanner.symptomsPlaceholder}
                className="w-full p-3 rounded-xl border border-[#D8DFD3] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#0F1713] text-sm text-[#17211B] dark:text-[#ECF2ED] focus:outline-none focus:border-[#1B5E3F]"
              />
            </div>

            <button
              type="button"
              disabled={!capturedImageUrl || analyzing}
              onClick={handleAnalyze}
              className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.scanner.analyzing}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{t.scanner.analyzeBtn}</span>
                </>
              )}
            </button>

            {errorMsg && (
              <div className="rounded-xl bg-[#FEE2E2] dark:bg-[#3B1818] border border-[#EF4444]/30 px-4 py-3 text-sm text-[#991B1B] dark:text-[#FCA5A5] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            {!report ? (
              <div className="rounded-2xl border border-dashed border-[#D3DBD0] dark:border-[#2A3C32] bg-[#FAFBF8] dark:bg-[#101914] p-8 text-center">
                <Sparkles className="w-8 h-8 text-[#1B5E3F] dark:text-[#6EE7B7] mx-auto mb-3" />
                <h2 className="text-base font-bold text-[#17211B] dark:text-[#ECF2ED]">
                  {t.scanner.emptyReportTitle}
                </h2>
                <p className="text-sm text-[#5B695F] dark:text-[#9CB0A2] mt-1.5 leading-relaxed">
                  {t.scanner.emptyReportHint}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#DCE3D7] dark:border-[#24342B] bg-[#FAFBF8] dark:bg-[#101914] p-5 space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-[#E7ECE3] dark:border-[#24342B] pb-4">
                  <div>
                    <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2]">
                      {report.confidenceLabelAr}
                    </p>
                    <h2 className="text-xl font-bold text-[#17211B] dark:text-[#ECF2ED] mt-0.5">
                      {report.identifiedNameAr}
                    </h2>
                    <p className="text-xs font-mono text-[#5B695F] dark:text-[#9CB0A2] mt-0.5">
                      {report.scientificName}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-semibold shrink-0">
                    {report.healthStatus === 'healthy' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7]" />
                        <span className="text-[#1B5E3F] dark:text-[#6EE7B7]">{t.schedule.healthy}</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D]" />
                        <span className="text-[#B45309] dark:text-[#FCD34D]">
                          {report.healthStatus === 'critical'
                            ? t.schedule.critical
                            : t.schedule.attention}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[#2A372E] dark:text-[#D5E3D9] leading-relaxed">
                  {report.summaryAr}
                </p>

                <div className="rounded-xl bg-[#EEF5F0] dark:bg-[#1A2D23] border border-[#CFE2D5] dark:border-[#2B4637] p-3.5">
                  <div className="text-xs font-bold text-[#1B5E3F] dark:text-[#6EE7B7]">
                    {t.scanner.immediateAction}
                  </div>
                  <p className="text-sm text-[#17211B] dark:text-[#ECF2ED] mt-1">
                    {report.immediateActionAr}
                  </p>
                </div>

                {report.detectedIssues.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]">
                      {t.scanner.detectedIssues}
                    </h3>
                    <div className="space-y-2">
                      {report.detectedIssues.map((issue, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-white dark:bg-[#15201A] border border-[#E4E9E0] dark:border-[#24342B] p-3"
                        >
                          <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[#17211B] dark:text-[#ECF2ED]">
                            <span>{issue.titleAr}</span>
                            <span className="text-xs text-[#B45309] dark:text-[#FCD34D] font-medium">
                              {issue.severityAr}
                            </span>
                          </div>
                          <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-1">
                            {issue.causeAr}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {report.solutionsAr.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]">
                      {t.scanner.solutions}
                    </h3>
                    <ol className="space-y-1.5 text-sm text-[#2A372E] dark:text-[#D5E3D9] list-decimal list-inside">
                      {report.solutionsAr.map((sol, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {sol}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E7ECE3] dark:border-[#24342B]">
                  <div className="rounded-xl bg-white dark:bg-[#15201A] border border-[#E4E9E0] dark:border-[#24342B] p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B5E3F] dark:text-[#6EE7B7]">
                      <Droplets className="w-4 h-4" />
                      <span>{t.scanner.wateringPlan}</span>
                    </div>
                    <div className="text-sm font-bold text-[#17211B] dark:text-[#ECF2ED] tabular-nums">
                      {t.encyclopedia.everyDays(report.wateringPlan.intervalDays)} ·{' '}
                      {report.wateringPlan.amountLabelAr}
                    </div>
                    <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2]">
                      {report.wateringPlan.soilCheckAr}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-[#15201A] border border-[#E4E9E0] dark:border-[#24342B] p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#B45309] dark:text-[#FCD34D]">
                      <Sun className="w-4 h-4" />
                      <span>{t.scanner.sunlightPlan}</span>
                    </div>
                    <div className="text-sm font-bold text-[#17211B] dark:text-[#ECF2ED]">
                      {report.sunlightPlan.labelAr} · {report.sunlightPlan.dailyHours}
                    </div>
                    <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2]">
                      {report.sunlightPlan.idealLux} — {report.sunlightPlan.windowAdviceAr}
                    </p>
                  </div>
                </div>

                {savedNotice ? (
                  <div className="rounded-xl bg-[#EEF5F0] dark:bg-[#1A2E23] border border-[#1B5E3F]/25 px-4 py-3 text-sm font-semibold text-[#1B5E3F] dark:text-[#6EE7B7] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.scanner.savedToGarden}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleAddToGarden}
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#17211B] dark:bg-[#1B5E3F] hover:bg-[#233229] dark:hover:bg-[#154A31] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.scanner.saveToGarden}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
