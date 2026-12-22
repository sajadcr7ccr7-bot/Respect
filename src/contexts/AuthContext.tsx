import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { ensureMemberRecords } from '../lib/communityApi';
import {
  ASSETS,
  BOOTSTRAP_ADMIN_EMAIL,
  DEFAULT_APP_PAGES,
  isStaffRole,
  normalizeRole,
  type ApprovalStatus,
} from '../lib/constants';
import { auth, db, googleProvider, isQuotaError } from '../lib/firebase';
import type { AppBranding, AppPageConfig, MemberModeration, MemberProfile } from '../lib/types';

const BRANDING_CACHE_KEY = 'respect_branding_cache_v1';

const DEFAULT_BRANDING: AppBranding = {
  appName: 'مجتمع رسبكت للعراقيين',
  logoUrl: ASSETS.emblemCrest,
  bannerUrl: ASSETS.heroCity,
  updatedBy: 'system',
};

function loadCachedBranding(): AppBranding {
  try {
    const raw = localStorage.getItem(BRANDING_CACHE_KEY);
    if (!raw) return DEFAULT_BRANDING;
    const parsed = JSON.parse(raw) as Partial<AppBranding>;
    return {
      appName: parsed.appName || DEFAULT_BRANDING.appName,
      logoUrl: parsed.logoUrl || DEFAULT_BRANDING.logoUrl,
      bannerUrl: parsed.bannerUrl || DEFAULT_BRANDING.bannerUrl,
      updatedBy: parsed.updatedBy || 'system',
    };
  } catch {
    return DEFAULT_BRANDING;
  }
}

interface AuthContextValue {
  user: User | null;
  profile: MemberProfile | null;
  moderation: MemberModeration | null;
  appPages: AppPageConfig[];
  branding: AppBranding;
  authReady: boolean;
  authError: string | null;
  signingIn: boolean;
  isStaff: boolean;
  isPresident: boolean;
  isApproved: boolean;
  approvalStatus: ApprovalStatus;
  isBanned: boolean;
  isTimedOut: boolean;
  timeoutUntilMs: number;
  signInWithGoogle: () => Promise<void>;
  signOutAccount: () => Promise<void>;
  refreshProfile: (updated: Partial<MemberProfile>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function fallbackPages(): AppPageConfig[] {
  return DEFAULT_APP_PAGES.map((p) => ({
    ...p,
    createdBy: 'system',
  }));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [moderation, setModeration] = useState<MemberModeration | null>(null);
  const [appPages, setAppPages] = useState<AppPageConfig[]>(fallbackPages);
  const [branding, setBranding] = useState<AppBranding>(loadCachedBranding);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setProfile(null);
        setModeration(null);
        setAuthReady(true);
        return;
      }

      if (!nextUser.emailVerified) {
        setProfile(null);
        setModeration(null);
        setAuthError('يرجى استخدام حساب Google موثّق بالبريد الإلكتروني للدخول.');
        setAuthReady(true);
        return;
      }

      try {
        const record = await ensureMemberRecords({
          uid: nextUser.uid,
          email: nextUser.email || '',
          displayName: nextUser.displayName || 'عضو رسبكت',
          photoURL: nextUser.photoURL,
        });
        setProfile({ ...record, role: normalizeRole(record.role) });
      } catch (error) {
        console.error('Failed to sync member profile:', error);
        setAuthError(
          isQuotaError(error)
            ? 'تم الوصول إلى الحد اليومي لقاعدة البيانات، يرجى المحاولة لاحقاً.'
            : 'حدث خطأ أثناء تحميل بيانات حسابك. يرجى إعادة المحاولة.',
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const uid = user?.uid;
  const emailVerified = user?.emailVerified;

  // Live sync own member profile & role
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;
    const unsub = onSnapshot(
      doc(db, 'members', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as MemberProfile;
          setProfile({ ...data, role: normalizeRole(data.role) });
        }
      },
      (err) => {
        console.error('Profile sync error:', err);
      },
    );
    return () => unsub();
  }, [authReady, uid, emailVerified]);

