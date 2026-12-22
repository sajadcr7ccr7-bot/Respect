import type { Timestamp } from 'firebase/firestore';
import type {
  AnnouncementCategory,
  ApprovalStatus,
  ChannelId,
  Division,
  EventCategory,
  EventImageKey,
  EventStatus,
  ModerationAction,
  UserRole,
} from './constants';

export type PageId = string;

export interface AppPageConfig {
  id: string;
  title: string;
  kind: 'builtin' | 'custom';
  content: string;
  order: number;
  visible: boolean;
  createdBy: string;
  updatedAt?: Timestamp | null;
}

export interface AppBranding {
  appName: string;
  logoUrl: string;
  bannerUrl: string;
  updatedBy: string;
  updatedAt?: Timestamp | null;
}

export interface MemberProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  characterName: string;
  citizenId: string;
  discordTag: string;
  division: Division;
  bio: string;
  role: UserRole;
  approvalStatus?: ApprovalStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MemberModeration {
  uid: string;
  warningsCount: number;
  lastWarningReason: string;
  isBanned: boolean;
  banReason: string;
  timeoutUntil?: Timestamp | null;
  timeoutReason: string;
  updatedBy: string;
  updatedByName: string;
  updatedAt?: Timestamp | null;
}

export interface ModerationLog {
  id: string;
  targetUid: string;
  targetName: string;
  action: ModerationAction;
  reason: string;
  durationMinutes: number;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  createdAt?: Timestamp | null;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  pinned: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ChatMessage {
  id: string;
  channelId: ChannelId;
  text: string;
  authorId: string;
  authorName: string;
  characterName: string;
  authorPhoto: string;
  authorRole: UserRole;
  createdAt?: Timestamp | null;
}

export interface ServerEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  location: string;
  eventDateText: string;
  imageKey: EventImageKey;
  status: EventStatus;
  organizerId: string;
  organizerName: string;
  attendeeCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
