import { useState } from 'react';
import { Check, CheckCircle2, Copy, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { AppLanguage } from '../types/plant';

interface PWAInstallButtonProps {
  lang: AppLanguage;
  variant?: 'header' | 'card';
}

export function PWAInstallButton({ lang, variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EEF5F0] dark:bg-[#1D3327] border border-[#CFE2D5] dark:border-[#2B4637] text-[#1B5E3F] dark:text-[#6EE7B7] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'en'
              ? 'Nabtati is installed on this device'
              : 'تطبيق نبتتي مثبت بالفعل على جهازك'}
          </span>
        </div>
      );
    }
    return null;
  }

  const handleTrigger = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  if (variant === 'header') {
    if (!isInstallable && !isIOS) {
      return null;
    }

    return (
      <>
        <button
          type="button"
          onClick={handleTrigger}
          className="min-h-[40px] px-3 py-2 rounded-xl border border-[#D4DDD0] dark:border-[#2C3F34] bg-[#FAFBF9] dark:bg-[#18241D] hover:bg-[#EEF5F0] dark:hover:bg-[#1E3327] text-[#1B5E3F] dark:text-[#6EE7B7] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{lang === 'en' ? 'Install' : 'تثبيت'}</span>
        </button>

        {showGuide && <InstallGuideModal lang={lang} isIOS={isIOS} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleTrigger}
        className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#1B5E3F] hover:bg-[#154A31] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>
          {isInstallable
            ? lang === 'en'
              ? 'Install Nabtati App on Device'
              : 'تثبيت تطبيق نبتتي على الجهاز'
            : isIOS
              ? lang === 'en'
                ? 'Install on iPhone / iPad'
                : 'تثبيت التطبيق على الآيفون / الآيباد'
              : lang === 'en'
                ? 'Install App on This Device'
                : 'تثبيت التطبيق على هذا الجهاز'}
        </span>
      </button>

      {showGuide && <InstallGuideModal lang={lang} isIOS={isIOS} onClose={() => setShowGuide(false)} />}
    </>
  );
}

function InstallGuideModal({
  lang,
  isIOS,
  onClose,
}: {
  lang: AppLanguage;
  isIOS: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  const handleCopyUrl = async () => {
    if (!appUrl) return;
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15201A] border border-[#E3E7DF] dark:border-[#24342B] p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#17211B] dark:text-[#ECF2ED]">
              {isIOS
                ? lang === 'en'
                  ? 'Install Nabtati on iPhone / iPad'
                  : 'تثبيت نبتتي على الآيفون والآيباد'
                : lang === 'en'
                  ? 'Install Nabtati on This Device'
                  : 'تثبيت تطبيق نبتتي على جهازك'}
            </h3>
            <p className="text-xs text-[#5B695F] dark:text-[#9CB0A2] mt-1">
              {isInIframe
                ? lang === 'en'
                  ? 'Browser security blocks app installation inside embedded preview frames. Open the direct link in your browser to install:'
                  : 'يمنع المتصفح تثبيت التطبيقات من داخل نافذة المعاينة؛ افتح الرابط مباشرة في متصفح جهازك ليظهر زر التثبيت فوراً:'
                : lang === 'en'
                  ? 'Run Nabtati as a standalone app with offline access.'
                  : 'افتح نبتتي كتطبيق مستقل على شاشتك الرئيسية مع إمكانية التصفح دون إنترنت.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'en' ? 'Close' : 'إغلاق'}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5B695F] dark:text-[#9CB0A2] hover:bg-[#F2F5EF] dark:hover:bg-[#1E2E25]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {appUrl && (
          <div className="flex items-center gap-2 rounded-xl bg-[#FAFBF8] dark:bg-[#101914] border border-[#E3E7DF] dark:border-[#24342B] p-2.5">
            <span className="text-[11px] font-mono text-[#4A584E] dark:text-[#9CB0A2] truncate flex-1" dir="ltr">
              {appUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="min-h-[36px] px-3 rounded-lg bg-[#1B5E3F] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>
                {copied
                  ? lang === 'en'
                    ? 'Copied'
                    : 'تم النسخ'
                  : lang === 'en'
                    ? 'Copy Link'
                    : 'نسخ الرابط'}
              </span>
            </button>
          </div>
        )}

        {isIOS ? (
          <ol className="space-y-2.5 text-xs text-[#17211B] dark:text-[#ECF2ED] bg-[#FAFBF8] dark:bg-[#101914] border border-[#E6EBE2] dark:border-[#24342B] rounded-xl p-4 leading-relaxed">
            <li className="flex items-center gap-2">
              <Share className="w-4 h-4 text-[#1B5E3F] dark:text-[#6EE7B7] shrink-0" />
              <span>
                {lang === 'en'
                  ? '1. Open the link above in Safari, then tap the Share icon.'
                  : '١. افتح الرابط أعلاه في متصفح Safari ثم اضغط زر المشاركة (Share).'}
              </span>
            </li>
            <li>
              {lang === 'en'
                ? '2. Scroll down and choose "Add to Home Screen".'
                : '٢. مرّر للأسفل واختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).'}
            </li>
            <li>
              {lang === 'en'
                ? '3. Tap "Add" — Nabtati will appear as an app icon on your phone.'
                : '٣. اضغط "إضافة" ليظهر نبتتي كأيقونة تطبيق مستقلة على هاتفك.'}
            </li>
          </ol>
        ) : (
          <ol className="space-y-2.5 text-xs text-[#17211B] dark:text-[#ECF2ED] bg-[#FAFBF8] dark:bg-[#101914] border border-[#E6EBE2] dark:border-[#24342B] rounded-xl p-4 leading-relaxed">
            <li>
              {lang === 'en'
                ? '1. Copy the link above and open it directly in Chrome or Edge on this device.'
                : '١. انسخ الرابط أعلاه وافتحه مباشرة في متصفح Chrome أو Edge على هذا الجهاز.'}
            </li>
            <li>
              {lang === 'en'
                ? '2. Tap the Install button in the header or browser menu -> "Install app" / "Add to Home screen".'
                : '٢. سيظهر لك زر "تثبيت" في أعلى التطبيق أو من قائمة المتصفح (⋮) اختر "تثبيت التطبيق".'}
            </li>
            <li>
              {lang === 'en'
                ? '3. Nabtati will be saved on your device and work offline.'
                : '٣. سيتم حفظ التطبيق كأيقونة مستقلة على جهازك ويعمل حتى دون إنترنت.'}
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[#F2F5EF] dark:bg-[#1D2D24] text-[#17211B] dark:text-[#ECF2ED] text-xs font-semibold"
        >
          {lang === 'en' ? 'Got it' : 'حسناً'}
        </button>
      </div>
    </div>
  );
}
