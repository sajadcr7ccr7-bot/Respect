import React, { useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Clock, Hash, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { deleteChatMessage, sendChatMessage } from '../lib/communityApi';
import { CHANNELS, normalizeRole, ROLE_LABELS, type ChannelId } from '../lib/constants';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { ChatMessage } from '../lib/types';
import { formatRemainingAr, formatTimeAr, LIMITS } from '../lib/validation';
import { Avatar } from './Avatar';

export function ChatPage() {
  const { user, profile, moderation, authReady, isStaff, isTimedOut, timeoutUntilMs } = useAuth();
  const [activeChannel, setActiveChannel] = useState<ChannelId>('general');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;
    setLoading(true);
    setError(null);

    const path = 'chatMessages';
    const q = query(
      collection(db, path),
      where('channelId', '==', activeChannel),
      limit(80),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
          .sort((a, b) => {
            const ta = a.createdAt ? a.createdAt.toMillis() : Number.MAX_SAFE_INTEGER;
            const tb = b.createdAt ? b.createdAt.toMillis() : Number.MAX_SAFE_INTEGER;
            return ta - tb;
          });
        setMessages(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );

    return () => unsubscribe();
  }, [authReady, uid, activeChannel]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, activeChannel]);

  async function handleSend(e?: React.FormEvent) {
    e?.preventDefault();
    if (!profile || !draft.trim() || sending) return;
    const textToSend = draft.trim();
    setDraft('');
    setSending(true);
    setError(null);
    try {
      await sendChatMessage({
        channelId: activeChannel,
        text: textToSend,
        profile,
      });
    } catch {
      setDraft(textToSend);
      setError('تعذر إرسال الرسالة، يرجى المحاولة مجدداً.');
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteChatMessage(id);
    } catch {
      setError('لا يمكن حذف هذه الرسالة حالياً.');
    }
  }

  const currentChannel = CHANNELS.find((c) => c.id === activeChannel) ?? CHANNELS[0];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f4efff]">
          شات مجتمع رسبكت
        </h1>
        <p className="text-sm text-[#b8a7dc] mt-1">
          تواصل مباشرةً مع لاعبي سيرفر رسبكت في جميع قنوات المجتمع
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[#2d1d52] bg-[#130b24] overflow-hidden min-h-[600px] lg:h-[calc(100vh-230px)]">
        {/* Channels Sidebar */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-l border-[#281948] bg-[#10081f] p-3 sm:p-4 flex flex-col gap-2">
          <p className="text-xs font-medium text-[#9b88c7] px-2 pb-1">القنوات</p>
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {CHANNELS.map((ch) => {
              const active = ch.id === activeChannel;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChannel(ch.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-right ${
                    active
                      ? 'bg-[#2a174f] text-[#f4efff] border border-[#4c2e8a]'
                      : 'text-[#b8a7dc] hover:bg-[#1c1035] hover:text-[#f4efff] border border-transparent'
                  }`}
                >
                  <Hash className="w-4 h-4 shrink-0 text-[#c084fc]" />
                  <span>{ch.name}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Chat Stream & Composer */}
        <section className="lg:col-span-9 flex flex-col min-h-[480px] h-full">
          {/* Channel Header */}
          <div className="px-5 py-3.5 border-b border-[#281948] bg-[#160d2a] flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-[#c084fc] shrink-0" />
                <h2 className="font-display text-base font-bold text-[#f4efff] truncate">
                  {currentChannel.name}
                </h2>
              </div>
              <p className="text-xs text-[#9f8ccb] mt-0.5 truncate">
                {currentChannel.description}
              </p>
            </div>
            <span className="text-xs text-[#9f8ccb] tabular-nums whitespace-nowrap shrink-0">
              {messages.length} رسالة
            </span>
          </div>

          {/* Messages List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#21133e] animate-pulse shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-36 bg-[#21133e] rounded animate-pulse" />
                      <div className="h-4 w-2/3 bg-[#1a0f33] rounded animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center space-y-2 px-6">
                <p className="font-display text-lg font-bold text-[#f4efff]">
                  ابدأ المحادثة في {currentChannel.name}
                </p>
                <p className="text-sm text-[#9f8ccb] max-w-sm">
                  لا توجد رسائل في هذه القناة بعد. اكتب أول رسالة وشاركها مع لاعبي سيرفر رسبكت.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const canDelete = isStaff || msg.authorId === profile?.uid;
                const r = normalizeRole(msg.authorRole);
                const roleColor =
                  r === 'president'
                    ? 'text-[#f3e8ff]'
                    : r === 'vice_president'
                      ? 'text-[#e9d5ff]'
                      : r === 'moderator'
                        ? 'text-[#c084fc]'
                        : 'text-[#9b88c7]';

                return (
                  <div
                    key={msg.id}
                    className="group flex items-start gap-3 rounded-xl px-2.5 py-2 -mx-2.5 hover:bg-[#1a1031] transition-colors"
                  >
                    <Avatar src={msg.authorPhoto} name={msg.authorName} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                        <span className="font-display text-sm font-bold text-[#f4efff]">
                          {msg.characterName || msg.authorName}
                        </span>
                        <span className={`text-xs font-medium ${roleColor}`}>
                          {ROLE_LABELS[r]}
                        </span>
                        <span className="text-[#4a327b]" aria-hidden="true">·</span>
                        <span className="text-xs text-[#8b77b5] tabular-nums">
                          {formatTimeAr(msg.createdAt?.toDate()) || 'الآن'}
                        </span>
                      </div>
                      <p className="text-sm text-[#e4dbfa] leading-relaxed mt-1 break-words whitespace-pre-wrap">
                        {msg.text}
                      </p>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(msg.id)}
                        aria-label="حذف الرسالة"
                        className="opacity-70 lg:opacity-0 lg:group-hover:opacity-100 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#9b88c7] hover:text-[#fda4af] hover:bg-[#2a1230] transition-all shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Composer / Timeout Lock */}
          {isTimedOut ? (
            <div className="p-4 border-t border-[#5a2f24] bg-[#24131c] flex items-center gap-3 text-sm text-[#fde68a]">
              <Clock className="w-5 h-5 shrink-0" />
              <div className="space-y-0.5">
                <p className="font-bold">تم تقييد الإرسال مؤقتاً (تايم أوت)</p>
                <p className="text-xs text-[#f5d0fe]">
                  المتبقي: <span className="tabular-nums font-medium">{formatRemainingAr(timeoutUntilMs, Date.now())}</span>
                  {moderation?.timeoutReason ? ` · السبب: ${moderation.timeoutReason}` : ''}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSend(e)} className="p-4 border-t border-[#281948] bg-[#10081f] space-y-2">
              {error && <p className="text-xs text-[#fda4af]">{error}</p>}
              <div className="flex items-end gap-2.5">
                <textarea
                  rows={1}
                  maxLength={LIMITS.chatText}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder={`اكتب رسالة في ${currentChannel.name}...`}
                  className="flex-1 px-4 py-3 rounded-xl bg-[#180f2e] border border-[#35225f] focus:border-[#a855f7] text-sm text-[#f4efff] placeholder:text-[#8b77b5] outline-none resize-none max-h-32"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="إرسال الرسالة"
                  className="h-[46px] px-5 rounded-xl bg-[#9333ea] hover:bg-[#a855f7] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shrink-0"
                >
                  <Send className="w-4 h-4 rotate-180" />
                  <span className="hidden sm:inline">إرسال</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#8b77b5] px-1">
                <span>Enter للإرسال · Shift+Enter لسطر جديد</span>
                <span className="tabular-nums">
                  {draft.length}/{LIMITS.chatText}
                </span>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
