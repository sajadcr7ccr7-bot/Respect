import React, { useMemo, useState } from 'react';
import {
  Car,
  Crown,
  Flame,
  Gamepad2,
  RotateCcw,
  Shield,
  Star,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  IRAQI_TRIVIA_QUESTIONS,
  RESPECT_TRIVIA_QUESTIONS,
  type MiniGameKind,
  type QuizQuestion,
} from '../lib/readyActivities';

interface MiniGameModalProps {
  title: string;
  gameKind: MiniGameKind;
  onClose: () => void;
}

export function MiniGameModal({ title, gameKind, onClose }: MiniGameModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#07030e]/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-w-lg w-full bg-[#130b24] border border-[#3d266e] rounded-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#281948] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Gamepad2 className="w-5 h-5 text-[#c084fc] shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-bold text-[#f4efff] truncate">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#b8a7dc] hover:bg-[#231542] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {gameKind === 'trivia_iraqi' && (
            <QuizGame questions={IRAQI_TRIVIA_QUESTIONS} />
          )}
          {gameKind === 'trivia_respect' && (
            <QuizGame questions={RESPECT_TRIVIA_QUESTIONS} />
          )}
          {gameKind === 'memory' && <MemoryGame />}
          {gameKind === 'guess_number' && <GuessNumberGame />}
          {gameKind === 'xo' && <TicTacToeGame />}
        </div>
      </div>
    </div>
  );
}

