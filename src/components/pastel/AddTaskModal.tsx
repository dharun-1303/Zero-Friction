import { FormEvent, useEffect, useState } from 'react';
import { Calendar, Clock, Pin, X } from 'lucide-react';
import { BUCKET_META, Bucket, CreateTaskInput, Priority } from '../../types';
import { getLocalDateKey } from '../../utils/date';

interface AddTaskModalProps {
  isOpen: boolean;
  prefillTitle?: string;
  defaultDueDate?: string | null;
  onClose: () => void;
  onCreate: (input: CreateTaskInput) => boolean;
}

const BUCKETS: Bucket[] = ['quick', 'personal', 'waiting'];
const PRIORITIES: { value: Priority; label: string; active: string }[] = [
  { value: 'high', label: 'High', active: 'bg-[#FF9F43] text-[#1E2022]' },
  { value: 'medium', label: 'Medium', active: 'bg-[#E09EFF] text-[#1E2022]' },
  { value: 'low', label: 'Low', active: 'bg-[#9BB8FF] text-[#1E2022]' },
];

export function AddTaskModal({
  isOpen,
  prefillTitle = '',
  defaultDueDate = null,
  onClose,
  onCreate,
}: AddTaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [bucket, setBucket] = useState<Bucket>('personal');
  const [isTop3, setIsTop3] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(prefillTitle);
    setDescription('');
    setDueDate(defaultDueDate || getLocalDateKey());
    setDueTime('');
    setTimeSlot('');
    setPriority('medium');
    setBucket('personal');
    setIsTop3(false);
  }, [defaultDueDate, isOpen, prefillTitle]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const ok = onCreate({
      title,
      description,
      dueDate: dueDate || null,
      dueTime: dueTime || null,
      timeSlot: timeSlot.trim() || null,
      priority,
      bucket,
      isTop3,
    });
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1E2022]/40 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="New task"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-up max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:pb-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-200 sm:hidden" />

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1E2022]">New Task</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-[#F5F6F8] hover:text-[#1E2022]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title… (supports !1, #quick, @wait)"
            className="w-full rounded-2xl bg-[#F5F6F8] px-4 py-3 text-sm font-semibold text-[#1E2022] placeholder-zinc-400 outline-none focus:ring-2 focus:ring-[#1E2022]/15"
          />

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description or notes (optional)"
            className="w-full resize-none rounded-2xl bg-[#F5F6F8] px-4 py-2.5 text-xs text-[#1E2022] placeholder-zinc-400 outline-none focus:ring-2 focus:ring-[#1E2022]/15"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <div className="relative flex items-center">
              <Calendar className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                aria-label="Due date"
                className="w-full rounded-2xl bg-[#F5F6F8] py-2.5 pr-3 pl-9 text-xs font-medium text-[#1E2022] outline-none"
              />
            </div>

            <div className="relative flex items-center">
              <Clock className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                aria-label="Reminder time"
                className="w-full rounded-2xl bg-[#F5F6F8] py-2.5 pr-3 pl-9 text-xs font-medium text-[#1E2022] outline-none"
              />
            </div>
          </div>

          <input
            type="text"
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value)}
            placeholder="Time window (optional, e.g. 10 am to 11 am)"
            aria-label="Time window"
            className="w-full rounded-2xl bg-[#F5F6F8] px-4 py-2.5 text-xs font-medium text-[#1E2022] placeholder-zinc-400 outline-none"
          />

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-zinc-500">Priority</span>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPriority(p.value)}
                  className={`rounded-2xl py-2 text-xs font-bold transition-all active:scale-95 ${
                    priority === p.value
                      ? p.active
                      : 'bg-[#F5F6F8] text-zinc-500'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-zinc-500">Category</span>
            <div className="grid grid-cols-3 gap-2">
              {BUCKETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBucket(b)}
                  className={`rounded-2xl px-2 py-2 text-xs font-bold transition-all active:scale-95 ${
                    bucket === b
                      ? 'bg-[#1E2022] text-white'
                      : 'bg-[#F5F6F8] text-zinc-600'
                  }`}
                >
                  {BUCKET_META[b].shortLabel}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsTop3((prev) => !prev)}
            className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-xs font-bold transition-colors ${
              isTop3
                ? 'bg-[#FF9F43]/25 text-[#b85e00]'
                : 'bg-[#F5F6F8] text-zinc-600'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Pin className={`h-3.5 w-3.5 ${isTop3 ? 'fill-current' : ''}`} />
              Pin to High Priorities (Top 3)
            </span>
            <span>{isTop3 ? 'On' : 'Off'}</span>
          </button>

          <button
            type="submit"
            disabled={!title.trim()}
            className="w-full rounded-full bg-[#1E2022] py-3.5 text-sm font-bold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-40"
          >
            Save Task
          </button>
        </form>
      </div>
    </div>
  );
}
