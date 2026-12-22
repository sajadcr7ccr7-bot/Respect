import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Clock,
  Crown,
  Eye,
  EyeOff,
  FilePlus2,
  RotateCcw,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  applyModerationAction,
  deleteAppPage,
  fetchAllModerations,
  fetchMembers,
  fetchModerationLogs,
  restoreDefaultPages,
  saveAppPage,
  setMemberRole,
} from '../lib/communityApi';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  MODERATION_ACTION_LABELS,
  normalizeRole,
  ROLE_LABELS,
  TIMEOUT_PRESETS,
  type ModerationAction,
} from '../lib/constants';
import type {
  MemberModeration,
  MemberProfile,
  ModerationLog,
} from '../lib/types';
import { formatDateAr, formatTimeAr, LIMITS } from '../lib/validation';
import { Avatar } from './Avatar';
import { BrandingTab } from './BrandingTab';
import { JoinRequestsTab } from './JoinRequestsTab';

type AdminTab = 'leadership' | 'requests' | 'moderation' | 'pages' | 'branding' | 'roles';

interface ActionModalState {
  target: MemberProfile;
  action: ModerationAction;
}

export function StaffPage() {
  const { user, profile, appPages, isStaff, isPresident } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('leadership');
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [moderations, setModerations] = useState<Record<string, MemberModeration>>({});
  const [logs, setLogs] = useState<ModerationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Moderation modal state
  const [actionModal, setActionModal] = useState<ActionModalState | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [timeoutMinutes, setTimeoutMinutes] = useState<number>(60);
  const [actionBusy, setActionBusy] = useState(false);

  // Role update state
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  // Page management state
  const [showAddPage, setShowAddPage] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageContent, setNewPageContent] = useState('');
  const [newPageOrder, setNewPageOrder] = useState<number>(6);
  const [pageBusy, setPageBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const m = await fetchMembers(100);
      setMembers(m);
      if (isStaff) {
        const [mods, modLogs] = await Promise.all([
          fetchAllModerations(100),
          fetchModerationLogs(40),
        ]);
        setModerations(mods);
        setLogs(modLogs);
      }
    } finally {
      setLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const myRole = normalizeRole(profile?.role);
  const isVicePresident = myRole === 'vice_president';
  const canManageRoles = isPresident || isVicePresident;

  function showNotice(msg: string) {
    setErrorMsg(null);
    setFeedback(msg);
  }

  function showError(msg: string) {
    setFeedback(null);
    setErrorMsg(msg);
  }

  function openModerationModal(target: MemberProfile, action: ModerationAction) {
    setActionModal({ target, action });
    setActionReason('');
    setTimeoutMinutes(60);
    setErrorMsg(null);
  }

  async function handleConfirmModeration(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !actionModal) return;
    setActionBusy(true);
    try {
      const updated = await applyModerationAction({
        actor: profile,
        target: actionModal.target,
        action: actionModal.action,
        reason: actionReason.trim() || 'مخالفة قوانين مجتمع رسبكت',
        durationMinutes: actionModal.action === 'timeout' ? timeoutMinutes : 0,
      });
      setModerations((prev) => ({ ...prev, [updated.uid]: updated }));
      setActionModal(null);
      showNotice(`تم تنفيذ إجراء (${MODERATION_ACTION_LABELS[actionModal.action]}) بنجاح.`);
      const modLogs = await fetchModerationLogs(40);
      setLogs(modLogs);
    } catch {
      showError('تعذر تنفيذ الإجراء الإداري. تأكد من صلاحياتك ثم أعد المحاولة.');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleRoleChange(
    targetUid: string,
    newRole: 'member' | 'moderator' | 'vice_president' | 'president',
  ) {
    if (!profile || !canManageRoles || targetUid === profile.uid) return;
    setUpdatingUid(targetUid);
    try {
      await setMemberRole({
        actorUid: profile.uid,
        targetUid,
        newRole,
      });
      setMembers((prev) =>
        prev.map((m) => (m.uid === targetUid ? { ...m, role: newRole } : m)),
      );
      showNotice('تم تحديث الرتبة بنجاح.');
    } catch {
      showError('تعذر تحديث الرتبة. تأكد من صلاحية حسابك.');
    } finally {
      setUpdatingUid(null);
    }
  }

  async function handleCreatePage(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !newPageTitle.trim()) return;
    setPageBusy(true);
    try {
      const slug = `page_${Date.now()}`;
      await saveAppPage({
        id: slug,
        title: newPageTitle.trim(),
        kind: 'custom',
        content: newPageContent.trim(),
        order: Number(newPageOrder) || appPages.length + 1,
        visible: true,
        actorUid: profile.uid,
      });
      setNewPageTitle('');
      setNewPageContent('');
      setNewPageOrder(appPages.length + 2);
      setShowAddPage(false);
      showNotice('تمت إضافة الصفحة الجديدة بنجاح.');
    } catch {
      showError('تعذر إنشاء الصفحة الجديدة.');
    } finally {
      setPageBusy(false);
    }
  }

  async function handleTogglePageVisible(pageId: string) {
    if (!profile) return;
    const target = appPages.find((p) => p.id === pageId);
    if (!target) return;
    setPageBusy(true);
    try {
      await saveAppPage({
        ...target,
        visible: !target.visible,
        actorUid: profile.uid,
      });
      showNotice(target.visible ? 'تم إخفاء الصفحة عن الأعضاء.' : 'تم إظهار الصفحة للأعضاء.');
    } catch {
      showError('تعذر تحديث حالة الصفحة.');
    } finally {
      setPageBusy(false);
    }
  }

  async function handleDeletePage(pageId: string) {
    setPageBusy(true);
    try {
      await deleteAppPage(pageId);
      showNotice('تم حذف الصفحة.');
    } catch {
      showError('تعذر حذف الصفحة.');
    } finally {
      setPageBusy(false);
    }
  }

  async function handleRestorePages() {
    if (!profile) return;
    setPageBusy(true);
    try {
      await restoreDefaultPages(profile.uid);
      showNotice('تمت استعادة الصفحات الأساسية بنجاح.');
    } catch {
      showError('تعذر استعادة الصفحات الأساسية.');
    } finally {
      setPageBusy(false);
    }
  }

  const presidents = members.filter((m) => normalizeRole(m.role) === 'president');
  const vicePresidents = members.filter((m) => normalizeRole(m.role) === 'vice_president');
  const moderators = members.filter((m) => normalizeRole(m.role) === 'moderator');
  const pendingCount = members.filter((m) => m.approvalStatus === 'pending').length;

  const canModerateTarget = (target: MemberProfile) => {
    if (!isStaff || !profile) return false;
    if (target.uid === profile.uid) return false;
    const targetRole = normalizeRole(target.role);
    if (targetRole === 'president' && !isPresident) return false;
    if (user?.email?.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && targetRole === 'president') {
      return false;
    }
    return true;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f4efff]">
            الإدارة والرقابة
          </h1>
          <p className="text-sm text-[#b8a7dc] mt-1">
            الرئيس، نائب الرئيس، والمشرفون المسؤولون عن إدارة الصفحات والرقابة داخل مجتمع رسبكت
          </p>
        </div>
        {(feedback || errorMsg) && (
          <div
            className={`text-xs font-medium px-3.5 py-2 rounded-lg border ${
              errorMsg
                ? 'bg-[#3b1236] border-[#7c2d6e] text-[#fecdd3]'
                : 'bg-[#221440] border-[#4f328a] text-[#e9d5ff]'
            }`}
          >
            {errorMsg || feedback}
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('leadership')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'leadership'
              ? 'bg-[#9333ea] text-white'
              : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] border border-[#2d1d52]'
          }`}
        >
          القيادة والمشرفون
        </button>

        {isStaff && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('requests')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'requests'
                  ? 'bg-[#9333ea] text-white'
                  : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] border border-[#2d1d52]'
              }`}
            >
              طلبات الانضمام{pendingCount > 0 ? ` (${pendingCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('moderation')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'moderation'
                  ? 'bg-[#9333ea] text-white'
                  : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] border border-[#2d1d52]'
              }`}
            >
              الرقابة (باند · تايم · إنذار)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pages')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'pages'
                  ? 'bg-[#9333ea] text-white'
                  : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] border border-[#2d1d52]'
              }`}
            >
              إدارة الصفحات
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('branding')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'branding'
                  ? 'bg-[#9333ea] text-white'
                  : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] border border-[#2d1d52]'
              }`}
            >
              الشعار والبانر
            </button>
          </>
        )}

        {canManageRoles && (
          <button
            type="button"
            onClick={() => setActiveTab('roles')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'roles'
                ? 'bg-[#9333ea] text-white'
                : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] border border-[#2d1d52]'
            }`}
          >
            إدارة الرتب
          </button>
        )}
      </div>

      {/* Tab 1: Leadership Showcase */}
      {activeTab === 'leadership' && (
        <div className="space-y-8">
          {/* Presidents */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Crown className="w-5 h-5 text-[#e9d5ff]" />
              <h2 className="font-display text-xl font-bold text-[#f4efff]">
                الرئيس ({presidents.length})
              </h2>
            </div>
            {loading ? (
              <div className="h-32 rounded-2xl bg-[#130b24] border border-[#261846] animate-pulse" />
            ) : presidents.length === 0 ? (
              <div className="rounded-2xl bg-[#130b24] border border-[#2a1a4c] p-6 text-sm text-[#9f8ccb]">
                لا يوجد حسابات رئيس مسجلة بعد.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {presidents.map((person) => (
                  <article
                    key={person.uid}
                    className="rounded-2xl bg-gradient-to-br from-[#251247] to-[#130b24] border border-[#5d3aa3] p-6 flex items-start gap-4"
                  >
                    <Avatar src={person.photoURL} name={person.displayName} size="xl" />
                    <div className="min-w-0 space-y-1.5">
                      <p className="text-xs font-medium text-[#e9d5ff]">
                        رئيس المجتمع
                      </p>
                      <h3 className="font-display text-xl font-bold text-[#f4efff] truncate">
                        {person.characterName || person.displayName}
                      </h3>
                      <p className="text-sm text-[#cfc0ed] leading-relaxed">
                        {person.bio || 'الإشراف الكامل على مجتمع رسبكت للعراقيين، اعتماد القرارات العليا وتطوير السيرفر.'}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Vice Presidents */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-[#d8b4fe]" />
              <h2 className="font-display text-xl font-bold text-[#f4efff]">
                نواب الرئيس ({vicePresidents.length})
              </h2>
            </div>
            {vicePresidents.length === 0 ? (
              <div className="rounded-2xl bg-[#130b24] border border-[#2a1a4c] p-6 text-sm text-[#9f8ccb]">
                لم يتم تعيين نائب رئيس بعد.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vicePresidents.map((person) => (
                  <article
                    key={person.uid}
                    className="rounded-2xl bg-[#180f2e] border border-[#452c7a] p-5 flex items-start gap-4"
                  >
                    <Avatar src={person.photoURL} name={person.displayName} size="lg" />
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-medium text-[#d8b4fe]">
                        نائب رئيس
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#f4efff] truncate">
                        {person.characterName || person.displayName}
                      </h3>
                      <p className="text-xs text-[#cfc0ed] leading-relaxed">
                        {person.bio || 'إدارة الصفحات والفعاليات ومساعدة الرئيس في قيادة المجتمع.'}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Moderators */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#c084fc]" />
              <h2 className="font-display text-xl font-bold text-[#f4efff]">
                المشرفون ({moderators.length})
              </h2>
            </div>
            {moderators.length === 0 ? (
              <div className="rounded-2xl bg-[#130b24] border border-[#2a1a4c] p-6 text-sm text-[#9f8ccb]">
                لم يتم تعيين مشرفين بعد.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {moderators.map((person) => (
                  <article
                    key={person.uid}
                    className="rounded-2xl bg-[#130b24] border border-[#35225f] p-5 flex items-start gap-3.5"
                  >
                    <Avatar src={person.photoURL} name={person.displayName} size="lg" />
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-medium text-[#c084fc]">
                        مشرف
                      </p>
                      <h3 className="font-display text-base font-bold text-[#f4efff] truncate">
                        {person.characterName || person.displayName}
                      </h3>
                      <p className="text-xs text-[#cfc0ed] leading-relaxed">
                        {person.bio || 'الرقابة الكاملة، إصدار الإنذارات والتايم أوت والحظر، وإدارة الصفحات.'}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 1b: Pending Join Requests */}
      {activeTab === 'requests' && isStaff && (
        <JoinRequestsTab
          members={members}
          onUpdated={(uid, nextStatus) => {
            setMembers((prev) =>
              prev.map((m) => (m.uid === uid ? { ...m, approvalStatus: nextStatus } : m)),
            );
          }}
          onSuccess={showNotice}
          onError={showError}
        />
      )}

      {/* Tab 2: Moderation Panel (Ban / Timeout / Warn + Logs) */}
      {activeTab === 'moderation' && isStaff && (
        <div className="space-y-6">
          <section className="rounded-2xl bg-[#130b24] border border-[#35225f] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#281948]">
              <h2 className="font-display text-base font-bold text-[#f4efff]">
                إجراءات الرقابة على الأعضاء
              </h2>
              <p className="text-xs text-[#9f8ccb] mt-0.5">
                إصدار إنذار، إعطاء تايم أوت مؤقت، أو حظر (باند) فوري مع توثيق السبب
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#10081f] text-xs text-[#b8a7dc] border-b border-[#261846]">
                  <tr>
                    <th className="py-3 px-5 font-medium">العضو</th>
                    <th className="py-3 px-4 font-medium">الرتبة</th>
                    <th className="py-3 px-4 font-medium">الحالة</th>
                    <th className="py-3 px-5 font-medium">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#231542]">
                  {members.map((m) => {
                    const mod = moderations[m.uid];
                    const isActiveTimeout =
                      mod?.timeoutUntil && mod.timeoutUntil.toMillis() > Date.now();
                    const allowed = canModerateTarget(m);

                    return (
                      <tr key={m.uid} className="hover:bg-[#190f30] transition-colors">
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-3">
                            <Avatar src={m.photoURL} name={m.displayName} size="sm" />
                            <div>
                              <div className="font-medium text-[#f4efff]">
                                {m.characterName || m.displayName}
                              </div>
                              <div className="text-xs text-[#9f8ccb] tabular-nums">
                                إنذارات: {mod?.warningsCount ?? 0}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#d8b4fe]">
                          {ROLE_LABELS[normalizeRole(m.role)]}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {mod?.isBanned ? (
                            <span className="text-[#fda4af] font-medium">محظور (باند)</span>
                          ) : isActiveTimeout ? (
                            <span className="text-[#fcd34d] font-medium">تايم أوت نشط</span>
                          ) : (
                            <span className="text-[#c4b5fd]">طبيعي</span>
                          )}
                        </td>
                        <td className="py-3 px-5">
                          {!allowed ? (
                            <span className="text-xs text-[#7c69a8]">محمي</span>
                          ) : (
                            <div className="flex items-center flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => openModerationModal(m, 'warn')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2a1746] hover:bg-[#3b2063] text-[#f5d0fe] text-xs font-medium whitespace-nowrap"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>إنذار</span>
                              </button>

                              {isActiveTimeout ? (
                                <button
                                  type="button"
                                  onClick={() => openModerationModal(m, 'clear_timeout')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#261f3d] hover:bg-[#342a52] text-[#d8b4fe] text-xs font-medium whitespace-nowrap"
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>فك التايم</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openModerationModal(m, 'timeout')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#332018] hover:bg-[#472d21] text-[#fde68a] text-xs font-medium whitespace-nowrap"
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>تايم أوت</span>
                                </button>
                              )}

                              {mod?.isBanned ? (
                                <button
                                  type="button"
                                  onClick={() => openModerationModal(m, 'unban')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1d2b3b] hover:bg-[#273a50] text-[#bae6fd] text-xs font-medium whitespace-nowrap"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>فك باند</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openModerationModal(m, 'ban')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#3b1236] hover:bg-[#52184b] text-[#fda4af] text-xs font-medium whitespace-nowrap"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>باند</span>
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Moderation Audit Log */}
          <section className="rounded-2xl bg-[#130b24] border border-[#2d1d52] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#281948]">
              <h2 className="font-display text-base font-bold text-[#f4efff]">
                سجل الإجراءات الإدارية
              </h2>
            </div>
            {logs.length === 0 ? (
              <div className="p-6 text-sm text-[#9f8ccb] text-center">
                لا توجد إجراءات إدارية مسجلة حتى الآن.
              </div>
            ) : (
              <div className="divide-y divide-[#231542]">
                {logs.map((entry) => (
                  <div key={entry.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
                    <div className="space-y-0.5">
                      <p className="text-[#f4efff]">
                        <span className="font-bold text-[#e9d5ff]">{MODERATION_ACTION_LABELS[entry.action]}</span>
                        {' · '}
                        <span>{entry.targetName}</span>
                        {entry.durationMinutes > 0 && (
                          <span className="text-[#c084fc] tabular-nums"> ({entry.durationMinutes} دقيقة)</span>
                        )}
                      </p>
                      <p className="text-xs text-[#b8a7dc]">
                        السبب: {entry.reason} · بواسطة {entry.actorName} ({ROLE_LABELS[normalizeRole(entry.actorRole)]})
                      </p>
                    </div>
                    <span className="text-xs text-[#8b77b5] tabular-nums whitespace-nowrap shrink-0">
                      {formatDateAr(entry.createdAt?.toDate())} {formatTimeAr(entry.createdAt?.toDate())}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 3: Dynamic Pages Management */}
      {activeTab === 'pages' && isStaff && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#f4efff]">
                إدارة صفحات التطبيق
              </h2>
              <p className="text-xs text-[#9f8ccb] mt-0.5">
                أضف صفحات جديدة، أخفِ أو أظهر الصفحات للأعضاء، أو احذف الصفحات غير المطلوبة
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={pageBusy}
                onClick={() => void handleRestorePages()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1d1238] hover:bg-[#2a1a4e] border border-[#452c7a] text-xs font-medium text-[#e9d5ff] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة الأساسية</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddPage(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-xs font-bold text-white whitespace-nowrap"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>صفحة جديدة</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#231542] border border-[#2d1d52] rounded-2xl bg-[#130b24] overflow-hidden">
            {appPages.map((pg) => (
              <div
                key={pg.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="font-display text-base font-bold text-[#f4efff] truncate">
                    {pg.title}
                  </p>
                  <p className="text-xs text-[#b8a7dc]">
                    {pg.kind === 'builtin' ? 'صفحة أساسية' : 'صفحة مخصصة'} · ترتيب{' '}
                    <span className="tabular-nums">{pg.order}</span> ·{' '}
                    {pg.visible ? 'ظاهرة للأعضاء' : 'مخفية عن الأعضاء'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={pageBusy}
                    onClick={() => void handleTogglePageVisible(pg.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#221440] hover:bg-[#311d5c] border border-[#452c7a] text-xs text-[#e9d5ff] whitespace-nowrap"
                  >
                    {pg.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{pg.visible ? 'إخفاء' : 'إظهار'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={pageBusy}
                    onClick={() => void handleDeletePage(pg.id)}
                    aria-label={`حذف ${pg.title}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3b1236] hover:bg-[#52184b] border border-[#7c2d6e] text-xs text-[#fda4af] whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 3b: Branding (Logo & Banner) */}
      {activeTab === 'branding' && isStaff && (
        <BrandingTab onSuccess={showNotice} onError={showError} />
      )}

      {/* Tab 4: Role Management (President & Vice President) */}
      {activeTab === 'roles' && canManageRoles && (
        <section className="rounded-2xl bg-[#130b24] border border-[#3a2568] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#281948] flex items-center gap-2.5">
            <UserCog className="w-5 h-5 text-[#d8b4fe]" />
            <div>
              <h2 className="font-display text-base font-bold text-[#f4efff]">
                إدارة رتب المجتمع
              </h2>
              <p className="text-xs text-[#9f8ccb]">
                تعيين وترقية الرتب بين عضو، مشرف، نائب رئيس، ورئيس
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#10081f] text-xs text-[#b8a7dc] border-b border-[#261846]">
                <tr>
                  <th className="py-3 px-6 font-medium">العضو</th>
                  <th className="py-3 px-4 font-medium">المجموعة</th>
                  <th className="py-3 px-4 font-medium">الرتبة الحالية</th>
                  <th className="py-3 px-6 font-medium">تغيير الرتبة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#231542]">
                {members.map((m) => {
                  const targetRole = normalizeRole(m.role);
                  const isSelf = m.uid === profile?.uid;
                  const lockedByHierarchy = !isPresident && (targetRole === 'president' || targetRole === 'vice_president');

                  return (
                    <tr key={m.uid} className="hover:bg-[#190f30] transition-colors">
                      <td className="py-3 px-6">
                        <div className="flex items-center gap-3">
                          <Avatar src={m.photoURL} name={m.displayName} size="sm" />
                          <div className="font-medium text-[#f4efff]">
                            {m.characterName || m.displayName}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#cfc0ed]">
                        {targetRole === 'member' ? 'الأعضاء' : 'أعضاء الإدارة'}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#d8b4fe]">
                        {ROLE_LABELS[targetRole]}
                      </td>
                      <td className="py-3 px-6">
                        {isSelf ? (
                          <span className="text-xs text-[#8b77b5]">حسابك الحالي</span>
                        ) : lockedByHierarchy ? (
                          <span className="text-xs text-[#8b77b5]">صلاحية الرئيس فقط</span>
                        ) : (
                          <select
                            aria-label={`رتبة ${m.displayName}`}
                            value={targetRole}
                            disabled={updatingUid === m.uid}
                            onChange={(e) =>
                              void handleRoleChange(
                                m.uid,
                                e.target.value as 'member' | 'moderator' | 'vice_president' | 'president',
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-[#0d0718] border border-[#35225f] text-xs text-[#f4efff] outline-none disabled:opacity-50"
                          >
                            <option value="member" className="bg-[#130b24]">عضو</option>
                            <option value="moderator" className="bg-[#130b24]">مشرف</option>
                            {isPresident && (
                              <>
                                <option value="vice_president" className="bg-[#130b24]">نائب رئيس</option>
                                <option value="president" className="bg-[#130b24]">رئيس</option>
                              </>
                            )}
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Moderation Action Modal */}
      {actionModal && (
        <div
          className="fixed inset-0 z-50 bg-[#07030e]/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-md w-full bg-[#130b24] border border-[#3d266e] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#281948] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#f4efff]">
                {MODERATION_ACTION_LABELS[actionModal.action]} — {actionModal.target.characterName || actionModal.target.displayName}
              </h2>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#b8a7dc] hover:bg-[#231542]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleConfirmModeration(e)} className="p-6 space-y-4">
              {actionModal.action === 'timeout' && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#d8b4fe]">مدة التايم أوت</span>
                  <select
                    value={timeoutMinutes}
                    onChange={(e) => setTimeoutMinutes(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] text-sm text-[#f4efff] outline-none"
                  >
                    {TIMEOUT_PRESETS.map((preset) => (
                      <option key={preset.minutes} value={preset.minutes} className="bg-[#130b24]">
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8b4fe]">السبب</span>
                <textarea
                  rows={3}
                  required
                  maxLength={LIMITS.reason}
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="اكتب سبب الإجراء الإداري بوضوح..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none resize-none"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="px-4 py-2 rounded-lg text-sm text-[#b8a7dc] hover:bg-[#221440]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={actionBusy}
                  className={`px-5 py-2 rounded-lg text-white text-sm font-bold disabled:opacity-50 ${
                    actionModal.action === 'ban'
                      ? 'bg-[#be185d] hover:bg-[#db2777]'
                      : 'bg-[#9333ea] hover:bg-[#a855f7]'
                  }`}
                >
                  {actionBusy ? 'جاري التنفيذ...' : 'تأكيد الإجراء'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Custom Page Modal */}
      {showAddPage && (
        <div
          className="fixed inset-0 z-50 bg-[#07030e]/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-lg w-full bg-[#130b24] border border-[#3d266e] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#281948] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#f4efff]">إضافة صفحة جديدة</h2>
              <button
                type="button"
                onClick={() => setShowAddPage(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#b8a7dc] hover:bg-[#231542]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreatePage(e)} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block sm:col-span-2 space-y-1.5">
                  <span className="text-xs font-medium text-[#d8b4fe]">اسم الصفحة</span>
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.pageTitle}
                    value={newPageTitle}
                    onChange={(e) => setNewPageTitle(e.target.value)}
                    placeholder="مثال: قوانين السيرفر"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#d8b4fe]">الترتيب</span>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={newPageOrder}
                    onChange={(e) => setNewPageOrder(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] text-sm text-[#f4efff] tabular-nums outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8b4fe]">محتوى الصفحة</span>
                <textarea
                  rows={5}
                  maxLength={LIMITS.pageContent}
                  value={newPageContent}
                  onChange={(e) => setNewPageContent(e.target.value)}
                  placeholder="اكتب القوانين أو المعلومات التي ستظهر داخل هذه الصفحة..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none resize-none"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddPage(false)}
                  className="px-4 py-2 rounded-lg text-sm text-[#b8a7dc] hover:bg-[#221440]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={pageBusy}
                  className="px-5 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] disabled:opacity-50 text-white text-sm font-bold"
                >
                  {pageBusy ? 'جاري الإنشاء...' : 'إضافة الصفحة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
