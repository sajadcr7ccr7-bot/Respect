import { Ban, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function BannedView() {
  const { moderation, signOutAccount } = useAuth();

  return (
    <div className="min-h-screen bg-[#0b0614] text-[#f4efff] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-[#160b26] border border-[#7c2d6e] p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#361233] border border-[#9d174d] flex items-center justify-center text-[#fda4af]">
          <Ban className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-extrabold text-[#f4efff]">
            تم حظر حسابك
          </h1>
          <p className="text-sm text-[#e9d5ff] leading-relaxed">
            تم إيقاف دخولك إلى مجتمع رسبكت للعراقيين من قِبل فريق الإدارة والرقابة.
          </p>
        </div>

        {moderation?.banReason && (
          <div className="rounded-xl bg-[#220e28] border border-[#5f2254] p-4 text-right space-y-1">
            <p className="text-xs text-[#f9a8d4]">سبب الحظر</p>
            <p className="text-sm text-[#f4efff] leading-relaxed">{moderation.banReason}</p>
            {moderation.updatedByName && (
              <p className="text-xs text-[#c7b5ea] pt-1">بواسطة: {moderation.updatedByName}</p>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => void signOutAccount()}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>تسجيل الخروج</span>
        </button>
      </div>
    </div>
  );
}
