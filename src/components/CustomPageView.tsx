import type { AppPageConfig } from '../lib/types';

interface CustomPageViewProps {
  page: AppPageConfig;
}

export function CustomPageView({ page }: CustomPageViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f4efff]">
          {page.title}
        </h1>
        <p className="text-xs text-[#a894d2] mt-1">صفحة مضافة من إدارة مجتمع رسبكت</p>
      </div>

      <article className="rounded-2xl bg-[#130b24] border border-[#2d1d52] p-6 sm:p-8">
        {page.content ? (
          <div className="text-sm sm:text-base text-[#e4dbfa] leading-8 whitespace-pre-wrap">
            {page.content}
          </div>
        ) : (
          <p className="text-sm text-[#9f8ccb]">لا يوجد محتوى في هذه الصفحة حالياً.</p>
        )}
      </article>
    </div>
  );
}
