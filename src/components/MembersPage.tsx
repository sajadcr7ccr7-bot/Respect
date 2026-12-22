import { useCallback, useEffect, useState } from 'react';
import { Pencil, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchMembers } from '../lib/communityApi';
import { isStaffRole, ROLE_LABELS, ROLE_WEIGHT } from '../lib/constants';
import type { MemberProfile } from '../lib/types';
import { formatDateAr } from '../lib/validation';
import { Avatar } from './Avatar';

interface MembersPageProps {
  onOpenProfile: () => void;
}

type MemberGroupFilter = 'الكل' | 'الأعضاء' | 'أعضاء الإدارة';

const FILTER_TABS: MemberGroupFilter[] = ['الكل', 'الأعضاء', 'أعضاء الإدارة'];

export function MembersPage({ onOpenProfile }: MembersPageProps) {
  const { profile } = useAuth();
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<MemberGroupFilter>('الكل');

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchMembers(100);
      const approved = list.filter((m) => (m.approvalStatus ?? 'approved') === 'approved');
      approved.sort((a, b) => ROLE_WEIGHT[a.role] - ROLE_WEIGHT[b.role]);
      setMembers(approved);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers, profile?.updatedAt, profile?.characterName]);

  const staffCount = members.filter((m) => isStaffRole(m.role)).length;
  const regularCount = members.length - staffCount;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = members.filter((m) => {
    const memberIsStaff = isStaffRole(m.role);
    if (activeFilter === 'الأعضاء' && memberIsStaff) return false;
    if (activeFilter === 'أعضاء الإدارة' && !memberIsStaff) return false;
    if (!normalizedQuery) return true;
    return (
      m.displayName.toLowerCase().includes(normalizedQuery) ||
      m.characterName.toLowerCase().includes(normalizedQuery) ||
      m.citizenId.toLowerCase().includes(normalizedQuery) ||
      m.discordTag.toLowerCase().includes(normalizedQuery)
    );
  });

  function getTabCount(tab: MemberGroupFilter): number {
    if (tab === 'الأعضاء') return regularCount;
    if (tab === 'أعضاء الإدارة') return staffCount;
    return members.length;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f4efff]">
            أعضاء مجتمع رسبكت
          </h1>
          <p className="text-sm text-[#b8a7dc] mt-1 tabular-nums">
            {members.length} عضو · {regularCount} من الأعضاء و{staffCount} من الإدارة
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#221440] hover:bg-[#301c59] border border-[#452c7a] text-sm font-medium text-[#f4efff] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Pencil className="w-4 h-4" />
          <span>تعديل بيانات حسابي</span>
        </button>
      </div>

      {/* Search & Group Filter */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#9b88c7] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالاسم، الشخصية، أو رقم المواطن..."
            className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#130b24] border border-[#2d1d52] focus:border-[#a855f7] text-sm text-[#f4efff] placeholder:text-[#8b77b5] outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveFilter(tab)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-[#9333ea] text-white'
                    : 'bg-[#160d2a] text-[#b8a7dc] hover:bg-[#241645] hover:text-[#f4efff] border border-[#2d1d52]'
                }`}
              >
                {tab} ({getTabCount(tab)})
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-40 rounded-2xl bg-[#130b24] border border-[#261846] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#130b24] border border-[#2a1a4c] p-12 text-center space-y-2">
          <p className="font-display text-lg font-bold text-[#f4efff]">
            لم يتم العثور على أعضاء مطابقين
          </p>
          <p className="text-sm text-[#9f8ccb]">
            جرّب تغيير كلمة البحث أو التبديل بين الأعضاء وأعضاء الإدارة.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((member) => {
            const memberIsStaff = isStaffRole(member.role);
            return (
              <article
                key={member.uid}
                className={`rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors border ${
                  memberIsStaff
                    ? 'bg-gradient-to-br from-[#1d1038] to-[#130b24] border-[#4c3088] hover:border-[#6d46bd]'
                    : 'bg-[#130b24] border-[#2d1d52] hover:border-[#482f7d]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5">
                    <Avatar src={member.photoURL} name={member.displayName} size="lg" />
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-bold text-[#f4efff] truncate">
                        {member.characterName || member.displayName}
                      </h2>
                      <p className={`text-xs truncate ${memberIsStaff ? 'text-[#e9d5ff] font-medium' : 'text-[#c084fc]'}`}>
                        {memberIsStaff
                          ? `أعضاء الإدارة · ${ROLE_LABELS[member.role]}`
                          : 'عضو'}
                      </p>
                    </div>
                  </div>

                  {member.bio && (
                    <p className="text-xs sm:text-sm text-[#cfc0ed] leading-relaxed line-clamp-2">
                      {member.bio}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#241643] flex items-center justify-between gap-2 text-xs text-[#9b88c7]">
                  <span className="font-mono tabular-nums truncate">
                    {member.citizenId || 'عضو مجتمع رسبكت'}
                  </span>
                  <span className="whitespace-nowrap shrink-0">
                    {member.discordTag ? `@${member.discordTag}` : formatDateAr(member.createdAt?.toDate())}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
