import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { updateOwnProfile } from '../lib/communityApi';
import { ROLE_LABELS } from '../lib/constants';
import { LIMITS } from '../lib/validation';
import { Avatar } from './Avatar';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export function ProfileModal({ open, onClose, onSaved }: ProfileModalProps) {
  const { profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [characterName, setCharacterName] = useState('');
  const [citizenId, setCitizenId] = useState('');
  const [discordTag, setDiscordTag] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && profile) {
      setDisplayName(profile.displayName);
      setCharacterName(profile.characterName);
      setCitizenId(profile.citizenId);
      setDiscordTag(profile.discordTag);
      setBio(profile.bio);
      setError(null);
    }
  }, [open, profile]);

  if (!open || !profile) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    if (!displayName.trim()) {
      setError('يرجى كتابة الاسم المعروض.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        displayName: displayName.trim(),
        photoURL: profile.photoURL,
        characterName: characterName.trim(),
        citizenId: citizenId.trim(),
        discordTag: discordTag.trim(),
        division: profile.division || 'مواطن',
        bio: bio.trim(),
      };
      await updateOwnProfile(profile.uid, payload);
      refreshProfile(payload);
      onSaved?.();
      onClose();
    } catch {
      setError('تعذر حفظ البيانات حالياً، يرجى المحاولة مجدداً.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07030e]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="max-w-lg w-full bg-[#130b24] border border-[#35225f] rounded-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#281948] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar src={profile.photoURL} name={profile.displayName} size="md" />
            <div>
              <h2 id="profile-modal-title" className="font-display text-lg font-bold text-[#f4efff]">
                ملفك في سيرفر رسبكت
              </h2>
              <p className="text-xs text-[#b8a7dc]">
                {ROLE_LABELS[profile.role]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#b8a7dc] hover:text-[#f4efff] hover:bg-[#231542] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="text-sm text-[#fecdd3] bg-[#3b1236] border border-[#7c2d6e] rounded-lg px-4 py-2.5">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#d8b4fe]">الاسم المعروض</span>
              <input
                type="text"
                required
                maxLength={LIMITS.displayName}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none"
                placeholder="اسمك في المجتمع"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#d8b4fe]">اسم الشخصية داخل السيرفر</span>
              <input
                type="text"
                maxLength={LIMITS.characterName}
                value={characterName}
                onChange={(e) => setCharacterName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none"
                placeholder="مثال: علي البغدادي"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#d8b4fe]">رقم المواطن (Citizen ID)</span>
              <input
                type="text"
                maxLength={LIMITS.citizenId}
                value={citizenId}
                onChange={(e) => setCitizenId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] font-mono tabular-nums outline-none"
                placeholder="مثال: RSP-1042"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#d8b4fe]">حساب الديسكورد</span>
              <input
                type="text"
                maxLength={LIMITS.discordTag}
                value={discordTag}
                onChange={(e) => setDiscordTag(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] font-mono outline-none"
                placeholder="username"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#d8b4fe]">نبذة مختصرة</span>
            <textarea
              rows={3}
              maxLength={LIMITS.bio}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none resize-none"
              placeholder="اكتب نبذة قصيرة عن شخصيتك أو نشاطك داخل سيرفر رسبكت..."
            />
          </label>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#b8a7dc] hover:text-[#f4efff] hover:bg-[#21133e] transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] disabled:opacity-60 text-white text-sm font-bold transition-colors"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