function QuizGame({ questions }: { questions: QuizQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const current = questions[index];

  function chooseOption(optIdx: number) {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === current.correctIndex) {
      setScore((s) => s + 1);
    }
  }

  function nextQuestion() {
    if (index + 1 >= questions.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  }

  function restart() {
    setIndex(0);
    setScore(0);
    setSelected(null);
    setDone(false);
  }

  if (done) {
    return (
      <div className="text-center py-6 space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#221440] border border-[#5b38a3] flex items-center justify-center">
          <Trophy className="w-8 h-8 text-[#d8b4fe]" />
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-2xl font-extrabold text-[#f4efff]">
            انتهت الجولة!
          </h3>
          <p className="text-sm text-[#c7b5ea] tabular-nums">
            نتيجتك: {score} من {questions.length}
          </p>
        </div>
        <button
          type="button"
          onClick={restart}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>العب مرة ثانية</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs text-[#b8a7dc] tabular-nums">
        <span>السؤال {index + 1} من {questions.length}</span>
        <span className="text-[#d8b4fe] font-bold">النقاط: {score}</span>
      </div>

      <h3 className="font-display text-lg font-bold text-[#f4efff] leading-relaxed">
        {current.question}
      </h3>

      <div className="space-y-2.5">
        {current.options.map((opt, i) => {
          let cls = 'bg-[#1a0f33] hover:bg-[#26164a] border-[#35225f] text-[#f4efff]';
          if (selected !== null) {
            if (i === current.correctIndex) {
              cls = 'bg-[#2a174f] border-[#a855f7] text-white font-bold';
            } else if (i === selected) {
              cls = 'bg-[#3b1236] border-[#7c2d6e] text-[#fda4af]';
            } else {
              cls = 'bg-[#140c26] border-[#281948] text-[#8b77b5]';
            }
          }
          return (
            <button
              key={opt}
              type="button"
              onClick={() => chooseOption(i)}
              className={`w-full text-right px-4 py-3 rounded-xl border text-sm transition-colors ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="flex items-center justify-between pt-2">
          <span className={`text-xs font-bold ${selected === current.correctIndex ? 'text-[#d8b4fe]' : 'text-[#fda4af]'}`}>
            {selected === current.correctIndex ? 'إجابة صحيحة!' : 'إجابة غير صحيحة'}
          </span>
          <button
            type="button"
            onClick={nextQuestion}
            className="px-5 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold"
          >
            {index + 1 >= questions.length ? 'عرض النتيجة' : 'السؤال التالي'}
          </button>
        </div>
      )}
    </div>
  );
}

const MEMORY_ICON_POOL = [
  { id: 'crown', Icon: Crown },
  { id: 'car', Icon: Car },
  { id: 'flame', Icon: Flame },
  { id: 'shield', Icon: Shield },
  { id: 'star', Icon: Star },
  { id: 'zap', Icon: Zap },
];

interface MemoryCard {
  uid: string;
  pairId: string;
  matched: boolean;
}

function createShuffledDeck(): MemoryCard[] {
  const doubled = MEMORY_ICON_POOL.flatMap((item) => [
    { uid: `${item.id}-a`, pairId: item.id, matched: false },
    { uid: `${item.id}-b`, pairId: item.id, matched: false },
  ]);
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

function MemoryGame() {
  const [deck, setDeck] = useState<MemoryCard[]>(createShuffledDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const allMatched = deck.every((c) => c.matched);

  function handleFlip(idx: number) {
    if (locked || flipped.includes(idx) || deck[idx].matched) return;
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      if (deck[a].pairId === deck[b].pairId) {
        setDeck((prev) =>
          prev.map((card, i) => (i === a || i === b ? { ...card, matched: true } : card)),
        );
        setFlipped([]);
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 700);
      }
    }
  }

  function restart() {
    setDeck(createShuffledDeck());
    setFlipped([]);
    setMoves(0);
    setLocked(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-[#b8a7dc] tabular-nums">
        <span>المحاولات: {moves}</span>
        <button
          type="button"
          onClick={restart}
          className="inline-flex items-center gap-1.5 text-[#d8b4fe] hover:text-white font-medium"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>إعادة الترتيب</span>
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {deck.map((card, idx) => {
          const isOpen = card.matched || flipped.includes(idx);
          const iconDef = MEMORY_ICON_POOL.find((item) => item.id === card.pairId);
          const IconComp = iconDef?.Icon ?? Star;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(idx)}
              className={`aspect-square rounded-xl border flex items-center justify-center transition-all ${
                card.matched
                  ? 'bg-[#2a174f] border-[#a855f7] text-[#f4efff]'
                  : isOpen
                    ? 'bg-[#221440] border-[#6b42bd] text-[#d8b4fe]'
                    : 'bg-[#180f2e] hover:bg-[#231542] border-[#35225f] text-[#4c3088]'
              }`}
              aria-label="بطاقة ذاكرة"
            >
              {isOpen ? <IconComp className="w-7 h-7" /> : <Star className="w-5 h-5 opacity-40" />}
            </button>
          );
        })}
      </div>

      {allMatched && (
        <div className="rounded-xl bg-[#221440] border border-[#5b38a3] p-4 text-center space-y-2">
          <p className="font-display text-lg font-bold text-[#f4efff]">
            أحسنت! طابقت جميع الأزواج بـ {moves} محاولة
          </p>
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-xs font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>جولة جديدة</span>
          </button>
        </div>
      )}
    </div>
  );
}

function GuessNumberGame() {
  const [target, setTarget] = useState(() => Math.floor(Math.random() * 100) + 1);
  const [input, setInput] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [hint, setHint] = useState('اختر رقم من 1 إلى 100 وحاول تعرف الرقم السري.');
  const [won, setWon] = useState(false);

  function handleGuess(e: React.FormEvent) {
    e.preventDefault();
    if (won) return;
    const num = Number(input);
    if (!Number.isInteger(num) || num < 1 || num > 100) {
      setHint('يرجى إدخال رقم صحيح بين 1 و100.');
      return;
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setInput('');
    if (num === target) {
      setWon(true);
      setHint(`ممتاز! الرقم السري هو ${target} وعرفته بـ ${nextAttempts} محاولة.`);
    } else if (num < target) {
      setHint(`الرقم السري أعلى من ${num}.`);
    } else {
      setHint(`الرقم السري أقل من ${num}.`);
    }
  }

  function restart() {
    setTarget(Math.floor(Math.random() * 100) + 1);
    setInput('');
    setAttempts(0);
    setHint('اختر رقم من 1 إلى 100 وحاول تعرف الرقم السري.');
    setWon(false);
  }

  return (
    <div className="space-y-5 text-center">
      <div className="rounded-xl bg-[#180f2e] border border-[#35225f] p-5 space-y-2">
        <p className="text-xs text-[#b8a7dc] tabular-nums">المحاولات: {attempts}</p>
        <p className={`text-sm font-bold ${won ? 'text-[#e9d5ff]' : 'text-[#c084fc]'}`}>
          {hint}
        </p>
      </div>

      {!won ? (
        <form onSubmit={handleGuess} className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={100}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="اكتب رقمك..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#0d0718] border border-[#35225f] focus:border-[#a855f7] text-center text-base font-mono text-[#f4efff] outline-none"
          />
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold whitespace-nowrap"
          >
            جرّب
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={restart}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold"
        >
          <RotateCcw className="w-4 h-4" />
          <span>رقم سري جديد</span>
        </button>
      )}
    </div>
  );
}

type Cell = 'X' | 'O' | null;

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: Cell[]): Cell {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}

function pickBotMove(board: Cell[]): number {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return -1;

  for (const mark of ['O', 'X'] as const) {
    for (const idx of empty) {
      const copy = [...board];
      copy[idx] = mark;
      if (checkWinner(copy) === mark) return idx;
    }
  }
  if (empty.includes(4)) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}

function TicTacToeGame() {
  const [board, setBoard] = useState<Cell[]>(() => Array<Cell>(9).fill(null));
  const [wins, setWins] = useState(0);

  const winner = useMemo(() => checkWinner(board), [board]);
  const isDraw = !winner && board.every(Boolean);

  function handleCellClick(idx: number) {
    if (winner || isDraw || board[idx]) return;
    const afterPlayer = [...board];
    afterPlayer[idx] = 'X';
    const playerWon = checkWinner(afterPlayer);
    if (playerWon === 'X') {
      setBoard(afterPlayer);
      setWins((w) => w + 1);
      return;
    }
    const botIdx = pickBotMove(afterPlayer);
    if (botIdx >= 0) {
      afterPlayer[botIdx] = 'O';
    }
    setBoard(afterPlayer);
  }

  function restart() {
    setBoard(Array<Cell>(9).fill(null));
  }

  return (
    <div className="space-y-4 text-center">
      <div className="flex items-center justify-between text-xs text-[#b8a7dc] tabular-nums">
        <span>أنت: X · المنافس: O</span>
        <span className="text-[#d8b4fe] font-bold">انتصاراتك: {wins}</span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
        {board.map((cell, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleCellClick(idx)}
            className="aspect-square rounded-xl bg-[#180f2e] hover:bg-[#241645] border border-[#3a2568] font-display text-3xl font-extrabold flex items-center justify-center transition-colors"
          >
            <span className={cell === 'X' ? 'text-[#e9d5ff]' : 'text-[#a855f7]'}>
              {cell ?? ''}
            </span>
          </button>
        ))}
      </div>

      {(winner || isDraw) && (
        <div className="space-y-3 pt-1">
          <p className="font-display text-lg font-bold text-[#f4efff]">
            {winner === 'X' ? 'فزت بالجولة!' : winner === 'O' ? 'فاز المنافس هذه المرة' : 'تعادل!'}
          </p>
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-bold"
          >
            <RotateCcw className="w-4 h-4" />
            <span>جولة جديدة</span>
          </button>
        </div>
      )}
    </div>
  );
}
