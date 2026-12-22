import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  DEFAULT_APP_PAGES,
  isStaffRole,
  normalizeRole,
  type AnnouncementCategory,
  type ApprovalStatus,
  type ChannelId,
  type Division,
  type EventCategory,
  type EventImageKey,
  type EventStatus,
  type ModerationAction,
  type UserRole,
} from './constants';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  Announcement,
  AppBranding,
  AppPageConfig,
  MemberModeration,
  MemberProfile,
  ModerationLog,
  ServerEvent,
} from './types';
import { cleanText, cleanUrl, LIMITS } from './validation';
import { isValidImageSrc } from './imageUtils';

export async function saveAppBranding(params: {
  appName: string;
  logoUrl: string;
  bannerUrl: string;
  actorUid: string;
}): Promise<AppBranding> {
  const safeName = cleanText(params.appName, LIMITS.appName) || 'مجتمع رسبكت للعراقيين';
  const safeLogo = params.logoUrl.trim().slice(0, LIMITS.logoUrl);
  const safeBanner = params.bannerUrl.trim().slice(0, LIMITS.bannerUrl);

  if (!isValidImageSrc(safeLogo)) {
    throw new Error('رابط أو ملف الشعار غير صالح.');
  }
  if (!isValidImageSrc(safeBanner)) {
    throw new Error('رابط أو ملف البانر غير صالح.');
  }

  const path = 'branding/main';
  try {
    await setDoc(doc(db, 'branding', 'main'), {
      appName: safeName,
      logoUrl: safeLogo,
      bannerUrl: safeBanner,
      updatedBy: params.actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    appName: safeName,
    logoUrl: safeLogo,
    bannerUrl: safeBanner,
    updatedBy: params.actorUid,
  };
}

export async function resolveUserRole(uid: string, email: string | null): Promise<UserRole> {
  if (email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return 'president';
  }
  const path = `staffRoles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'staffRoles', uid));
    if (snap.exists()) {
      return normalizeRole(snap.data().role);
    }
    return 'member';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureMemberRecords(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
}): Promise<MemberProfile> {
  const memberRef = doc(db, 'members', params.uid);
  const privateRef = doc(db, 'memberPrivate', params.uid);

  let existingMember: MemberProfile | null = null;
  try {
    const snap = await getDoc(memberRef);
    if (snap.exists()) {
      const data = snap.data() as MemberProfile;
      existingMember = { ...data, role: normalizeRole(data.role) };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `members/${params.uid}`);
  }

  const resolvedRole = await resolveUserRole(params.uid, params.email);
  const safeDisplayName = cleanText(params.displayName || 'عضو رسبكت', LIMITS.displayName) || 'عضو رسبكت';
  const safePhoto = cleanUrl(params.photoURL);
  const safeEmail = cleanText(params.email || '', LIMITS.email);

  if (!existingMember) {
    const batch = writeBatch(db);
    const defaultDivision: Division = resolvedRole === 'president' ? 'إدارة السيرفر' : 'مواطن';
    const initialApproval: ApprovalStatus = isStaffRole(resolvedRole) ? 'approved' : 'pending';

    batch.set(memberRef, {
      uid: params.uid,
      displayName: safeDisplayName,
      photoURL: safePhoto,
      characterName: '',
      citizenId: '',
      discordTag: '',
      division: defaultDivision,
      bio: '',
      role: resolvedRole,
      approvalStatus: initialApproval,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(privateRef, {
      uid: params.uid,
      email: safeEmail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `members/${params.uid}`);
    }

    return {
      uid: params.uid,
      displayName: safeDisplayName,
      photoURL: safePhoto,
      characterName: '',
      citizenId: '',
      discordTag: '',
      division: defaultDivision,
      bio: '',
      role: resolvedRole,
      approvalStatus: initialApproval,
    };
  }

  try {
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists()) {
      await setDoc(privateRef, {
        uid: params.uid,
        email: safeEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `memberPrivate/${params.uid}`);
  }

  return existingMember;
}

export async function updateOwnProfile(
  uid: string,
  payload: {
    displayName: string;
    photoURL: string;
    characterName: string;
    citizenId: string;
    discordTag: string;
    division: Division;
    bio: string;
  },
): Promise<void> {
  const path = `members/${uid}`;
  try {
    await updateDoc(doc(db, 'members', uid), {
      displayName: cleanText(payload.displayName, LIMITS.displayName) || 'عضو رسبكت',
      photoURL: cleanUrl(payload.photoURL),
      characterName: cleanText(payload.characterName, LIMITS.characterName),
      citizenId: cleanText(payload.citizenId, LIMITS.citizenId),
      discordTag: cleanText(payload.discordTag, LIMITS.discordTag),
      division: payload.division,
      bio: cleanText(payload.bio, LIMITS.bio),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchMembers(maxCount = 100): Promise<MemberProfile[]> {
  const path = 'members';
  try {
    const q = query(
      collection(db, path),
      where('role', 'in', ['member', 'moderator', 'vice_president', 'president', 'founder']),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as MemberProfile;
      return { ...data, role: normalizeRole(data.role) };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setMemberRole(params: {
  actorUid: string;
  targetUid: string;
  newRole: 'member' | 'moderator' | 'vice_president' | 'president';
}): Promise<void> {
  const batch = writeBatch(db);
  const staffRef = doc(db, 'staffRoles', params.targetUid);
  const memberRef = doc(db, 'members', params.targetUid);

  if (params.newRole === 'member') {
    batch.delete(staffRef);
  } else {
    batch.set(staffRef, {
      uid: params.targetUid,
      role: params.newRole,
      assignedBy: params.actorUid,
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(memberRef, {
    role: params.newRole,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffRoles/${params.targetUid}`);
  }
}

