export const BOOTSTRAP_ADMIN_EMAIL = 'sajadcr7ccr7@gmail.com';

export const ASSETS = {
  heroCity: '/src/assets/images/respect_hero_city_1797898852103.jpg',
  eventRace: '/src/assets/images/respect_event_race_1797898851873.jpg',
  eventPatrol: '/src/assets/images/respect_event_patrol_1797898853157.jpg',
  emblemCrest: '/src/assets/images/respect_emblem_crest_1797898852482.jpg',
} as const;

export const EVENT_IMAGE_MAP = {
  hero: ASSETS.heroCity,
  race: ASSETS.eventRace,
  patrol: ASSETS.eventPatrol,
  crest: ASSETS.emblemCrest,
} as const;

export type EventImageKey = keyof typeof EVENT_IMAGE_MAP;

export const CHANNELS = [
  { id: 'general', name: 'الشات العام', description: 'سوالف وتعارف لاعبي مجتمع رسبكت' },
  { id: 'rp-scenarios', name: 'سيناريوهات الرول بلاي', description: 'تنسيق السيناريوهات والقصص داخل المدينة' },
  { id: 'cars-tuning', name: 'السيارات والتعديل', description: 'عروض السيارات والتجمعات والسباقات' },
  { id: 'suggestions', name: 'الاقتراحات والتطوير', description: 'أفكاركم لتطوير سيرفر رسبكت للعراقيين' },
] as const;

export type ChannelId = (typeof CHANNELS)[number]['id'];

export const DIVISIONS = [
  'مواطن',
  'شرطة المدينة',
  'الإسعاف',
  'تعديل سيارات',
  'عصابات ومهمات',
  'إدارة السيرفر',
] as const;

export type Division = (typeof DIVISIONS)[number];

export const EVENT_CATEGORIES = [
  'تجمع سيارات',
  'سباقات',
  'دوريات وسيناريو',
  'تحديات المجتمع',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_STATUSES = ['قادمة', 'جارية الآن', 'مكتملة'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const ANNOUNCEMENT_CATEGORIES = ['تحديث', 'تنبيه', 'فعالية', 'عام'] as const;
export type AnnouncementCategory = (typeof ANNOUNCEMENT_CATEGORIES)[number];

export type UserRole = 'member' | 'moderator' | 'vice_president' | 'president' | 'founder';

export const ROLE_LABELS: Record<UserRole, string> = {
  president: 'رئيس',
  founder: 'رئيس',
  vice_president: 'نائب رئيس',
  moderator: 'مشرف',
  member: 'عضو',
};

export const ROLE_WEIGHT: Record<UserRole, number> = {
  president: 0,
  founder: 0,
  vice_president: 1,
  moderator: 2,
  member: 3,
};

export function normalizeRole(role?: string | null): 'member' | 'moderator' | 'vice_president' | 'president' {
  if (role === 'president' || role === 'founder') return 'president';
  if (role === 'vice_president') return 'vice_president';
  if (role === 'moderator') return 'moderator';
  return 'member';
}

export function isStaffRole(role?: string | null): boolean {
  const normalized = normalizeRole(role);
  return normalized === 'president' || normalized === 'vice_president' || normalized === 'moderator';
}

export const TIMEOUT_PRESETS = [
  { label: '10 دقائق', minutes: 10 },
  { label: '30 دقيقة', minutes: 30 },
  { label: 'ساعة واحدة', minutes: 60 },
  { label: '6 ساعات', minutes: 360 },
  { label: '24 ساعة', minutes: 1440 },
  { label: '7 أيام', minutes: 10080 },
] as const;

export const DEFAULT_APP_PAGES = [
  { id: 'home', title: 'الرئيسية', kind: 'builtin' as const, order: 1, visible: true, content: '' },
  { id: 'chat', title: 'الشات', kind: 'builtin' as const, order: 2, visible: true, content: '' },
  { id: 'events', title: 'الفعاليات', kind: 'builtin' as const, order: 3, visible: true, content: '' },
  { id: 'members', title: 'الأعضاء', kind: 'builtin' as const, order: 4, visible: true, content: '' },
  { id: 'staff', title: 'الإدارة والرقابة', kind: 'builtin' as const, order: 5, visible: true, content: '' },
];

export type ModerationAction = 'warn' | 'timeout' | 'ban' | 'unban' | 'clear_timeout';

export const MODERATION_ACTION_LABELS: Record<ModerationAction, string> = {
  warn: 'إنذار',
  timeout: 'تايم أوت',
  ban: 'حظر (باند)',
  unban: 'فك الحظر',
  clear_timeout: 'إزالة التايم أوت',
};

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  pending: 'بانتظار الموافقة',
  approved: 'مقبول',
  rejected: 'مرفوض',
};
