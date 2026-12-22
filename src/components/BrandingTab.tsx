import React, { useEffect, useState } from 'react';
import { ImagePlus, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { saveAppBranding } from '../lib/communityApi';
import { ASSETS } from '../lib/constants';
import { compressImageFile } from '../lib/imageUtils';
import { LIMITS } from '../lib/validation';
import { SafeImage } from './SafeImage';

interface BrandingTabProps {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export function BrandingTab({ onSuccess, onError }: BrandingTabProps) {
  const { profile, branding } = useAuth();
  const [appName, setAppName] = useState(branding.appName);
  const [logoUrl, setLogoUrl] = useState(branding.logoUrl);
  const [bannerUrl, setBannerUrl] = useState(branding.bannerUrl);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAppName(branding.appName);
    setLogoUrl(branding.logoUrl);
    setBannerUrl(branding.bannerUrl);
  }, [branding.appName, branding.logoUrl, branding.bannerUrl]);

  async function handleFileSelect(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'logo' | 'banner',
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessing(true);
    try {
      const compressed = await compressImageFile(
        file,
        kind === 'logo'
          ? { maxWidth: 320, maxHeight: 320, quality: 0.85 }
          : { maxWidth: 1280, maxHeight: 720, quality: 0.78 },
      );
      if (kind === 'logo') {
        if (compressed.length > LIMITS.logoUrl) {
          onError('حجم صورة الشعار كبير جداً، جرّب صورة أصغر.');
          return;
        }
        setLogoUrl(compressed);
      } else {
        if (compressed.length > LIMITS.bannerUrl) {
          onError('حجم صورة البانر كبير جداً، جرّب صورة أصغر.');
          return;
        }
        setBannerUrl(compressed);
      }
      onSuccess('تم تجهيز الصورة — اضغط «حفظ التغييرات» لتطبيقها للجميع.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر تحميل الصورة.');
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await saveAppBranding({
        appName,
        logoUrl,
        bannerUrl,
        actorUid: profile.uid,
      });
      onSuccess('تم حفظ الشعار والبانر وتحديث التطبيق لجميع الأعضاء.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSave(e)}
      className="rounded-2xl bg-[#130b24] border border-[#35225f] p-6 space-y-6"
    >
      <div>
        <h2 className="font-display text-lg font-bold text-[#f4efff]">
          تخصيص الشعار وصورة التطبيق
        </h2>
        <p className="text-xs text-[#9f8ccb] mt-1">
          ارفع صورة من جهازك أو هاتفك مباشرةً وسيتم تطبيقها فوراً في شاشة الدخول، الشريط العلوي، والصفحة الرئيسية.
        </p>
      </div>

      {/* App Name */}
      <label className="block space-y-1.5 max-w-md">
        <span className="text-xs font-medium text-[#d8b4fe]">اسم التطبيق</span>
        <input
          type="text"
          required
          maxLength={LIMITS.appName}
          value={appName}
          onChange={(e) => setAppName(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d0718] border border-[#322059] focus:border-[#a855f7] text-sm text-[#f4efff] outline-none"
          placeholder="مجتمع رسبكت للعراقيين"
        />
      </label>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Logo Picker */}
        <div className="rounded-xl bg-[#0e081c] border border-[#2a1a4c] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#f4efff]">
              شعار التطبيق (Logo)
            </h3>
            <button
              type="button"
              onClick={() => setLogoUrl(ASSETS.emblemCrest)}
              className="inline-flex items-center gap-1 text-xs text-[#b8a7dc] hover:text-[#f4efff]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>افتراضي</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-24 h-24 rounded-2xl overflow-hidden border border-[#4c3088] bg-[#120a24] shrink-0">
              <SafeImage
                src={logoUrl || ASSETS.emblemCrest}
                alt="معاينة الشعار"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex-1 space-y-2.5 min-w-0">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-xs font-bold cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4 shrink-0" />
                <span>{processing ? 'جاري التجهيز...' : 'اختيار صورة من الجهاز'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={processing}
                  onChange={(e) => void handleFileSelect(e, 'logo')}
                  className="hidden"
                />
              </label>

              <input
                type="url"
                value={logoUrl.startsWith('data:') ? '' : logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="أو الصق رابط صورة مباشر (https://...)"
                className="w-full px-3 py-2 rounded-lg bg-[#130b24] border border-[#322059] focus:border-[#a855f7] text-xs text-[#f4efff] placeholder:text-[#8b77b5] outline-none"
              />
            </div>
          </div>
        </div>

        {/* Banner Picker */}
        <div className="rounded-xl bg-[#0e081c] border border-[#2a1a4c] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#f4efff]">
              صورة الخلفية والبانر الرئيسي
            </h3>
            <button
              type="button"
              onClick={() => setBannerUrl(ASSETS.heroCity)}
              className="inline-flex items-center gap-1 text-xs text-[#b8a7dc] hover:text-[#f4efff]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>افتراضي</span>
            </button>
          </div>

          <div className="space-y-3">
            <div className="h-28 rounded-xl overflow-hidden border border-[#4c3088] bg-[#120a24]">
              <SafeImage
                src={bannerUrl || ASSETS.heroCity}
                alt="معاينة البانر"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#231442] hover:bg-[#321e5d] border border-[#4c3088] text-[#f4efff] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0">
                <ImagePlus className="w-4 h-4 text-[#d8b4fe] shrink-0" />
                <span>رفع بانر</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={processing}
                  onChange={(e) => void handleFileSelect(e, 'banner')}
                  className="hidden"
                />
              </label>

              <input
                type="url"
                value={bannerUrl.startsWith('data:') ? '' : bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="أو الصق رابط صورة مباشر (https://...)"
                className="flex-1 px-3 py-2 rounded-lg bg-[#130b24] border border-[#322059] focus:border-[#a855f7] text-xs text-[#f4efff] placeholder:text-[#8b77b5] outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving || processing}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] disabled:opacity-50 text-white text-sm font-bold transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}</span>
        </button>
      </div>
    </form>
  );
}
