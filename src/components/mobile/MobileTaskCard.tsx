import { useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  MoreHorizontal,
  Pencil,
  Pin,
  Trash2,
} from 'lucide-react';
import { BUCKET_META, Priority, Task } from '../../types';
import { formatDaysAgoBadge, getLocalDateKey } from '../../utils/date';

interface MobileTaskCardProps {
  task: Task;
  onToggleComplete: (id: string) => void;
  onToggleTop3: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

const PRIORITY_STYLE: Record<
  Priority,
  { label: string; badge: string; ring: string }
> = {
  high: {
    label: 'High',
    badge: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300',
    ring: 'border-rose-400 dark:border-rose-500',
  },
  medium: {
    label: 'Medium',
    badge: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300',
    ring: 'border-amber-400 dark:border-amber-500',
  },
  low: {
    label: 'Low',
    badge:
      'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300',
    ring: 'border-emerald-400 dark:border-emerald-500',
  },
};

function formatDueLabel(dueDate?: string | null, dueTime?: string | null): string | null {
  if (!dueDate && !dueTime) return null;
  const today = getLocalDateKey();
  let datePart = '';
  if (dueDate) {
    if (dueDate === today) {
      datePart = 'Today';
    } else {
      const [y, m, d] = dueDate.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      datePart = dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }
  }
  if (dueTime) {
    const [hh, mm] = dueTime.split(':').map(Number);
    const dt = new Date();
    dt.setHours(hh || 0, mm || 0, 0, 0);
    const timePart = dt.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
    return datePart ? `${datePart} · ${timePart}` : timePart;
  }
  return datePart;
}

export function MobileTaskCard({
  task,
  onToggleComplete,
  onToggleTop3,
  onEdit,
  onDelete,
}: MobileTaskCardProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const baseOffsetRef = useRef(0);
  const directionRef = useRef<'none' | 'horizontal' | 'vertical'>('none');

  const priority: Priority = task.priority || (task.isTop3 ? 'high' : 'medium');
  const pStyle = PRIORITY_STYLE[priority];
  const dueLabel = formatDueLabel(task.dueDate, task.dueTime);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (menuOpen) return;
    const touch = e.touches[0];
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
    baseOffsetRef.current = offsetX;
    directionRef.current = 'none';
    setIsSwiping(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isSwiping) return;
    const touch = e.touches[0];
    const dx = touch.clientX - startXRef.current;
    const dy = touch.clientY - startYRef.current;

    if (directionRef.current === 'none') {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        directionRef.current =
          Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
      } else {
        return;
      }
    }

    if (directionRef.current === 'vertical') return;

    const next = Math.max(-124, Math.min(92, baseOffsetRef.current + dx));
    setOffsetX(next);
  };

  const handleTouchEnd = () => {
    if (!isSwiping) return;
    setIsSwiping(false);

    if (directionRef.current !== 'horizontal') {
      return;
    }

    if (offsetX >= 60) {
      onToggleComplete(task.id);
      setOffsetX(0);
    } else if (offsetX <= -56) {
      setOffsetX(-116);
    } else {
      setOffsetX(0);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Swipe-right backdrop (Complete) */}
      <div
        className={`absolute inset-y-0 left-0 flex w-28 items-center pl-4 transition-opacity ${
          offsetX > 12 ? 'opacity-100' : 'opacity-0'
        } bg-emerald-500 text-white`}
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Check className="h-4 w-4 stroke-[2.5]" />
          <span>{task.completed ? 'Undo' : 'Done'}</span>
        </div>
      </div>

      {/* Swipe-left actions (Edit / Delete) */}
      <div
        className={`absolute inset-y-0 right-0 flex items-center gap-1.5 pr-2 transition-opacity ${
          offsetX < -12 ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setOffsetX(0);
            onEdit(task);
          }}
          aria-label="Edit task"
          className="flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs active:scale-95"
        >
          <Pencil className="h-4 w-4" />
          <span className="mt-0.5 text-[10px] font-medium">Edit</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setOffsetX(0);
            onDelete(task.id);
          }}
          aria-label="Delete task"
          className="flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-rose-500 text-white shadow-xs active:scale-95"
        >
          <Trash2 className="h-4 w-4" />
          <span className="mt-0.5 text-[10px] font-medium">Delete</span>
        </button>
      </div>

      {/* Foreground Card */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={() => {
          if (offsetX !== 0) setOffsetX(0);
        }}
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: isSwiping
            ? 'none'
            : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative rounded-2xl border p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-colors ${
          task.completed
            ? 'border-zinc-200/60 bg-white/75 dark:border-zinc-800/70 dark:bg-zinc-900/60'
            : 'border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900'
        }`}
      >
        <div className="flex items-start gap-3">
          {/* Touch-friendly completion checkbox */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleComplete(task.id);
            }}
            aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full p-0.5 active:scale-90"
          >
            <span
              className={`flex h-5.5 w-5.5 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                task.completed
                  ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                  : `${pStyle.ring} bg-transparent`
              }`}
            >
              {task.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </span>
          </button>

          {/* Content */}
          <div
            className="min-w-0 flex-1"
            onClick={(e) => {
              if (offsetX === 0) {
                e.stopPropagation();
                onEdit(task);
              }
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <p
                className={`text-[15px] leading-snug font-medium break-words transition-colors ${
                  task.completed
                    ? 'text-zinc-400 line-through dark:text-zinc-500'
                    : 'text-zinc-900 dark:text-zinc-100'
                }`}
              >
                {task.title}
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((prev) => !prev);
                }}
                aria-label="Task options"
                className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>

            {task.description && (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {task.description}
              </p>
            )}

            {/* Metadata pills */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${pStyle.badge}`}
              >
                {pStyle.label}
              </span>

              <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {BUCKET_META[task.bucket].shortLabel}
              </span>

              {task.isTop3 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                  <Pin className="h-2.5 w-2.5 fill-current" />
                  Top 3
                </span>
              )}

              {dueLabel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  <Calendar className="h-2.5 w-2.5" />
                  {dueLabel}
                </span>
              )}

              {task.bucket === 'waiting' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                  <Clock className="h-2.5 w-2.5" />
                  {formatDaysAgoBadge(task.createdAt)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Inline More Options Menu */}
        {menuOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-3 flex items-center justify-end gap-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800"
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onToggleTop3(task.id);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-700 active:scale-95 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <Pin className="h-3.5 w-3.5" />
              {task.isTop3 ? 'Unpin' : 'Pin Top 3'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onEdit(task);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 active:scale-95 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onDelete(task.id);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-600 active:scale-95 dark:bg-rose-950/50 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
