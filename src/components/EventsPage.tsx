import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  Gamepad2,
  MapPin,
  Play,
  Plus,
  PowerOff,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createServerEvent,
  deleteServerEvent,
  fetchEvents,
  fetchMyAttendeeStatus,
  toggleEventRsvp,
  updateEventStatus,
} from '../lib/communityApi';
import {
  ASSETS,
  EVENT_CATEGORIES,
  EVENT_IMAGE_MAP,
  EVENT_STATUSES,
  type EventCategory,
  type EventImageKey,
  type EventStatus,
} from '../lib/constants';
import {
  findReadyGameByTitle,
  READY_ACTIVITIES,
  type MiniGameKind,
  type ReadyActivityTemplate,
} from '../lib/readyActivities';
import type { ServerEvent } from '../lib/types';
import { LIMITS } from '../lib/validation';
import { MiniGameModal } from './MiniGameModal';
import { SafeImage } from './SafeImage';

const IMAGE_CHOICES: { key: EventImageKey; label: string }[] = [
  { key: 'race', label: 'تجمع سيارات ليلي' },
  { key: 'patrol', label: 'ساحة مدينة ليلية' },
  { key: 'hero', label: 'أفق لوس سانتوس' },
  { key: 'crest', label: 'شعار المجتمع' },
];

