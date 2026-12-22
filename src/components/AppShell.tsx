import {
  AlertTriangle,
  CalendarDays,
  FileText,
  Home,
  LogOut,
  MessageSquare,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { AppPageConfig, PageId } from '../lib/types';
import { Avatar } from './Avatar';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenProfile: () => void;
  children: React.ReactNode;
}

function getPageIcon(id: string) {
  if (id === 'home') return Home;
  if (id === 'chat') return MessageSquare;
  if (id === 'events') return CalendarDays;
  if (id === 'members') return Users;
  if (id === 'staff') return ShieldCheck;
  return FileText;
}

export function AppShell({ activePage, onNavigate, onOpenProfile, children }: AppShellProps) {
  const { profile, moderation, appPages, branding, isStaff, signOutAccount } = useAuth();

  // Compute visible nav pages (staff always see the Staff/Admin panel even if hidden from members)
  const visiblePages: AppPageConfig[] = appPages.filter((p) => {
    if (isStaff && p.id === 'staff') return true;
    return p.visible;
  });

  const hasStaffTab = visiblePages.some((p) => p.id === 'staff');
  if (isStaff && !hasStaffTab) {
    visiblePages.push({
      id: 'staff',
      title: 'الإدارة والرقابة',
      kind: 'builtin',
      content: '',
      order: 999,
      visible: true,
      createdBy: 'system',
    });
  }

  const mobilePages = visiblePages.slice(0, 5);
  const warningsCount = moderation?.warningsCount ?? 0;

  return (
    <div className="min-h-screen bg-[#0b0614] text-[#f4efff] flex flex-col">
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 Nav links — Zone 3 Install + Account */}
      <header className="sticky top-0 z-30 bg-[#0d0718]/92 backdrop-blur-md border-b border-[#261846]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Brand lockup */}
          <button
            type="button"
            onClick={() => onNavigate(visiblePages[0]?.id || 'home')}
            className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold text-[#f4efff] hover:text-[#d8b4fe] transition-colors whitespace-nowrap shrink-0"
          >
            {branding.logoUrl && (
              <img
                src={branding.logoUrl}
                alt={branding.appName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-lg object-cover border border-[#4c3088] bg-[#120a24] shrink-0"
              />
            )}
            <span className="truncate max-w-[170px] sm:max-w-[220px]">
              {branding.appName || 'رسبكت للعراقيين'}
            </span>
          </button>

          {/* Zone 2: Dynamic Nav Links (desktop) */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 overflow-x-auto max-w-[60vw]"
          >
            {visiblePages.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'text-[#f4efff]' : 'text-[#b8a7dc] hover:text-[#f4efff]'
                  }`}
                >
                  {item.title}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#a855f7] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: PWA Download Icon + Account + Sign Out */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-2 pl-2.5 pr-1 py-1 rounded-lg bg-[#190f2f] hover:bg-[#241645] border border-[#322059] transition-colors whitespace-nowrap shrink-0"
              title="تعديل الملف الشخصي"
            >
              <Avatar src={profile?.photoURL} name={profile?.displayName || 'عضو'} size="sm" />
              <span className="hidden sm:inline text-xs font-medium text-[#f4efff] max-w-[100px] truncate">
                {profile?.characterName || profile?.displayName || 'حسابي'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void signOutAccount()}
              aria-label="تسجيل الخروج"
              title="تسجيل الخروج"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#b8a7dc] hover:text-[#f4efff] hover:bg-[#1f133b] border border-transparent hover:border-[#322059] transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Active Warnings Banner */}
      {warningsCount > 0 && (
        <div className="bg-[#2c1538] border-b border-[#6b2a6b]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-[#f5d0fe] min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#f472b6] shrink-0" />
              <span className="truncate">
                لديك <strong className="tabular-nums">{warningsCount}</strong> إنذار إداري
                {moderation?.lastWarningReason ? ` · آخر سبب: ${moderation.lastWarningReason}` : ''}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-10">
        {children}
      </main>

      {/* Footer */}
      <footer className="hidden md:block border-t border-[#21143d] bg-[#0d0718]">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-[#8b77b5]">
          <span>مجتمع محبي سيرفر رسبكت للعراقيين · فايف إم</span>
          <span>منصة مجتمعية مستقلة للمحبين — غير تابعة للسيرفر الأصلي</span>
        </div>
      </footer>

      {/* Mobile bottom nav */}
      {mobilePages.length > 0 && (
        <nav
          aria-label="التنقل للهاتف"
          style={{ gridTemplateColumns: `repeat(${mobilePages.length}, minmax(0, 1fr))` }}
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#100820]/95 backdrop-blur-md border-t border-[#2a1a4c] px-2 py-1.5 grid gap-1"
        >
          {mobilePages.map((item) => {
            const Icon = getPageIcon(item.id);
            const isActive = activePage === item.id;
            const shortLabel = item.id === 'staff' ? 'الإدارة' : item.title;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  isActive ? 'text-[#d8b4fe] bg-[#21123f]' : 'text-[#9b88c7] hover:text-[#f4efff]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full px-0.5">{shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}

      <OfflineIndicator />
    </div>
  );
}
