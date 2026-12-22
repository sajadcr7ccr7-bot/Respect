import { useState } from 'react';
import { Check, Clock, ShieldX, X } from 'lucide-react';
import { setMemberApprovalStatus } from '../lib/communityApi';
import type { ApprovalStatus } from '../lib/constants';
import type { MemberProfile } from '../lib/types';
import { formatDateAr } from '../lib/validation';
import { Avatar } from './Avatar';

interface JoinRequestsTabProps {
  members: MemberProfile[];
  onUpdated: (uid: string, nextStatus: ApprovalStatus) => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export function JoinRequestsTab({
  members,
  onUpdated,
  onSuccess,
  onError,
}: JoinRequestsTabProps) {
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const pending = members.filter((m) => m.approvalStatus === 'pending');
  const rejected = members.filter((m) => m.approvalStatus === 'rejected');

  async function handleAction(target: MemberProfile, nextStatus: ApprovalStatus) {
    setBusyUid(target.uid);
    try {
      await setMemberApprovalStatus({
        targetUid: target.uid,
        approvalStatus: nextStatus,
      });
      onUpdated(target.uid, nextStatus);
      onSuccess(
        nextStatus === 'approved'
          ? `تمت الموافقة على انضمام ${target.characterName || target.displayName}.`
          : `تم رفض طلب انضمام ${target.characterName || target.displayName}.`,
      );
    } catch {
      onError('تعذر تحديث حالة الطلب، يرجى المحاولة مجدداً.');
    } finally {
      setBusyUid(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Pending Requests */}
      <section className="rounded-2xl bg-[#130b24] border border-[#35225f] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#281948] flex items-center gap-2.5">
          <Clock className="w-5 h-5 text-[#d8b4fe]" />
          <div>
            <h2 className="font-display text-base font-bold text-[#f4efff]">
              طلبات بانتظار الموافقة ({pending.length})
            </h2>
            <p className="text-xs text-[#9f8ccb]">
              لا يمكن لأي عضو جديد دخول التطبيق إلا بعد موافقة الرئيس أو نائب الرئيس أو المشرف
            </p>
          </div>
        </div>

        {pending.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="font-display text-base font-bold text-[#f4efff]">
              لا توجد طلبات معلّقة حالياً
            </p>
            <p className="text-sm text-[#9f8ccb]">
              عند تسجيل دخول عضو جديد سيظهر طلبه هنا مباشرةً لتتمكن من قبوله أو رفضه.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#231542]">
            {pending.map((person) => {
              const busy = busyUid === person.uid;
              return (
                <div
                  key={person.uid}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#190f30] transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Avatar src={person.photoURL} name={person.displayName} size="lg" />
                    <div className="space-y-1 min-w-0">
                      <h3 className="font-display text-base font-bold text-[#f4efff] truncate">
                        {person.characterName || person.displayName}
                      </h3>
                      <p className="text-xs text-[#c084fc]">
                        الاسم بالحساب: {person.displayName}
                      </p>
                      <p className="text-xs text-[#b8a7dc] flex flex-wrap items-center gap-x-2">
                        {person.citizenId && (
                          <span className="font-mono tabular-nums">{person.citizenId}</span>
                        )}
                        {person.discordTag && (
                          <span className="font-mono">@{person.discordTag}</span>
                        )}
                        <span>{formatDateAr(person.createdAt?.toDate())}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleAction(person, 'approved')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] disabled:opacity-50 text-white text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      <Check className="w-4 h-4" />
                      <span>موافقة ودخول</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleAction(person, 'rejected')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3b1236] hover:bg-[#52184b] border border-[#7c2d6e] disabled:opacity-50 text-[#fda4af] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      <X className="w-4 h-4" />
                      <span>رفض</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Rejected Requests */}
      {rejected.length > 0 && (
        <section className="rounded-2xl bg-[#130b24] border border-[#2d1d52] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#281948] flex items-center gap-2.5">
            <ShieldX className="w-5 h-5 text-[#fda4af]" />
            <h2 className="font-display text-base font-bold text-[#f4efff]">
              الطلبات المرفوضة ({rejected.length})
            </h2>
          </div>

          <div className="divide-y divide-[#231542]">
            {rejected.map((person) => {
              const busy = busyUid === person.uid;
              return (
                <div
                  key={person.uid}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={person.photoURL} name={person.displayName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#f4efff] truncate">
                        {person.characterName || person.displayName}
                      </p>
                      <p className="text-xs text-[#9f8ccb]">عضو</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction(person, 'approved')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#221440] hover:bg-[#311d5c] border border-[#4c3088] disabled:opacity-50 text-[#e9d5ff] text-xs font-medium whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>قبول الآن</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