export function EventsPage() {
  const { profile, isStaff } = useAuth();
  const [events, setEvents] = useState<ServerEvent[]>([]);
  const [myRsvps, setMyRsvps] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<'live' | 'ready'>('live');
  const [activeCategory, setActiveCategory] = useState<'الكل' | EventCategory>('الكل');
  const [loading, setLoading] = useState(true);
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [busyTemplateKey, setBusyTemplateKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [activeGame, setActiveGame] = useState<{ title: string; gameKind: MiniGameKind } | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('تجمع سيارات');
  const [location, setLocation] = useState('');
  const [eventDateText, setEventDateText] = useState('');
  const [imageKey, setImageKey] = useState<EventImageKey>('race');
  const [submitting, setSubmitting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchEvents(50);
      list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      setEvents(list);
      if (profile && list.length > 0) {
        const statusMap = await fetchMyAttendeeStatus(
          list.map((ev) => ev.id),
          profile.uid,
        );
        setMyRsvps(statusMap);
      }
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  async function handleRsvp(ev: ServerEvent) {
    if (!profile || busyEventId) return;
    const isJoined = Boolean(myRsvps[ev.id]);
    const isJoining = !isJoined;
    setBusyEventId(ev.id);
    try {
      await toggleEventRsvp({
        eventId: ev.id,
        profile,
        isJoining,
      });
      setMyRsvps((prev) => ({ ...prev, [ev.id]: isJoining }));
      setEvents((prev) =>
        prev.map((item) =>
          item.id === ev.id
            ? { ...item, attendeeCount: Math.max(0, item.attendeeCount + (isJoining ? 1 : -1)) }
            : item,
        ),
      );
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleStatusChange(eventId: string, nextStatus: EventStatus) {
    await updateEventStatus(eventId, nextStatus);
    setEvents((prev) => prev.map((item) => (item.id === eventId ? { ...item, status: nextStatus } : item)));
  }

  async function handleDelete(eventId: string) {
    await deleteServerEvent(eventId);
    setEvents((prev) => prev.filter((item) => item.id !== eventId));
  }

  async function handleActivateTemplate(template: ReadyActivityTemplate) {
    if (!profile || !isStaff || busyTemplateKey) return;
    setBusyTemplateKey(template.key);
    setFeedback(null);
    try {
      const existing = events.find((ev) => ev.title === template.title);
      if (existing) {
        await updateEventStatus(existing.id, 'جارية الآن');
        setEvents((prev) =>
          prev.map((item) => (item.id === existing.id ? { ...item, status: 'جارية الآن' } : item)),
        );
      } else {
        await createServerEvent({
          title: template.title,
          description: template.description,
          category: template.category,
          location: template.location,
          eventDateText: template.eventDateText,
          imageKey: template.imageKey,
          status: 'جارية الآن',
          organizer: profile,
        });
        await loadEvents();
      }
      setFeedback(`تم تفعيل «${template.title}» وأصبحت متاحة الآن للأعضاء.`);
    } finally {
      setBusyTemplateKey(null);
    }
  }

  async function handleDeactivateTemplate(template: ReadyActivityTemplate, existingEvent: ServerEvent) {
    if (!isStaff || busyTemplateKey) return;
    setBusyTemplateKey(template.key);
    setFeedback(null);
    try {
      await updateEventStatus(existingEvent.id, 'مكتملة');
      setEvents((prev) =>
        prev.map((item) => (item.id === existingEvent.id ? { ...item, status: 'مكتملة' } : item)),
      );
      setFeedback(`تم إيقاف «${template.title}».`);
    } finally {
      setBusyTemplateKey(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !title.trim() || !description.trim() || !location.trim() || !eventDateText.trim()) return;
    setSubmitting(true);
    try {
      await createServerEvent({
        title,
        description,
        category,
        location,
        eventDateText,
        imageKey,
        status: 'قادمة',
        organizer: profile,
      });
      setTitle('');
      setDescription('');
      setLocation('');
      setEventDateText('');
      setCategory('تجمع سيارات');
      setImageKey('race');
      setShowCreate(false);
      await loadEvents();
    } finally {
      setSubmitting(false);
    }
  }

  const filtered =
    activeCategory === 'الكل' ? events : events.filter((ev) => ev.category === activeCategory);

  const liveReadyCount = READY_ACTIVITIES.filter((tpl) => {
    const match = events.find((ev) => ev.title === tpl.title);
    return match && match.status === 'جارية الآن';
  }).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f4efff]">
            الألعاب والفعاليات
          </h1>
          <p className="text-sm text-[#b8a7dc] mt-1">
            {isStaff
              ? 'فعّل الألعاب والفعاليات الجاهزة بضغطة زر أو أضف فعالية خاصة للمجتمع'
              : 'الألعاب التفاعلية والتجمعات التي تفعّلها الإدارة لأعضاء المجتمع'}
          </p>
        </div>

        {isStaff && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة فعالية</span>
          </button>
        )}
      </div>

      {/* Main Switcher for Staff */}
      {isStaff && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#241643]">
          <button
            type="button"
            onClick={() => setActiveTab('live')}
            className={`px-4 py-2.5 rounded-t-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'live'
                ? 'bg-[#9333ea] text-white'
                : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] border border-b-0 border-[#2d1d52]'
            }`}
          >
            الفعاليات والألعاب المنشورة ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ready')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'ready'
                ? 'bg-[#9333ea] text-white'
                : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] border border-b-0 border-[#2d1d52]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>ألعاب وفعاليات جاهزة للتفعيل ({liveReadyCount}/{READY_ACTIVITIES.length})</span>
          </button>
        </div>
      )}

      {feedback && (
        <div className="text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl bg-[#221440] border border-[#4f328a] text-[#e9d5ff]">
          {feedback}
        </div>
      )}

      {/* STAFF READY-MADE ACTIVITIES CATALOG */}
      {isStaff && activeTab === 'ready' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {READY_ACTIVITIES.map((tpl) => {
            const existing = events.find((ev) => ev.title === tpl.title);
            const isActiveNow = existing?.status === 'جارية الآن';
            const isBusy = busyTemplateKey === tpl.key;
            return (
              <article
                key={tpl.key}
                className={`flex flex-col rounded-2xl overflow-hidden bg-[#130b24] border transition-colors ${
                  isActiveNow ? 'border-[#9333ea]' : 'border-[#2d1d52]'
                }`}
              >
                <div className="relative h-40 overflow-hidden bg-[#1a0f33]">
                  <SafeImage
                    src={EVENT_IMAGE_MAP[tpl.imageKey] ?? ASSETS.eventRace}
                    alt={tpl.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#130b24] via-transparent to-transparent" />
                </div>

                <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#c084fc]">
                      {tpl.kind === 'game' ? 'لعبة تفاعلية جاهزة' : 'فعالية مجتمعية جاهزة'} ·{' '}
                      <span className={isActiveNow ? 'text-[#e9d5ff] font-bold' : 'text-[#9f8ccb]'}>
                        {isActiveNow ? 'مفعّلة الآن' : 'متوقفة'}
                      </span>
                    </p>
                    <h2 className="font-display text-lg font-bold text-[#f4efff] leading-snug">
                      {tpl.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#cfc0ed] leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#261846]">
                    {isActiveNow && existing ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeactivateTemplate(tpl, existing)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#3b1236] hover:bg-[#52184b] border border-[#7c2d6e] disabled:opacity-50 text-[#fda4af] text-sm font-bold transition-colors"
                        >
                          <PowerOff className="w-4 h-4" />
                          <span>{isBusy ? 'جاري الإيقاف...' : 'إيقاف'}</span>
                        </button>
                        {tpl.kind === 'game' && tpl.gameKind && (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveGame({ title: tpl.title, gameKind: tpl.gameKind! })
                            }
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#221440] hover:bg-[#311d5c] border border-[#5b38a3] text-[#f4efff] text-sm font-bold whitespace-nowrap"
                          >
                            <Gamepad2 className="w-4 h-4" />
                            <span>العب</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleActivateTemplate(tpl)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] disabled:opacity-50 text-white text-sm font-bold transition-colors"
                      >
                        <Play className="w-4 h-4" />
                        <span>{isBusy ? 'جاري التفعيل...' : 'تفعيل الآن للأعضاء'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <>
          {/* Interactive Category Filter Segmented Controls */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(['الكل', ...EVENT_CATEGORIES] as const).map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#9333ea] text-white'
                      : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] hover:text-[#f4efff] border border-[#2d1d52]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-96 rounded-2xl bg-[#130b24] border border-[#261846] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl bg-[#130b24] border border-[#2a1a4c] p-12 text-center space-y-3">
              <p className="font-display text-lg font-bold text-[#f4efff]">
                لا توجد فعاليات أو ألعاب مفعّلة هنا حالياً
              </p>
              <p className="text-sm text-[#9f8ccb]">
                {isStaff
                  ? 'افتح تبويب «ألعاب وفعاليات جاهزة للتفعيل» لتشغيل أي لعبة أو فعالية بضغطة زر.'
                  : 'ستظهر هنا الألعاب والفعاليات فور تفعيلها من قِبل الإدارة.'}
              </p>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => setActiveTab('ready')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>عرض الألعاب والفعاليات الجاهزة</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((ev) => {
                const joined = Boolean(myRsvps[ev.id]);
                const isBusy = busyEventId === ev.id;
                const matchedGame = findReadyGameByTitle(ev.title);
                const canPlayGame = Boolean(matchedGame?.gameKind && ev.status === 'جارية الآن');

                return (
                  <article
                    key={ev.id}
                    className={`flex flex-col rounded-2xl overflow-hidden bg-[#130b24] border ${
                      ev.status === 'جارية الآن' ? 'border-[#7c3aed]' : 'border-[#2d1d52]'
                    }`}
                  >
                    <div className="relative h-44 overflow-hidden bg-[#1a0f33]">
                      <SafeImage
                        src={EVENT_IMAGE_MAP[ev.imageKey] ?? ASSETS.eventRace}
                        alt={ev.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#130b24] via-transparent to-transparent" />
                    </div>

                    <div className="flex-1 p-5 flex flex-col justify-between gap-5">
                      <div className="space-y-2.5">
                        <p className="text-xs text-[#c084fc]">
                          {matchedGame ? 'لعبة تفاعلية' : ev.category} · {ev.status}
                        </p>
                        <h2 className="font-display text-lg font-bold text-[#f4efff] leading-snug">
                          {ev.title}
                        </h2>
                        <p className="text-sm text-[#cfc0ed] leading-relaxed line-clamp-3">
                          {ev.description}
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1.5 text-xs text-[#b8a7dc] border-t border-[#261846] pt-3.5">
                          <p className="flex items-center gap-2">
                            <CalendarDays className="w-3.5 h-3.5 text-[#a855f7] shrink-0" />
                            <span>{ev.eventDateText}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-[#a855f7] shrink-0" />
                            <span>{ev.location}</span>
                          </p>
                          <p className="flex items-center gap-2 tabular-nums">
                            <Users className="w-3.5 h-3.5 text-[#a855f7] shrink-0" />
                            <span>{ev.attendeeCount} مشارك مؤكد · تنظيم {ev.organizerName}</span>
                          </p>
                        </div>

                        <div className="space-y-2">
                          {canPlayGame && matchedGame?.gameKind && (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveGame({ title: ev.title, gameKind: matchedGame.gameKind! })
                              }
                              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#a855f7] hover:bg-[#b86ef9] text-white text-sm font-bold transition-colors"
                            >
                              <Gamepad2 className="w-4 h-4" />
                              <span>العب الآن</span>
                            </button>
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy || ev.status === 'مكتملة'}
                              onClick={() => void handleRsvp(ev)}
                              className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-50 ${
                                joined
                                  ? 'bg-[#2a174f] hover:bg-[#382069] border border-[#5d3aa3] text-[#e9d5ff]'
                                  : canPlayGame
                                    ? 'bg-[#221440] hover:bg-[#311d5c] border border-[#4c3088] text-[#f4efff]'
                                    : 'bg-[#9333ea] hover:bg-[#a855f7] text-white'
                              }`}
                            >
                              {isBusy
                                ? 'جاري التحديث...'
                                : ev.status === 'مكتملة'
                                  ? 'فعالية منتهية'
                                  : joined
                                    ? 'تم تسجيل مشاركتك'
                                    : 'تسجيل مشاركة'}
                            </button>

                            {isStaff && (
                              <>
                                <select
                                  aria-label="تغيير حالة الفعالية"
                                  value={ev.status}
                                  onChange={(e) => void handleStatusChange(ev.id, e.target.value as EventStatus)}
                                  className="h-[42px] px-2 rounded-lg bg-[#0d0718] border border-[#35225f] text-xs text-[#d8b4fe] outline-none"
                                >
                                  {EVENT_STATUSES.map((st) => (
                                    <option key={st} value={st} className="bg-[#130b24]">
                                      {st}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(ev.id)}
                                  aria-label="حذف الفعالية"
                                  className="w-[42px] h-[42px] rounded-lg inline-flex items-center justify-center bg-[#1c0f2f] hover:bg-[#361433] border border-[#35225f] text-[#b8a7dc] hover:text-[#fda4af] transition-colors shrink-0"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Playable Mini-Game Modal */}
      {activeGame && (
        <MiniGameModal
          title={activeGame.title}
          gameKind={activeGame.gameKind}
          onClose={() => setActiveGame(null)}
        />
      )}

      {/* Create Event Modal (Staff Only) */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 bg-[#07030e]/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-lg w-full bg-[#130b24] border border-[#35225f] rounded-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-[#281948] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#f4efff]">إضافة فعالية جديدة</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#b8a7dc] hover:bg-[#231542]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreate(e)} className="p-6 space-y-4 overflow-y-auto">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8b4fe]">عنوان الفعالية</span>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.eventTitle}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none"
                  placeholder="مثال: سباق الشوارع الليلي"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#d8b4fe]">التصنيف</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as EventCategory)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] text-sm text-[#f4efff] outline-none"
                  >
                    {EVENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} className="bg-[#130b24]">
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#d8b4fe]">صورة الغلاف</span>
                  <select
                    value={imageKey}
                    onChange={(e) => setImageKey(e.target.value as EventImageKey)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] text-sm text-[#f4efff] outline-none"
                  >
                    {IMAGE_CHOICES.map((img) => (
                      <option key={img.key} value={img.key} className="bg-[#130b24]">
                        {img.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8b4fe]">المكان</span>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.eventLocation}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none"
                  placeholder="مثال: ميناء المدينة الجنوبي"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8b4fe]">الموعد والتوقيت</span>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.eventDateText}
                  value={eventDateText}
                  onChange={(e) => setEventDateText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none"
                  placeholder="مثال: الخميس 9:30 مساءً بتوقيت بغداد"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8b4fe]">وصف الفعالية</span>
                <textarea
                  rows={3}
                  required
                  maxLength={LIMITS.eventDescription}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none resize-none"
                  placeholder="اشرح تفاصيل الفعالية وشروط المشاركة..."
                />
              </label>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg text-sm text-[#b8a7dc] hover:bg-[#221440]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] disabled:opacity-60 text-white text-sm font-bold"
                >
                  {submitting ? 'جاري النشر...' : 'نشر الفعالية'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
