import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  MessageSquare,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  checkIsSeeded,
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncements,
  fetchEvents,
  fetchMembers,
  seedWelcomeData,
} from '../lib/communityApi';
import {
  ANNOUNCEMENT_CATEGORIES,
  ASSETS,
  EVENT_IMAGE_MAP,
  isStaffRole,
  ROLE_LABELS,
  type AnnouncementCategory,
} from '../lib/constants';
import type { Announcement, MemberProfile, PageId, ServerEvent } from '../lib/types';
import { formatDateAr, LIMITS } from '../lib/validation';
import { SafeImage } from './SafeImage';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { profile, branding, isStaff } = useAuth();
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [events, setEvents] = useState<ServerEvent[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isSeeded, setIsSeeded] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [showAddAnn, setShowAddAnn] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCategory, setAnnCategory] = useState<AnnouncementCategory>('عام');
  const [annPinned, setAnnPinned] = useState(false);
  const [submittingAnn, setSubmittingAnn] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [m, e, a, seeded] = await Promise.all([
        fetchMembers(100),
        fetchEvents(20),
        fetchAnnouncements(15),
        checkIsSeeded(),
      ]);
      setMembers(m);
      setEvents(
        e.sort((x, y) => (y.createdAt?.toMillis() ?? 0) - (x.createdAt?.toMillis() ?? 0)),
      );
      setAnnouncements(
        a.sort((x, y) => {
          if (x.pinned !== y.pinned) return x.pinned ? -1 : 1;
          return (y.createdAt?.toMillis() ?? 0) - (x.createdAt?.toMillis() ?? 0);
        }),
      );
      setIsSeeded(seeded);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSeed() {
    if (!profile || seeding) return;
    setSeeding(true);
    try {
      await seedWelcomeData(profile);
      await loadData();
    } finally {
      setSeeding(false);
    }
  }

  async function handleCreateAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !annTitle.trim() || !annBody.trim()) return;
    setSubmittingAnn(true);
    try {
      await createAnnouncement({
        title: annTitle,
        body: annBody,
        category: annCategory,
        pinned: annPinned,
        author: profile,
      });
      setAnnTitle('');
      setAnnBody('');
      setAnnCategory('عام');
      setAnnPinned(false);
      setShowAddAnn(false);
      await loadData();
    } finally {
      setSubmittingAnn(false);
    }
  }

  async function handleDeleteAnnouncement(id: string) {
    await deleteAnnouncement(id);
    setAnnouncements((prev) => prev.filter((item) => item.id !== id));
  }

  const approvedMembers = members.filter((m) => (m.approvalStatus ?? 'approved') === 'approved');
  const pendingMembersCount = members.filter((m) => m.approvalStatus === 'pending').length;
  const upcomingEvents = events.filter((ev) => ev.status !== 'مكتملة');
  const staffCount = approvedMembers.filter((m) => isStaffRole(m.role)).length;
  const greetingName = profile?.characterName || profile?.displayName || 'صديقي';

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#322059] bg-[#130b24] min-h-[300px] sm:min-h-[340px] flex items-end">
        <SafeImage
          src={branding.bannerUrl || ASSETS.heroCity}
          alt="سماء لوس سانتوس البنفسجية لمجتمع سيرفر رسبكت للعراقيين"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0614] via-[#120926]/80 to-[#0b0614]/35" />
        <div className="absolute inset-0 bg-gradient-to-l from-[#120926]/90 via-[#120926]/45 to-transparent" />

        <div className="relative z-10 w-full p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5 max-w-2xl">
            <div className="hidden sm:block w-20 h-20 rounded-2xl overflow-hidden border border-[#5b38a3] bg-[#120a24] shrink-0">
              <SafeImage
                src={branding.logoUrl || ASSETS.emblemCrest}
                alt="شعار رسبكت"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-2.5">
              <p className="text-xs sm:text-sm text-[#d8b4fe] font-medium">
                أهلاً بك يا {greetingName} · تجمع محبي سيرفر رسبكت فايف إم
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#f4efff] leading-tight">
                {branding.appName || 'مجتمع رسبكت للعراقيين'}
              </h1>
              <p className="text-sm sm:text-base text-[#cfc0ed] leading-relaxed">
                مجتمع مستقل لمحبي ولاعبي سيرفر رسبكت في فايف إم — تواصل مباشر، تنسيق الفعاليات، ودليل الأعضاء (غير تابع لإدارة السيرفر الأصلي).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-4 h-4" />
              <span>دخول الشات</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1d1238]/90 hover:bg-[#2a1a4e] border border-[#452c7a] text-[#f4efff] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarDays className="w-4 h-4" />
              <span>عرض الفعاليات</span>
            </button>
          </div>
        </div>
      </section>

      {/* Live Stats Strip (real Firestore counts) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#2a1a4c] rounded-2xl bg-[#130b24] divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#261846]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#b8a7dc] mb-1.5">الأعضاء المسجلون</p>
          <p className="font-display text-3xl font-extrabold text-[#f4efff] tabular-nums">
            {loading ? '—' : approvedMembers.length}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#b8a7dc] mb-1.5">الفعاليات النشطة</p>
          <p className="font-display text-3xl font-extrabold text-[#f4efff] tabular-nums">
            {loading ? '—' : upcomingEvents.length}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#b8a7dc] mb-1.5">الإدارة والمشرفون</p>
          <p className="font-display text-3xl font-extrabold text-[#f4efff] tabular-nums">
            {loading ? '—' : staffCount}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#b8a7dc] mb-1.5">إعلانات السيرفر</p>
          <p className="font-display text-3xl font-extrabold text-[#f4efff] tabular-nums">
            {loading ? '—' : announcements.length}
          </p>
        </div>
      </section>

      {/* Pending Join Requests Alert for Staff */}
      {isStaff && !loading && pendingMembersCount > 0 && (
        <section className="rounded-2xl border border-[#5b38a3] bg-[#1e103b] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#f4efff]">
              يوجد <span className="tabular-nums">{pendingMembersCount}</span> طلب انضمام بانتظار موافقتك
            </h2>
            <p className="text-xs sm:text-sm text-[#c7b5ea]">
              راجع طلبات الأعضاء الجدد ووافق على دخولهم أو ارفضهم من قسم الإدارة والرقابة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('staff')}
            className="px-5 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0"
          >
            مراجعة الطلبات
          </button>
        </section>
      )}

      {/* One-time Staff Seed Action when fresh database has not been initialized */}
      {isStaff && !loading && !isSeeded && (
        <section className="rounded-2xl border border-[#4a2f82] bg-[#1a0f33] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#f4efff]">
              تهيئة محتوى البداية للمجتمع
            </h2>
            <p className="text-xs sm:text-sm text-[#c7b5ea]">
              أضف مجموعة جاهزة من الإعلانات الترحيبية وفعاليات سيرفر رسبكت بضغطة واحدة لبدء الاستخدام مباشرةً.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSeed()}
            disabled={seeding}
            className="px-5 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] disabled:opacity-60 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0"
          >
            {seeding ? 'جاري الإضافة...' : 'إضافة بيانات ترحيبية'}
          </button>
        </section>
      )}

      {/* Main Content Split: Announcements & Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Announcements Column */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#f4efff]">
                إعلانات وأخبار رسبكت
              </h2>
              <p className="text-xs text-[#9f8ccb] mt-0.5">
                آخر التنبيهات والتحديثات الرسمية الصادرة عن الإدارة
              </p>
            </div>
            {isStaff && (
              <button
                type="button"
                onClick={() => setShowAddAnn(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#221440] hover:bg-[#2f1c57] border border-[#452c7a] text-xs font-medium text-[#f4efff] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إعلان جديد</span>
              </button>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-28 rounded-2xl bg-[#130b24] border border-[#261846] animate-pulse" />
              ))}
            </div>
          ) : announcements.length === 0 ? (
            <div className="rounded-2xl bg-[#130b24] border border-[#2a1a4c] p-8 text-center space-y-2">
              <p className="font-display text-base font-semibold text-[#f4efff]">
                لا توجد إعلانات حالياً
              </p>
              <p className="text-sm text-[#9f8ccb]">
                ستظهر هنا آخر أخبار السيرفر وتحديثات الإدارة فور نشرها.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#241643] border border-[#2a1a4c] rounded-2xl bg-[#130b24] overflow-hidden">
              {announcements.map((item) => (
                <article key={item.id} className="p-5 sm:p-6 space-y-2.5 hover:bg-[#180e2e] transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-[#c084fc]">
                        {item.pinned ? 'مثبت · ' : ''}
                        {item.category}
                        {' · '}
                        {formatDateAr(item.createdAt?.toDate())}
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#f4efff] leading-snug">
                        {item.title}
                      </h3>
                    </div>
                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteAnnouncement(item.id)}
                        aria-label="حذف الإعلان"
                        className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#9b88c7] hover:text-[#fda4af] hover:bg-[#2a1230] transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-[#cfc0ed] leading-relaxed whitespace-pre-line">
                    {item.body}
                  </p>
                  <p className="text-xs text-[#9b88c7] pt-1">
                    {item.authorName} · {ROLE_LABELS[item.authorRole]}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Featured Events & Community Guide */}
        <section className="lg:col-span-5 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-[#f4efff]">
                أقرب الفعاليات
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#d8b4fe] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>عرض الكل</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            {loading ? (
              <div className="h-56 rounded-2xl bg-[#130b24] border border-[#261846] animate-pulse" />
            ) : upcomingEvents.length === 0 ? (
              <div className="rounded-2xl bg-[#130b24] border border-[#2a1a4c] p-8 text-center space-y-2">
                <p className="font-display text-base font-semibold text-[#f4efff]">
                  لا توجد فعاليات قادمة
                </p>
                <p className="text-sm text-[#9f8ccb]">
                  تابع صفحة الفعاليات للاطلاع على التجمعات والسباقات القادمة.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingEvents.slice(0, 2).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onNavigate('events')}
                    className="w-full text-right group rounded-2xl overflow-hidden bg-[#130b24] border border-[#2a1a4c] hover:border-[#4b3182] transition-colors block"
                  >
                    <div className="relative h-36 overflow-hidden">
                      <SafeImage
                        src={EVENT_IMAGE_MAP[ev.imageKey] ?? ASSETS.eventRace}
                        alt={ev.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#130b24] via-transparent to-transparent" />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <p className="text-xs text-[#c084fc]">
                        {ev.category} · {ev.status}
                      </p>
                      <h3 className="font-display text-base font-bold text-[#f4efff] line-clamp-1">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#b8a7dc] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-[#a855f7]" />
                        <span className="truncate">{ev.location}</span>
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Respect Community Guidelines */}
          <div className="rounded-2xl bg-[#130b24] border border-[#2a1a4c] p-5 sm:p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#f4efff]">
              ضوابط مجتمع رسبكت
            </h2>
            <ul className="space-y-2.5 text-sm text-[#cfc0ed] leading-relaxed">
              <li>01. الالتزام بأسلوب لعب واقعي ونظيف يعكس جودة سيرفر رسبكت.</li>
              <li>02. احترام جميع الأعضاء والمشرفين في الشات وداخل مدينة لوس سانتوس.</li>
              <li>03. استخدام قناة الاقتراحات لأي فكرة تطويرية أو ملاحظة فنية.</li>
            </ul>
            <div className="pt-2 flex items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('members')}
                className="text-xs font-medium text-[#d8b4fe] hover:text-white transition-colors"
              >
                دليل الأعضاء
              </button>
              <span className="text-[#4a327b]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('staff')}
                className="text-xs font-medium text-[#d8b4fe] hover:text-white transition-colors"
              >
                التواصل مع الإدارة
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Add Announcement Modal (Staff Only) */}
      {showAddAnn && (
        <div
          className="fixed inset-0 z-50 bg-[#07030e]/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-lg w-full bg-[#130b24] border border-[#35225f] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#281948] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#f4efff]">نشر إعلان رسمي</h2>
              <button
                type="button"
                onClick={() => setShowAddAnn(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#b8a7dc] hover:text-[#f4efff] hover:bg-[#231542]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreateAnnouncement(e)} className="p-6 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8b4fe]">عنوان الإعلان</span>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.announcementTitle}
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none"
                  placeholder="مثال: تحديث جديد لسيارات السيرفر"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8b4fe]">التصنيف</span>
                <select
                  value={annCategory}
                  onChange={(e) => setAnnCategory(e.target.value as AnnouncementCategory)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none"
                >
                  {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#130b24]">
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8b4fe]">نص الإعلان</span>
                <textarea
                  rows={4}
                  required
                  maxLength={LIMITS.announcementBody}
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none resize-none"
                  placeholder="اكتب تفاصيل الإعلان للأعضاء..."
                />
              </label>

              <label className="flex items-center gap-2.5 text-sm text-[#cfc0ed] cursor-pointer">
                <input
                  type="checkbox"
                  checked={annPinned}
                  onChange={(e) => setAnnPinned(e.target.checked)}
                  className="w-4 h-4 accent-[#9333ea]"
                />
                <span>تثبيت الإعلان في الأعلى</span>
              </label>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddAnn(false)}
                  className="px-4 py-2 rounded-lg text-sm text-[#b8a7dc] hover:bg-[#221440]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submittingAnn}
                  className="px-5 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] disabled:opacity-60 text-white text-sm font-bold"
                >
                  {submittingAnn ? 'جاري النشر...' : 'نشر الإعلان'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