  // Live sync own moderation status (ban / timeout / warnings)
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;
    const unsub = onSnapshot(
      doc(db, 'memberModeration', uid),
      (snap) => {
        if (snap.exists()) {
          setModeration(snap.data() as MemberModeration);
        } else {
          setModeration(null);
        }
      },
      (err) => {
        console.error('Moderation sync error:', err);
      },
    );
    return () => unsub();
  }, [authReady, uid, emailVerified]);

  const isBootstrapOwner = Boolean(
    user?.emailVerified && user?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase(),
  );
  const isPresident = isBootstrapOwner || normalizeRole(profile?.role) === 'president';
  const isStaff = isBootstrapOwner || isStaffRole(profile?.role);
  const approvalStatus: ApprovalStatus = isBootstrapOwner || isStaff
    ? 'approved'
    : (profile?.approvalStatus ?? 'approved');
  const isApproved = approvalStatus === 'approved';

  // Live sync dynamic app pages (only for approved members or staff)
  useEffect(() => {
    if (!authReady || !uid || !emailVerified || !isApproved) return;
    const q = query(
      collection(db, 'appPages'),
      where('kind', 'in', ['builtin', 'custom']),
      limit(40),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setAppPages(fallbackPages());
        } else {
          const list = snap.docs
            .map((d) => d.data() as AppPageConfig)
            .sort((a, b) => a.order - b.order);
          setAppPages(list);
        }
      },
      (err) => {
        console.error('Pages sync error:', err);
        setAppPages(fallbackPages());
      },
    );
    return () => unsub();
  }, [authReady, uid, emailVerified, isApproved]);

  // Live sync custom branding (logo, banner, app name)
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;
    const unsub = onSnapshot(
      doc(db, 'branding', 'main'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<AppBranding>;
          const next: AppBranding = {
            appName: data.appName || DEFAULT_BRANDING.appName,
            logoUrl: data.logoUrl || DEFAULT_BRANDING.logoUrl,
            bannerUrl: data.bannerUrl || DEFAULT_BRANDING.bannerUrl,
            updatedBy: data.updatedBy || 'system',
          };
          setBranding(next);
          try {
            localStorage.setItem(BRANDING_CACHE_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
        }
      },
      (err) => {
        console.error('Branding sync error:', err);
      },
    );
    return () => unsub();
  }, [authReady, uid, emailVerified]);

  // Reflect custom app name & logo in browser tab title and favicon
  useEffect(() => {
    document.title = branding.appName || DEFAULT_BRANDING.appName;
    if (branding.logoUrl) {
      const iconEl = document.querySelector<HTMLLinkElement>("link[rel='icon']");
      if (iconEl) iconEl.href = branding.logoUrl;
      const appleEl = document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
      if (appleEl) appleEl.href = branding.logoUrl;
    }
  }, [branding.appName, branding.logoUrl]);

  // Update clock only while user has an active timeout
  const timeoutUntilMs = moderation?.timeoutUntil ? moderation.timeoutUntil.toMillis() : 0;
  useEffect(() => {
    if (timeoutUntilMs <= Date.now()) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timeoutUntilMs]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('تم حظر نافذة تسجيل الدخول من المتصفح، يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجدداً.');
      } else {
        setAuthError('تعذر تسجيل الدخول حالياً. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutAccount = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const refreshProfile = useCallback((updated: Partial<MemberProfile>) => {
    setProfile((prev) => (prev ? { ...prev, ...updated } : prev));
  }, []);

  const isBanned = !isBootstrapOwner && Boolean(moderation?.isBanned);
  const isTimedOut = !isBootstrapOwner && timeoutUntilMs > nowMs;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        moderation,
        appPages,
        branding,
        authReady,
        authError,
        signingIn,
        isStaff,
        isPresident,
        isApproved,
        approvalStatus,
        isBanned,
        isTimedOut,
        timeoutUntilMs,
        signInWithGoogle,
        signOutAccount,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
