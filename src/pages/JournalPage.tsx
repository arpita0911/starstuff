// Cosmic Journal: one discovery card at a time, newest first. Swipe (touch/pen/mouse), arrow
// buttons or the keyboard move between cards; only the current card and its two neighbours are
// rendered, so hundreds of entries stay light. A date filter shows discoveries made on one IST
// date (the recorded discovery date, not the assignment date). Everything is derived offline from
// activity by the shared buildJournal (one entry per question, only for completed challenges).
import { BookOpen, CalendarDays, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { isDateKey } from '@domain/dates.ts';
import { buildJournal, searchJournal, type JournalEntry } from '@domain/statistics.ts';
import { TOPIC_LABELS, type DateKey, type Topic } from '@domain/types.ts';
import { Dialog } from '@/components/Dialog.tsx';
import { EmptyState } from '@/components/EmptyState.tsx';
import { gameTitle } from '@/components/gameMeta.ts';
import { IconButton } from '@/components/IconButton.tsx';
import { TopicArt } from '@/components/TopicArt.tsx';
import { getAssignment } from '@/lib/db.ts';
import { formatLongDate, formatMonthYear, formatShortDateYear } from '@/lib/format.ts';
import { useApp } from '@/state/useApp.ts';

const topicLabel = (t: string): string => TOPIC_LABELS[t as Topic] ?? t;

export function JournalPage() {
  const { activity, today, launchDate } = useApp();
  const [params, setParams] = useSearchParams();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const requested = params.get('date');
  const date: DateKey | null = isDateKey(requested) ? requested : null;
  const entries = useMemo(() => buildJournal(activity), [activity]);
  const results = useMemo(() => {
    const byDate = date ? entries.filter((e) => e.discoveredOn === date) : entries;
    return searchJournal(byDate, deferred, topicLabel);
  }, [entries, date, deferred]);

  const setDate = (d: DateKey | null) => {
    const p = new URLSearchParams(params);
    if (d) p.set('date', d);
    else p.delete('date');
    setParams(p, { replace: true });
  };

  return (
    <div className="page-enter journal-page">
      <div className="page-title journal-head">
        <h1 tabIndex={-1}>Cosmic Journal</h1>
        {entries.length > 0 ? (
          <div className="journal-tools">
            <IconButton label="Search discoveries" aria-pressed={searchOpen} onClick={() => setSearchOpen((v) => !v)}>
              <Search size={19} strokeWidth={1.8} />
            </IconButton>
            <IconButton label="Browse by discovery date" onClick={() => setPickerOpen(true)}>
              <CalendarDays size={19} strokeWidth={1.8} />
            </IconButton>
          </div>
        ) : null}
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={24} strokeWidth={1.6} />}
          title="Your journal is empty"
          action={
            <Link className="btn btn-secondary" to="/today">
              Go to today
            </Link>
          }
        >
          Complete your first game to start your journal.
        </EmptyState>
      ) : (
        <>
          {searchOpen ? (
            <div className="search" role="search">
              <Search size={17} strokeWidth={1.8} aria-hidden="true" />
              <label htmlFor="journal-search" className="visually-hidden">
                Search discoveries
              </label>
              <input
                id="journal-search"
                className="input"
                type="search"
                placeholder="Search discoveries"
                autoComplete="off"
                enterKeyHint="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query ? (
                <IconButton label="Clear search" onClick={() => setQuery('')}>
                  <X size={17} strokeWidth={1.8} />
                </IconButton>
              ) : null}
            </div>
          ) : null}
          {date ? (
            <div className="filter-bar" role="status">
              <CalendarDays size={15} strokeWidth={1.8} aria-hidden="true" />
              <span>
                Discovered <strong>{formatLongDate(date)}</strong>
              </span>
              <button type="button" className="filter-clear" onClick={() => setDate(null)}>
                <X size={14} strokeWidth={2} aria-hidden="true" />
                Show all
              </button>
            </div>
          ) : null}
          {results.length === 0 ? (
            <EmptyState
              icon={<Search size={24} strokeWidth={1.6} />}
              title={date && !deferred.trim() ? 'No discoveries on this date' : 'No matching discoveries'}
              action={
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setQuery('');
                    setDate(null);
                  }}
                >
                  Show all discoveries
                </button>
              }
            >
              {date && !deferred.trim() ? 'Pick another day, or browse everything you’ve discovered.' : undefined}
            </EmptyState>
          ) : (
            <JournalCarousel key={`${date ?? 'all'}|${deferred}`} entries={results} />
          )}
        </>
      )}

      <Dialog open={pickerOpen} onClose={() => setPickerOpen(false)} title="Browse by date" className="date-dialog">
        <DiscoveryPicker
          entries={entries}
          today={today}
          first={launchDate}
          selected={date}
          onPick={(d) => {
            setPickerOpen(false);
            setDate(d);
          }}
        />
      </Dialog>
    </div>
  );
}

