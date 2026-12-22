import { Clock, LogOut, ShieldX } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ASSETS } from '../lib/constants';
import { Avatar } from './Avatar';
import { SafeImage } from './SafeImage';

export function PendingApprovalView() {
  const { profile, branding, approvalStatus, signOutAccount } = useAuth();
  const isRejected = approvalStatus === 'rejected';

  return (
    <div className="min-h-screen bg-[#0b0614] text-[#f4efff] flex flex-col justify-between relative overflow-hidden">
      <div className="absolute inset-0">
        <SafeImage
          src={branding.bannerUrl || ASSETS.heroCity}
          alt="مجتمع محبي رسبكت للعراقيين"
          className="w-full h-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0614]/85 via-[#0e071c]/85 to-[#0b0614]" />
      </div>

      <header className="relative z-10 max-w-5xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <span className="font-display text-lg font-extrabold text-[#f4efff]">
          {branding.appName || 'مجتمع رسبكت للعراقيين'}
        </span>
        <button
          type="button"
          onClick={() => void signOutAccount()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1d1238] hover:bg-[#2a1a4e] border border-[#452c7a] text-xs font-medium text-[#e9d5ff] transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>تسجيل الخروج</span>
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-8">
        <div className="max-w-md w-full rounded-2xl bg-[#130b24]/92 backdrop-blur-md border border-[#3a2568] p-7 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl overflow-hidden border border-[#5b38a3] bg-[#120a24]">
            <SafeImage
              src={branding.logoUrl || ASSETS.emblemCrest}
              alt="شعار المجتمع"
              className="w-full h-full object-cover"
            />
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold border ${
              isRejected
                ? 'bg-[#3b1236] border-[#7c2d6e] text-[#fda4af]'
                : 'bg-[#221440] border-[#4c3088] text-[#e9d5ff]'
            }`}
          >
            {isRejected ? <ShieldX className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
            <span>{isRejected ? 'لم تتم الموافقة' : 'بانتظار موافقة الإدارة'}</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f4efff]">
            {isRejected ? 'تم رفض دخول حسابك' : 'حسابك بانتظار الموافقة'}
          </h1>

          <p className="text-sm text-[#c7b5ea] leading-relaxed">
            {isRejected
              ? 'نعتذر، لم تتم الموافقة على دخول حسابك من قِبل الإدارة.'
              : 'تم تسجيل دخولك بنجاح. يرجى الانتظار حتى يوافق أحد أفراد الإدارة على دخولك، وستفتح الصفحة تلقائياً.'}
          </p>

          {profile && (
            <div className="flex items-center justify-center gap-3 pt-4 border-t border-[#281948]">
              <Avatar src={profile.photoURL} name={profile.displayName} size="sm" />
              <span className="text-sm font-medium text-[#f4efff] truncate">
                {profile.displayName}
              </span>
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 max-w-5xl w-full mx-auto px-6 py-4 text-center text-xs text-[#8b77b5]">
        تُفتح الصفحة تلقائياً بمجرد موافقة الإدارة
      </footer>
    </div>
  );
}
