import { ShieldCheck, Users, CalendarDays, MessageSquare } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ASSETS } from '../lib/constants';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';

export function LoginView() {
  const { branding, signInWithGoogle, signingIn, authError } = useAuth();

  return (
    <div className="min-h-screen bg-[#0b0614] text-[#f4efff] flex flex-col justify-between relative overflow-hidden">
      {/* Full-bleed Los Santos twilight purple backdrop */}
      <div className="absolute inset-0">
        <SafeImage
          src={branding.bannerUrl || ASSETS.heroCity}
          alt="أفق المدينة في مجتمع سيرفر رسبكت فايف إم"
          className="w-full h-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0614]/80 via-[#0e071c]/75 to-[#0b0614]" />
        <div className="absolute inset-0 bg-gradient-to-l from-[#120826]/85 via-transparent to-[#120826]/85" />
      </div>

      {/* Subtle top wordmark + download button */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <span className="font-display text-lg font-bold tracking-tight text-[#f4efff] whitespace-nowrap shrink-0">
          {branding.appName || 'مجتمع رسبكت للعراقيين'}
        </span>
        <PWAInstallButton />
      </header>

      {/* Main centered authentication focal area */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-10">
        <div className="max-w-xl w-full bg-[#130b24]/90 backdrop-blur-md border border-[#322059] rounded-2xl p-8 sm:p-10 text-center">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl overflow-hidden border border-[#4c3088] bg-[#120a24]">
            <SafeImage
              src={branding.logoUrl || ASSETS.emblemCrest}
              alt="شعار مجتمع رسبكت للعراقيين"
              className="w-full h-full object-cover"
            />
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#f4efff] leading-tight mb-3">
            {branding.appName || 'مجتمع رسبكت للعراقيين'}
          </h1>

          <p className="text-sm sm:text-base text-[#c7b5ea] leading-relaxed max-w-md mx-auto mb-8">
            مجتمع خاص ومستقل لمحبي ولاعبي سيرفر رسبكت في فايف إم (غير تابع للسيرفر الأصلي). سجّل دخولك بحسابك للدخول إلى الشات، الفعاليات، الأعضاء، والإدارة.
          </p>

          {authError && (
            <div
              role="alert"
              className="mb-6 text-sm text-[#fecdd3] bg-[#3b1236]/80 border border-[#7c2d6e] rounded-xl px-4 py-3 text-right"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={signingIn}
            className="w-full sm:w-auto min-w-[260px] inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-xl bg-[#9333ea] hover:bg-[#a855f7] active:bg-[#7e22ce] disabled:opacity-60 disabled:cursor-not-allowed text-white font-display font-bold text-base transition-colors"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.8 12.23c0-.72-.06-1.41-.18-2.08H12v3.94h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.5Z"
              />
              <path
                fill="currentColor"
                d="M12 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.91.61-2.08.97-3.46.97-2.66 0-4.91-1.8-5.72-4.21H2.87v2.64A10 10 0 0 0 12 22Z"
              />
              <path
                fill="currentColor"
                d="M6.28 13.73A6 6 0 0 1 5.97 12c0-.6.11-1.18.31-1.73V7.63H2.87A10 10 0 0 0 2 12c0 1.61.39 3.14 1.07 4.37l3.21-2.64Z"
              />
              <path
                fill="currentColor"
                d="M12 6.06c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.06 2.99 14.75 2 12 2a10 10 0 0 0-9.13 5.63l3.41 2.64C7.09 7.86 9.34 6.06 12 6.06Z"
              />
            </svg>
            <span>{signingIn ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول بحساب Google'}</span>
          </button>

          {/* Compact overview of sections unlocked after sign-in */}
          <div className="mt-8 pt-6 border-t border-[#2a1a4c] grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="space-y-1">
              <MessageSquare className="w-4 h-4 text-[#c084fc] mx-auto" />
              <div className="text-xs text-[#b8a7dc]">دردشة فورية</div>
            </div>
            <div className="space-y-1">
              <CalendarDays className="w-4 h-4 text-[#c084fc] mx-auto" />
              <div className="text-xs text-[#b8a7dc]">فعاليات السيرفر</div>
            </div>
            <div className="space-y-1">
              <Users className="w-4 h-4 text-[#c084fc] mx-auto" />
              <div className="text-xs text-[#b8a7dc]">دليل الأعضاء</div>
            </div>
            <div className="space-y-1">
              <ShieldCheck className="w-4 h-4 text-[#c084fc] mx-auto" />
              <div className="text-xs text-[#b8a7dc]">المؤسسون والإدارة</div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 text-center text-xs text-[#9b88c7]">
        دخول محصور بأعضاء سيرفر رسبكت للعراقيين · يرجى تسجيل الدخول للمتابعة
      </footer>
    </div>
  );
}