// ---------------------------------------------------------------- carousel
const GAP = 16;

function JournalCarousel({ entries }: { entries: JournalEntry[] }) {
  const [index, setIndex] = useState(0);
  const [offset, setOffset] = useState(0);
  const [animating, setAnimating] = useState(false);
  const pending = useRef(0);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number; axis: 'x' | 'y' | null; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const total = entries.length;
  const i = Math.min(index, total - 1);

  const go = useCallback(
    (dir: 1 | -1) => {
      if (animating) return;
      const target = i + dir;
      if (target < 0 || target >= total) {
        setOffset(0);
        return;
      }
      const w = viewport.current?.offsetWidth ?? 320;
      pending.current = dir;
      setAnimating(true);
      setOffset(-dir * (w + GAP));
    },
    [animating, i, total],
  );

  const settle = () => {
    if (!animating) return;
    const dir = pending.current;
    pending.current = 0;
    setAnimating(false);
    setOffset(0);
    if (dir) setIndex((n) => Math.min(Math.max(n + dir, 0), total - 1));
  };

  // Keyboard: Left/Right arrows, unless typing or a dialog is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open]')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  // Horizontal swipe only; vertical movement is left to the page scroll (touch-action: pan-y).
  const onDown = (e: RPointerEvent) => {
    if (animating || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, axis: null, moved: false };
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.axis) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        d.axis = 'x';
        viewport.current?.setPointerCapture(e.pointerId);
      } else if (Math.abs(dy) > 8) d.axis = 'y';
    }
    if (d.axis !== 'x') return;
    d.moved = true;
    const atEdge = (dx > 0 && i === 0) || (dx < 0 && i === total - 1);
    setOffset(atEdge ? dx * 0.3 : dx);
  };
  const onUp = (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.axis !== 'x') return;
    suppressClick.current = d.moved;
    const dx = e.clientX - d.x;
    const w = viewport.current?.offsetWidth ?? 320;
    if (dx < -w * 0.18 && i < total - 1) go(1);
    else if (dx > w * 0.18 && i > 0) go(-1);
    else {
      setAnimating(true);
      pending.current = 0;
      setOffset(0);
      setTimeout(() => setAnimating(false), 300);
    }
  };

  const slots = [-1, 0, 1].map((k) => ({ k, entry: entries[i + k] })).filter((s) => s.entry);

  return (
    <section className="journal-carousel" aria-roledescription="carousel" aria-label="Discoveries">
      <div
        ref={viewport}
        className="carousel-viewport"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          drag.current = null;
          setOffset(0);
        }}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
          }
        }}
      >
        <div
          className={`carousel-track${animating ? ' animating' : ''}`}
          style={{ transform: `translate3d(${offset}px, 0, 0)` }}
          onTransitionEnd={(e) => {
            if (e.target === e.currentTarget) settle();
          }}
        >
          {slots.map(({ k, entry }) => (
            <div
              key={entry!.questionId}
              className={`carousel-slot${k === 0 ? ' current' : ''}`}
              style={k === 0 ? undefined : { left: `calc(${k * 100}% + ${k * GAP}px)` }}
              aria-hidden={k !== 0}
              inert={k !== 0}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + k + 1} of ${total}`}
            >
              <DiscoveryCard entry={entry!} active={k === 0} />
            </div>
          ))}
        </div>
      </div>
      <div className="carousel-controls">
        <IconButton label="Previous discovery" disabled={i === 0 || animating} onClick={() => go(-1)}>
          <ChevronLeft size={22} strokeWidth={1.8} />
        </IconButton>
        <p className="carousel-pos tabular" aria-live="polite">
          {i + 1} of {total}
        </p>
        <IconButton label="Next discovery" disabled={i >= total - 1 || animating} onClick={() => go(1)}>
          <ChevronRight size={22} strokeWidth={1.8} />
        </IconButton>
      </div>
    </section>
  );
}

const explanationCache = new Map<string, string | null>();

/** The challenge's explanation, when its assignment is stored on this device (offline-safe). */
function useExplanation(entry: JournalEntry, active: boolean): string | null {
  const { owner } = useApp();
  const key = `${owner?.ownerId}|${entry.date}|${entry.gameId}`;
  const [text, setText] = useState<string | null>(() => explanationCache.get(key) ?? null);
  useEffect(() => {
    if (!owner || !active || explanationCache.has(key)) return;
    let cancelled = false;
    void getAssignment(owner.ownerId, entry.date, entry.gameId)
      .then((stored) => {
        const q = stored?.assignment.question;
        const value = q && q.id === entry.questionId ? q.explanation : null;
        explanationCache.set(key, value);
        if (!cancelled) setText(value);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [owner, active, key, entry]);
  return text;
}

const VARIANTS = 4;
function variantOf(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % VARIANTS;
}

function DiscoveryCard({ entry, active }: { entry: JournalEntry; active: boolean }) {
  const explanation = useExplanation(entry, active);
  return (
    <article className={`discovery-card v${variantOf(entry.questionId)}`} data-topic={entry.topic}>
      <div className="discovery-art">
        <TopicArt topic={entry.topic} seed={entry.questionId} />
      </div>
      <div className="discovery-body">
        <p className="discovery-topic">{topicLabel(entry.topic)}</p>
        <h2 className="discovery-title">{entry.answerLabel}</h2>
        <p className="discovery-fact">{entry.fact}</p>
        {explanation ? (
          <div className="discovery-more">
            <p className="label">The answer explained</p>
            <p>{explanation}</p>
          </div>
        ) : null}
        <div className="discovery-foot">
          <span>
            Discovered {formatShortDateYear(entry.discoveredOn)} · {gameTitle(entry.gameId)}
          </span>
          <Link to={`/play/${entry.date}/${entry.gameId}`} state={{ from: '/journal' }} tabIndex={active ? undefined : -1}>
            View challenge
          </Link>
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------- date picker
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function shiftMonth(month: DateKey, delta: number): DateKey {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 10);
}

/** Compact month grid; days with discoveries (by IST discovery date) are marked with a dot. */
function DiscoveryPicker({ entries, today, first, selected, onPick }: { entries: JournalEntry[]; today: DateKey; first: DateKey | null; selected: DateKey | null; onPick: (d: DateKey | null) => void }) {
  const counts = useMemo(() => {
    const m = new Map<DateKey, number>();
    for (const e of entries) m.set(e.discoveredOn, (m.get(e.discoveredOn) ?? 0) + 1);
    return m;
  }, [entries]);
  const earliest = [first ?? today, ...counts.keys()].sort()[0]!;
  const minMonth = `${earliest.slice(0, 7)}-01`;
  const maxMonth = `${today.slice(0, 7)}-01`;
  const [month, setMonth] = useState<DateKey>(`${(selected ?? entries[0]?.discoveredOn ?? today).slice(0, 7)}-01`);
  const [y, m] = month.split('-').map(Number) as [number, number];
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;

  return (
    <div className="dialog-body date-picker">
      <div className="month-nav">
        <IconButton label="Previous month" disabled={month <= minMonth} onClick={() => setMonth(shiftMonth(month, -1))}>
          <ChevronLeft size={20} strokeWidth={1.8} />
        </IconButton>
        <h3 aria-live="polite">{formatMonthYear(month)}</h3>
        <IconButton label="Next month" disabled={month >= maxMonth} onClick={() => setMonth(shiftMonth(month, 1))}>
          <ChevronRight size={20} strokeWidth={1.8} />
        </IconButton>
      </div>
      <div className="picker-grid" role="grid" aria-label={formatMonthYear(month)}>
        {WEEKDAYS.map((d, k) => (
          <span key={k} className="dow" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, k) => (
          <span key={`b${k}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, k) => {
          const d = `${month.slice(0, 8)}${String(k + 1).padStart(2, '0')}`;
          const n = counts.get(d) ?? 0;
          const future = d > today;
          return (
            <button
              key={d}
              type="button"
              className={`picker-day${n ? ' has' : ''}${d === selected ? ' sel' : ''}${d === today ? ' today' : ''}`}
              disabled={future}
              aria-pressed={d === selected}
              aria-label={`${formatLongDate(d)}, ${n === 0 ? 'no discoveries' : n === 1 ? '1 discovery' : `${n} discoveries`}`}
              onClick={() => onPick(d)}
            >
              {k + 1}
            </button>
          );
        })}
      </div>
      <p className="picker-note">
        <i aria-hidden="true" /> Days with discoveries
      </p>
      {selected ? (
        <button type="button" className="btn btn-secondary btn-block" onClick={() => onPick(null)}>
          Show all discoveries
        </button>
      ) : null}
    </div>
  );
}