export async function setMemberApprovalStatus(params: {
  targetUid: string;
  approvalStatus: ApprovalStatus;
}): Promise<void> {
  const path = `members/${params.targetUid}`;
  try {
    await updateDoc(doc(db, 'members', params.targetUid), {
      approvalStatus: params.approvalStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Moderation APIs
export async function fetchAllModerations(maxCount = 100): Promise<Record<string, MemberModeration>> {
  const path = 'memberModeration';
  try {
    const q = query(
      collection(db, path),
      where('warningsCount', '>=', 0),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    const map: Record<string, MemberModeration> = {};
    snap.docs.forEach((d) => {
      map[d.id] = d.data() as MemberModeration;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchModerationLogs(maxCount = 50): Promise<ModerationLog[]> {
  const path = 'moderationLogs';
  try {
    const q = query(
      collection(db, path),
      where('action', 'in', ['warn', 'timeout', 'ban', 'unban', 'clear_timeout']),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ModerationLog, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function applyModerationAction(params: {
  actor: MemberProfile;
  target: MemberProfile;
  action: ModerationAction;
  reason: string;
  durationMinutes?: number;
}): Promise<MemberModeration> {
  const modRef = doc(db, 'memberModeration', params.target.uid);
  let prev: MemberModeration | null = null;
  try {
    const snap = await getDoc(modRef);
    if (snap.exists()) {
      prev = snap.data() as MemberModeration;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `memberModeration/${params.target.uid}`);
  }

  const safeReason = cleanText(params.reason || 'مخالفة قوانين مجتمع رسبكت', LIMITS.reason);
  const safeDuration = Math.max(0, Math.min(100800, Math.floor(params.durationMinutes ?? 0)));
  const actorRole = normalizeRole(params.actor.role);
  const safeActorName = cleanText(params.actor.characterName || params.actor.displayName, LIMITS.displayName);
  const safeTargetName = cleanText(params.target.characterName || params.target.displayName, LIMITS.displayName);

  const nextWarningsCount =
    params.action === 'warn' ? (prev?.warningsCount ?? 0) + 1 : (prev?.warningsCount ?? 0);
  const nextLastWarning =
    params.action === 'warn' ? safeReason : (prev?.lastWarningReason ?? '');
  const nextIsBanned =
    params.action === 'ban' ? true : params.action === 'unban' ? false : (prev?.isBanned ?? false);
  const nextBanReason =
    params.action === 'ban' ? safeReason : params.action === 'unban' ? '' : (prev?.banReason ?? '');
  const nextTimeoutUntil =
    params.action === 'timeout'
      ? Timestamp.fromMillis(Date.now() + safeDuration * 60_000)
      : params.action === 'clear_timeout' || params.action === 'ban'
        ? null
        : (prev?.timeoutUntil ?? null);
  const nextTimeoutReason =
    params.action === 'timeout'
      ? safeReason
      : params.action === 'clear_timeout' || params.action === 'ban'
        ? ''
        : (prev?.timeoutReason ?? '');

  const payload = {
    uid: params.target.uid,
    warningsCount: nextWarningsCount,
    lastWarningReason: nextLastWarning,
    isBanned: nextIsBanned,
    banReason: nextBanReason,
    timeoutUntil: nextTimeoutUntil,
    timeoutReason: nextTimeoutReason,
    updatedBy: params.actor.uid,
    updatedByName: safeActorName,
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(modRef, payload);

  const logRef = doc(collection(db, 'moderationLogs'));
  batch.set(logRef, {
    targetUid: params.target.uid,
    targetName: safeTargetName,
    action: params.action,
    reason: safeReason,
    durationMinutes: safeDuration,
    actorUid: params.actor.uid,
    actorName: safeActorName,
    actorRole,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `memberModeration/${params.target.uid}`);
  }

  return {
    uid: params.target.uid,
    warningsCount: nextWarningsCount,
    lastWarningReason: nextLastWarning,
    isBanned: nextIsBanned,
    banReason: nextBanReason,
    timeoutUntil: nextTimeoutUntil,
    timeoutReason: nextTimeoutReason,
    updatedBy: params.actor.uid,
    updatedByName: safeActorName,
  };
}

// Dynamic Pages APIs
export async function fetchAppPages(maxCount = 40): Promise<AppPageConfig[]> {
  const path = 'appPages';
  try {
    const q = query(
      collection(db, path),
      where('kind', 'in', ['builtin', 'custom']),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as AppPageConfig)
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAppPage(params: {
  id: string;
  title: string;
  kind: 'builtin' | 'custom';
  content: string;
  order: number;
  visible: boolean;
  actorUid: string;
}): Promise<void> {
  const path = `appPages/${params.id}`;
  try {
    await setDoc(doc(db, 'appPages', params.id), {
      id: params.id,
      title: cleanText(params.title, LIMITS.pageTitle) || 'صفحة جديدة',
      kind: params.kind,
      content: cleanText(params.content, LIMITS.pageContent),
      order: Math.max(0, Math.min(999, Math.floor(params.order))),
      visible: params.visible,
      createdBy: params.actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAppPage(pageId: string): Promise<void> {
  const path = `appPages/${pageId}`;
  try {
    await deleteDoc(doc(db, 'appPages', pageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function restoreDefaultPages(actorUid: string): Promise<void> {
  const batch = writeBatch(db);
  DEFAULT_APP_PAGES.forEach((p) => {
    batch.set(doc(db, 'appPages', p.id), {
      ...p,
      createdBy: actorUid,
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appPages');
  }
}

// Chat APIs
export async function sendChatMessage(params: {
  channelId: ChannelId;
  text: string;
  profile: MemberProfile;
}): Promise<void> {
  const safeText = cleanText(params.text, LIMITS.chatText);
  if (!safeText) return;
  const path = 'chatMessages';
  try {
    await addDoc(collection(db, path), {
      channelId: params.channelId,
      text: safeText,
      authorId: params.profile.uid,
      authorName: cleanText(params.profile.displayName, LIMITS.displayName) || 'عضو رسبكت',
      characterName: cleanText(params.profile.characterName, LIMITS.characterName),
      authorPhoto: cleanUrl(params.profile.photoURL),
      authorRole: normalizeRole(params.profile.role),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChatMessage(messageId: string): Promise<void> {
  const path = `chatMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'chatMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Announcements APIs
export async function fetchAnnouncements(maxCount = 20): Promise<Announcement[]> {
  const path = 'announcements';
  try {
    const q = query(
      collection(db, path),
      where('category', 'in', ['تحديث', 'تنبيه', 'فعالية', 'عام']),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAnnouncement(params: {
  title: string;
  body: string;
  category: AnnouncementCategory;
  pinned: boolean;
  author: MemberProfile;
}): Promise<void> {
  const role = normalizeRole(params.author.role);
  const authorRole = role === 'member' ? 'moderator' : role;
  const path = 'announcements';
  try {
    await addDoc(collection(db, path), {
      title: cleanText(params.title, LIMITS.announcementTitle),
      body: cleanText(params.body, LIMITS.announcementBody),
      category: params.category,
      authorId: params.author.uid,
      authorName: cleanText(params.author.displayName, LIMITS.displayName),
      authorRole,
      pinned: params.pinned,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Events APIs
export async function fetchEvents(maxCount = 50): Promise<ServerEvent[]> {
  const path = 'events';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['قادمة', 'جارية الآن', 'مكتملة']),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServerEvent, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createServerEvent(params: {
  title: string;
  description: string;
  category: EventCategory;
  location: string;
  eventDateText: string;
  imageKey: EventImageKey;
  status: EventStatus;
  organizer: MemberProfile;
}): Promise<void> {
  const path = 'events';
  try {
    await addDoc(collection(db, path), {
      title: cleanText(params.title, LIMITS.eventTitle),
      description: cleanText(params.description, LIMITS.eventDescription),
      category: params.category,
      location: cleanText(params.location, LIMITS.eventLocation),
      eventDateText: cleanText(params.eventDateText, LIMITS.eventDateText),
      imageKey: params.imageKey,
      status: params.status,
      organizerId: params.organizer.uid,
      organizerName: cleanText(params.organizer.displayName, LIMITS.displayName),
      attendeeCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEventStatus(eventId: string, status: EventStatus): Promise<void> {
  const path = `events/${eventId}`;
  try {
    await updateDoc(doc(db, 'events', eventId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteServerEvent(eventId: string): Promise<void> {
  const path = `events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchMyAttendeeStatus(eventIds: string[], uid: string): Promise<Record<string, boolean>> {
  const results: Record<string, boolean> = {};
  await Promise.all(
    eventIds.slice(0, 25).map(async (eventId) => {
      try {
        const snap = await getDoc(doc(db, 'events', eventId, 'attendees', uid));
        results[eventId] = snap.exists();
      } catch {
        results[eventId] = false;
      }
    }),
  );
  return results;
}

export async function toggleEventRsvp(params: {
  eventId: string;
  profile: MemberProfile;
  isJoining: boolean;
}): Promise<void> {
  const batch = writeBatch(db);
  const eventRef = doc(db, 'events', params.eventId);
  const attendeeRef = doc(db, 'events', params.eventId, 'attendees', params.profile.uid);

  if (params.isJoining) {
    batch.set(attendeeRef, {
      uid: params.profile.uid,
      displayName: cleanText(params.profile.displayName, LIMITS.displayName),
      characterName: cleanText(params.profile.characterName, LIMITS.characterName),
      joinedAt: serverTimestamp(),
    });
    batch.update(eventRef, {
      attendeeCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.delete(attendeeRef);
    batch.update(eventRef, {
      attendeeCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `events/${params.eventId}`);
  }
}

export async function checkIsSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'meta', 'seeded'));
    return snap.exists() && snap.data().seeded === true;
  } catch {
    return false;
  }
}

export async function seedWelcomeData(actor: MemberProfile): Promise<boolean> {
  const metaRef = doc(db, 'meta', 'seeded');
  const existing = await getDoc(metaRef);
  if (existing.exists() && existing.data().seeded === true) {
    return false;
  }

  const batch = writeBatch(db);
  const role = normalizeRole(actor.role);
  const authorRole = role === 'member' ? 'moderator' : role;

  batch.set(metaRef, {
    seeded: true,
    seededBy: actor.uid,
    seededAt: serverTimestamp(),
  });

  const announcements = [
    {
      title: 'أهلاً بكم في مجتمع محبي سيرفر رسبكت للعراقيين',
      body: 'هذه مساحة مستقلة مخصصة لمحبي ولاعبي سيرفر رسبكت فايف إم (غير تابعة للسيرفر الأصلي) لتنسيق الفعاليات والتواصل عبر القنوات المباشرة.',
      category: 'عام' as AnnouncementCategory,
      pinned: true,
    },
    {
      title: 'التزام كامل بقوانين الرول بلاي وجودة السيناريوهات',
      body: 'نرجو من جميع الأعضاء احترام قوانين المدينة وتقديم تجربة لعب ممتعة وعادلة للجميع. لأي شكوى أو اقتراح يرجى استخدام قناة الاقتراحات والتطوير.',
      category: 'تنبيه' as AnnouncementCategory,
      pinned: false,
    },
  ];

  announcements.forEach((item) => {
    const ref = doc(collection(db, 'announcements'));
    batch.set(ref, {
      ...item,
      authorId: actor.uid,
      authorName: cleanText(actor.displayName, LIMITS.displayName),
      authorRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  const events = [
    {
      title: 'تجمع السيارات المعدلة الليلي في لوس سانتوس',
      description: 'أكبر تجمع أسبوعي للسيارات المعدلة على سطح المرآب المركزي مع جولة تصوير جماعية واستعراض لأفضل التعديلات.',
      category: 'تجمع سيارات' as EventCategory,
      location: 'سطح المرآب المركزي — وسط المدينة',
      eventDateText: 'الجمعة الساعة 9:00 مساءً بتوقيت بغداد',
      imageKey: 'race' as EventImageKey,
      status: 'قادمة' as EventStatus,
    },
    {
      title: 'ليلة الدوريات والسيناريوهات المفتوحة',
      description: 'تنسيق سيناريو واسع بمشاركة أعضاء المجتمع والإدارة على طول الطريق الساحلي مع جوائز لأفضل تمثيل رول بلاي.',
      category: 'دوريات وسيناريو' as EventCategory,
      location: 'شارع البوليفارد الساحلي',
      eventDateText: 'السبت الساعة 10:00 مساءً بتوقيت بغداد',
      imageKey: 'patrol' as EventImageKey,
      status: 'قادمة' as EventStatus,
    },
    {
      title: 'مسيرة رسبكت المسائية على مطل المدينة',
      description: 'انطلاقة جماعية منظمة نحو مطل المدينة لمشاهدة الغروب والتعارف بين الأعضاء الجدد وقدامى السيرفر.',
      category: 'تحديات المجتمع' as EventCategory,
      location: 'مطل التل الشمالي — لوس سانتوس',
      eventDateText: 'الإثنين الساعة 8:30 مساءً بتوقيت بغداد',
      imageKey: 'hero' as EventImageKey,
      status: 'قادمة' as EventStatus,
    },
  ];

  events.forEach((ev) => {
    const ref = doc(collection(db, 'events'));
    batch.set(ref, {
      ...ev,
      organizerId: actor.uid,
      organizerName: cleanText(actor.displayName, LIMITS.displayName),
      attendeeCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'meta/seeded');
  }
}
