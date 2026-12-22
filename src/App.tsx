/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AppShell } from './components/AppShell';
import { BannedView } from './components/BannedView';
import { ChatPage } from './components/ChatPage';
import { CustomPageView } from './components/CustomPageView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EventsPage } from './components/EventsPage';
import { HomePage } from './components/HomePage';
import { LoginView } from './components/LoginView';
import { MembersPage } from './components/MembersPage';
import { PendingApprovalView } from './components/PendingApprovalView';
import { ProfileModal } from './components/ProfileModal';
import { StaffPage } from './components/StaffPage';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import type { PageId } from './lib/types';

function RespectAppContent() {
  const { user, profile, appPages, authReady, isBanned, isApproved } = useAuth();
  const [activePage, setActivePage] = useState<PageId>('home');
  const [profileOpen, setProfileOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0b0614] text-[#f4efff] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-2 border-[#35225f] border-t-[#a855f7] animate-spin" />
          <p className="text-sm text-[#b8a7dc]">جاري التحقق من الحساب...</p>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return <LoginView />;
  }

  if (isBanned) {
    return <BannedView />;
  }

  if (!isApproved) {
    return <PendingApprovalView />;
  }

  const activeCustomPage = appPages.find((p) => p.id === activePage && p.kind === 'custom');

  return (
    <AppShell
      activePage={activePage}
      onNavigate={(page) => {
        setActivePage(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onOpenProfile={() => setProfileOpen(true)}
    >
      {activePage === 'home' && <HomePage onNavigate={setActivePage} />}
      {activePage === 'chat' && <ChatPage />}
      {activePage === 'events' && <EventsPage />}
      {activePage === 'members' && <MembersPage onOpenProfile={() => setProfileOpen(true)} />}
      {activePage === 'staff' && <StaffPage />}
      {activeCustomPage && <CustomPageView page={activeCustomPage} />}

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <RespectAppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
