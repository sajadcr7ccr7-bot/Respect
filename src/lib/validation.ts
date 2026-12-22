export const LIMITS = {
  displayName: 80,
  photoURL: 500,
  characterName: 60,
  citizenId: 24,
  discordTag: 48,
  bio: 240,
  announcementTitle: 120,
  announcementBody: 1200,
  chatText: 600,
  eventTitle: 120,
  eventDescription: 1000,
  eventLocation: 120,
  eventDateText: 80,
  email: 254,
  reason: 300,
  pageTitle: 40,
  pageContent: 3000,
  appName: 60,
  logoUrl: 300000,
  bannerUrl: 450000,
} as const;

export function cleanText(input: string, maxLen: number): string {
  return input.trim().slice(0, maxLen);
}

export function cleanUrl(input: string | null | undefined): string {
  if (!input) return '';
  const trimmed = input.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed) && trimmed.length <= LIMITS.photoURL) {
    return trimmed;
  }
  return '';
}

export function formatTimeAr(date: Date | null | undefined): string {
  if (!date) return '';
  return new Intl.DateTimeFormat('ar-IQ', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateAr(date: Date | null | undefined): string {
  if (!date) return '';
  return new Intl.DateTimeFormat('ar-IQ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatRemainingAr(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSec = Math.ceil(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (days > 0) return `${days} يوم و ${hours} ساعة`;
  if (hours > 0) return `${hours} ساعة و ${mins} دقيقة`;
  if (mins > 0) return `${mins} دقيقة و ${secs} ثانية`;
  return `${secs} ثانية`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'R';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`;
}
