import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  async function handleClick() {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="تنزيل وتثبيت التطبيق"
        title="تنزيل وتثبيت التطبيق"
        className={
          compact
            ? 'w-9 h-9 rounded-lg inline-flex items-center justify-center bg-[#231442] hover:bg-[#321e5d] border border-[#4c3088] text-[#e9d5ff] transition-colors shrink-0'
            : 'inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#231442] hover:bg-[#321e5d] border border-[#4c3088] text-[#f4efff] text-xs font-bold transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4 text-[#d8b4fe] shrink-0" />
        {!compact && <span>تنزيل التطبيق</span>}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#07030e]/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="max-w-sm w-full bg-[#130b24] border border-[#3d266e] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id="pwa-guide-title" className="font-display text-lg font-bold text-[#f4efff]">
                تثبيت تطبيق رسبكت
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#b8a7dc] hover:bg-[#231542]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-3 text-sm text-[#cfc0ed] leading-relaxed">
                <p>لتثبيت التطبيق على آيفون أو آيباد عبر متصفح Safari:</p>
                <ol className="space-y-2 pr-4 list-decimal">
                  <li className="flex items-center gap-1.5 flex-wrap">
                    <span>اضغط على زر المشاركة</span>
                    <Share className="w-4 h-4 text-[#d8b4fe]" />
                    <span>في شريط المتصفح.</span>
                  </li>
                  <li>اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
                  <li>اضغط <strong>إضافة</strong> وسيظهر التطبيق مع الأيقونة الرسمية.</li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-[#cfc0ed] leading-relaxed">
                <p>يمكنك تثبيت تطبيق مجتمع رسبكت مباشرةً على جهازك:</p>
                <ol className="space-y-2 pr-4 list-decimal">
                  <li>افتح رابط التطبيق في نافذة متصفح مستقلة (Chrome أو Edge).</li>
                  <li>من قائمة المتصفح اضغط على <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold transition-colors"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
}
