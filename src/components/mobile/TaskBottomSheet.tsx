import { FormEvent, useEffect, useState } from 'react';
import { Calendar, Clock, Flag, Pin, X } from 'lucide-react';
import {
  BUCKET_META,
  Bucket,
  CreateTaskInput,
  Priority,
  Task,
} from '../../types';
import { getLocalDateKey } from '../../utils/date';

interface TaskBottomSheetProps {
  isOpen: boolean;
  editingTask: Task | null;
  defaultDueDate?: string | null;
  onClose: () => void;
  onCreate: (input: CreateTaskInput) => boolean;
  onUpdate: (id: string, patch: Partial<Task>) => void;
}

const PRIORITIES: { value: Priority; label: string; activeClass: string }[] = [
  {
    value: 'high',
    label: 'High',
    activeClass:
      'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  },
  {
    value: 'medium',
    label: 'Medium',
    activeClass:
      'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  {
    value: 'low',
    label: 'Low',
    activeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
];

const BUCKETS: Bucket[] = ['quick', 'personal', 'waiting'];

export function TaskBottomSheet({
  isOpen,
  editingTask,
  defaultDueDate = null,
  onClose,
  onCreate,
  onUpdate,
}: TaskBottomSheetProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState<string>('');
  const [dueTime, setDueTime] = useState<string>('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [bucket, setBucket] = useState<Bucket>('personal');
  const [isTop3, setIsTop3] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description || '');
      setDueDate(editingTask.dueDate || '');
      setDueTime(editingTask.dueTime || '');
      setPriority(editingTask.priority || (editingTask.isTop3 ? 'high' : 'medium'));
      setBucket(editingTask.bucket);
      setIsTop3(editingTask.isTop3);
    } else {
      setTitle('');
      setDescription('');
      setDueDate(defaultDueDate || '');
      setDueTime('');
      setPriority('medium');
      setBucket('personal');
      setIsTop3(false);
    }
  }, [defaultDueDate, editingTask, isOpen]);

  if (!isOpen) return null;

  const todayStr = getLocalDateKey();
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = getLocalDateKey(tomorrowDate);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingTask) {
      onUpdate(editingTask.id, {
        title: title.trim(),
        description: description.trim(),
        dueDate: dueDate || null,
        dueTime: dueTime || null,
        priority,
        bucket,
        isTop3,
      });
      onClose();
    } else {
      const ok = onCreate({
        title,
        description,
        dueDate: dueDate || null,
        dueTime: dueTime || null,
        priority,
        bucket,
        isTop3,
      });
      if (ok) onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 backdrop-blur-xs md:hidden"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingTask ? 'Edit task' : 'Add new task'}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-up max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:bg-zinc-900"
      >
        {/* Drag handle */}
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-200 dark:bg-zinc-700" />

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {editingTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to get done?"
              className="w-full rounded-xl border border-zinc-200 bg-[#F7F8FC] px-3.5 py-3 text-[15px] font-medium text-zinc-900 placeholder-zinc-400 outline-none focus:border-indigo-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-indigo-500"
            />
          </div>

          {/* Description */}
          <div>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add notes or details (optional)"
              className="w-full resize-none rounded-xl border border-zinc-200 bg-[#F7F8FC] px-3.5 py-2.5 text-xs text-zinc-800 placeholder-zinc-400 outline-none focus:border-indigo-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:focus:border-indigo-500"
            />
          </div>

          {/* Due Date & Time */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                <Calendar className="h-3.5 w-3.5" />
                Due Date &amp; Time
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDueDate(todayStr)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    dueDate === todayStr
                      ? 'bg-indigo-600 text-white'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setDueDate(tomorrowStr)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    dueDate === tomorrowStr
                      ? 'bg-indigo-600 text-white'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  Tomorrow
                </button>
                {(dueDate || dueTime) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDueDate('');
                      setDueTime('');
                    }}
                    className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="relative flex items-center">
                <Calendar className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  aria-label="Due date"
                  className="w-full rounded-xl border border-zinc-200 bg-[#F7F8FC] py-2 pr-2.5 pl-8 text-xs text-zinc-800 outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                />
              </div>
              <div className="relative flex items-center">
                <Clock className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  aria-label="Due time"
                  className="w-full rounded-xl border border-zinc-200 bg-[#F7F8FC] py-2 pr-2.5 pl-8 text-xs text-zinc-800 outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                />
              </div>
            </div>
          </div>

          {/* Priority */}
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              <Flag className="h-3.5 w-3.5" />
              Priority
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((p) => {
                const active = priority === p.value;
                return (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition-all active:scale-95 ${
                      active
                        ? p.activeClass
                        : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category / Bucket */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Category
            </span>
            <div className="grid grid-cols-3 gap-2">
              {BUCKETS.map((b) => {
                const active = bucket === b;
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBucket(b)}
                    className={`rounded-xl border px-2 py-2 text-xs font-medium transition-all active:scale-95 ${
                      active
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                    }`}
                  >
                    {BUCKET_META[b].shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pin to Top 3 */}
          <button
            type="button"
            onClick={() => setIsTop3((prev) => !prev)}
            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-colors ${
              isTop3
                ? 'border-indigo-300 bg-indigo-50/70 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                : 'border-zinc-200 bg-[#F7F8FC] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Pin className={`h-3.5 w-3.5 ${isTop3 ? 'fill-current' : ''}`} />
              Pin to Top 3 Focus
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                isTop3
                  ? 'bg-indigo-600 text-white'
                  : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
              }`}
            >
              {isTop3 ? 'Pinned' : 'Off'}
            </span>
          </button>

          {/* Save */}
          <button
            type="submit"
            disabled={!title.trim()}
            className="w-full rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition-all hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {editingTask ? 'Save Changes' : 'Save Task'}
          </button>
        </form>
      </div>
    </div>
  );
}
