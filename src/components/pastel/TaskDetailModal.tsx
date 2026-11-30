import { FormEvent, useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Clock,
  Pencil,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  BUCKET_META,
  Bucket,
  Priority,
  Subtask,
  Task,
  TaskStatus,
} from '../../types';
import {
  computeReminderTime,
  formatReminderBadge,
  formatTimeSlot,
  getLocalDateKey,
  parseTimeSlot,
} from '../../utils/date';
import { ReminderTimingFields } from './ReminderTimingFields';

interface TaskDetailModalProps {
  task: Task | null;
  onClose: () => void;
  onUpdateTask: (id: string, patch: Partial<Task>) => void;
  onToggleTop3: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

const STATUS_OPTIONS: { value: TaskStatus; label: string; pill: string }[] = [
  {
    value: 'todo',
    label: 'To Do',
    pill: 'bg-[#F5F6F8] text-[#1E2022]',
  },
  {
    value: 'in_progress',
    label: 'In Process',
    pill: 'bg-[#FF9F43]/25 text-[#b85e00]',
  },
  {
    value: 'done',
    label: 'Done',
    pill: 'bg-emerald-100 text-emerald-700',
  },
];

const BUCKETS: Bucket[] = ['quick', 'personal', 'waiting'];
const PRIORITIES: { value: Priority; label: string; active: string }[] = [
  { value: 'high', label: 'High', active: 'bg-[#FF9F43] text-[#1E2022]' },
  { value: 'medium', label: 'Medium', active: 'bg-[#E09EFF] text-[#1E2022]' },
  { value: 'low', label: 'Low', active: 'bg-[#9BB8FF] text-[#1E2022]' },
];

export function TaskDetailModal({
  task,
  onClose,
  onUpdateTask,
  onToggleTop3,
  onDeleteTask,
}: TaskDetailModalProps) {
  const [newSubtask, setNewSubtask] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftDueDate, setDraftDueDate] = useState('');
  const [draftStartTime, setDraftStartTime] = useState('');
  const [draftEndTime, setDraftEndTime] = useState('');
  const [draftReminderOffset, setDraftReminderOffset] = useState<number | null>(null);
  const [draftPriority, setDraftPriority] = useState<Priority>('medium');
  const [draftBucket, setDraftBucket] = useState<Bucket>('personal');

  useEffect(() => {
    if (!task) return;
    setIsEditing(false);
    setDraftTitle(task.title);
    setDraftDescription(task.description || '');
    setDraftDueDate(task.dueDate || '');
    const parsedSlot = parseTimeSlot(task.timeSlot);
    setDraftStartTime(parsedSlot.startTime || task.dueTime || '');
    setDraftEndTime(parsedSlot.endTime);
    setDraftReminderOffset(
      task.reminderOffset === undefined ? null : task.reminderOffset
    );
    setDraftPriority(task.priority || 'medium');
    setDraftBucket(task.bucket);
  }, [task]);

  if (!task) return null;

  const subtasks: Subtask[] = task.subtasks || [];
  const todayKey = getLocalDateKey();
  const isOverdue = Boolean(task.dueDate && task.dueDate < todayKey && !task.completed);

  // Donut segments (sum to 100)
  const donePct = task.completed ? 100 : task.progress;
  const remainingPct = Math.max(0, 100 - donePct);
  const overduePct = isOverdue
    ? Math.min(remainingPct, Math.max(20, Math.round(remainingPct * 0.5)))
    : 0;
  const ongoingPct = Math.max(0, remainingPct - overduePct);

  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const doneLen = (donePct / 100) * circumference;
  const overdueLen = (overduePct / 100) * circumference;
  const ongoingLen = (ongoingPct / 100) * circumference;

  const toggleSubtask = (subId: string) => {
    const next = subtasks.map((s) =>
      s.id === subId ? { ...s, done: !s.done } : s
    );
    onUpdateTask(task.id, { subtasks: next });
  };

  const handleAddSubtask = (e: FormEvent) => {
    e.preventDefault();
    const title = newSubtask.trim();
    if (!title) return;
    const next: Subtask[] = [
      ...subtasks,
      {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        done: false,
      },
    ];
    onUpdateTask(task.id, { subtasks: next });
    setNewSubtask('');
  };

  const removeSubtask = (subId: string) => {
    const next = subtasks.filter((s) => s.id !== subId);
    onUpdateTask(task.id, { subtasks: next });
  };

  const handleSaveEdits = (e: FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    const formattedSlot = formatTimeSlot(draftStartTime, draftEndTime);
    const computedReminder = computeReminderTime(
      draftStartTime,
      draftReminderOffset
    );
    onUpdateTask(task.id, {
      title: draftTitle.trim(),
      description: draftDescription.trim(),
      dueDate: draftDueDate || null,
      dueTime: draftStartTime || null,
      timeSlot: formattedSlot,
      reminderOffset: draftStartTime ? draftReminderOffset : null,
      reminderTime: computedReminder,
      priority: draftPriority,
      bucket: draftBucket,
      category: draftBucket,
    });
    setIsEditing(false);
  };

  const priorityPill =
    task.priority === 'high'
      ? { label: 'High', cls: 'bg-[#FF9F43]/25 text-[#b85e00]' }
      : task.priority === 'low'
        ? { label: 'Low', cls: 'bg-[#9BB8FF]/30 text-[#1d4ed8]' }
        : { label: 'Medium', cls: 'bg-[#E09EFF]/30 text-[#7e22ce]' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1E2022]/40 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Task details and analytics"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-up max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:pb-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-200 sm:hidden" />

        {/* Top Pills & Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${priorityPill.cls}`}
            >
              {priorityPill.label}
            </span>
            <span className="rounded-full bg-[#F5F6F8] px-3 py-1 text-xs font-semibold text-zinc-600">
              {BUCKET_META[task.bucket].shortLabel}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              title="Edit task"
              aria-label="Edit task"
              className={`rounded-full p-2 transition-colors ${
                isEditing
                  ? 'bg-[#1E2022] text-white'
                  : 'text-zinc-400 hover:bg-[#F5F6F8] hover:text-[#1E2022]'
              }`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onToggleTop3(task.id)}
              title={task.isTop3 ? 'Unpin from Top 3' : 'Pin to Top 3'}
              className={`rounded-full p-2 transition-colors ${
                task.isTop3
                  ? 'bg-[#FF9F43]/25 text-[#b85e00]'
                  : 'text-zinc-400 hover:bg-[#F5F6F8] hover:text-[#1E2022]'
              }`}
            >
              <Pin className={`h-4 w-4 ${task.isTop3 ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                onDeleteTask(task.id);
                onClose();
              }}
              aria-label="Delete task"
              className="rounded-full p-2 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-full p-2 text-zinc-400 hover:bg-[#F5F6F8] hover:text-[#1E2022]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Title & Description OR Inline Edit Form */}
        {isEditing ? (
          <form onSubmit={handleSaveEdits} className="mt-4 space-y-3 rounded-3xl bg-[#F5F6F8] p-3.5">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Task title"
              className="w-full rounded-2xl bg-white px-3.5 py-2.5 text-sm font-bold text-[#1E2022] outline-none"
            />
            <textarea
              rows={2}
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              placeholder="Description"
              className="w-full resize-none rounded-2xl bg-white px-3.5 py-2 text-xs text-[#1E2022] outline-none"
            />
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-zinc-500">
                Due Date
              </label>
              <input
                type="date"
                value={draftDueDate}
                onChange={(e) => setDraftDueDate(e.target.value)}
                aria-label="Due date"
                className="w-full rounded-2xl bg-white px-3 py-2 text-xs font-medium text-[#1E2022] outline-none"
              />
            </div>
            <div className="rounded-2xl bg-white p-3">
              <ReminderTimingFields
                startTime={draftStartTime}
                endTime={draftEndTime}
                reminderOffset={draftReminderOffset}
                onChangeStartTime={setDraftStartTime}
                onChangeEndTime={setDraftEndTime}
                onChangeReminderOffset={setDraftReminderOffset}
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {PRIORITIES.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setDraftPriority(p.value)}
                  className={`rounded-xl py-1.5 text-xs font-bold ${
                    draftPriority === p.value
                      ? p.active
                      : 'bg-white text-zinc-500'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {BUCKETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setDraftBucket(b)}
                  className={`rounded-xl px-2 py-1.5 text-xs font-bold ${
                    draftBucket === b
                      ? 'bg-[#1E2022] text-white'
                      : 'bg-white text-zinc-600'
                  }`}
                >
                  {BUCKET_META[b].shortLabel}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1E2022] px-4 py-1.5 text-xs font-bold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-1.5">
            <h2 className="text-lg font-bold text-[#1E2022]">{task.title}</h2>
            {task.description && (
              <p className="text-xs leading-relaxed text-zinc-500">
                {task.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-medium text-zinc-500">
              {task.dueDate && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {task.dueDate}
                  {task.dueTime ? ` · ${task.dueTime}` : ''}
                </span>
              )}
              {task.timeSlot && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {task.timeSlot}
                </span>
              )}
              {task.reminderTime && formatReminderBadge(task.reminderOffset) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FF9F43]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#b85e00]">
                  <Bell className="h-3 w-3" />
                  {formatReminderBadge(task.reminderOffset)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Interactive Status Selector */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {STATUS_OPTIONS.map((opt) => {
            const active = task.status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  onUpdateTask(task.id, {
                    status: opt.value,
                    completed: opt.value === 'done',
                  })
                }
                className={`rounded-2xl py-2 text-xs font-bold transition-all active:scale-95 ${
                  active
                    ? 'bg-[#1E2022] text-white shadow-xs'
                    : `${opt.pill} opacity-80 hover:opacity-100`
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Multi-Segment Donut Progress Chart + Slider */}
        <div className="mt-5 space-y-3 rounded-3xl bg-[#F5F6F8] p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 108 108">
                <circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth="11"
                />
                {doneLen > 0 && (
                  <circle
                    cx="54"
                    cy="54"
                    r={radius}
                    fill="none"
                    stroke="#9BB8FF"
                    strokeWidth="11"
                    strokeDasharray={`${doneLen} ${circumference}`}
                    strokeDashoffset={0}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                  />
                )}
                {overdueLen > 0 && (
                  <circle
                    cx="54"
                    cy="54"
                    r={radius}
                    fill="none"
                    stroke="#F472B6"
                    strokeWidth="11"
                    strokeDasharray={`${overdueLen} ${circumference}`}
                    strokeDashoffset={-doneLen}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                  />
                )}
                {ongoingLen > 0 && (
                  <circle
                    cx="54"
                    cy="54"
                    r={radius}
                    fill="none"
                    stroke="#FF9F43"
                    strokeWidth="11"
                    strokeDasharray={`${ongoingLen} ${circumference}`}
                    strokeDashoffset={-(doneLen + overdueLen)}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                  />
                )}
              </svg>
              <div className="absolute text-center">
                <span className="text-lg font-bold text-[#1E2022] tabular-nums">
                  {donePct}%
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#9BB8FF]" />
                  Finish on time
                </span>
                <span className="font-bold text-[#1E2022] tabular-nums">
                  {donePct}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F472B6]" />
                  Past deadline
                </span>
                <span className="font-bold text-[#1E2022] tabular-nums">
                  {overduePct}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF9F43]" />
                  Still ongoing
                </span>
                <span className="font-bold text-[#1E2022] tabular-nums">
                  {ongoingPct}%
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Progress Slider (0-100%) */}
          <div className="space-y-1 pt-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-600">
              <span>Adjust Progress</span>
              <span className="tabular-nums text-[#1E2022]">{donePct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={donePct}
              aria-label="Task progress percentage"
              onChange={(e) =>
                onUpdateTask(task.id, { progress: Number(e.target.value) })
              }
              className="h-2 w-full cursor-pointer accent-[#1E2022]"
            />
          </div>
        </div>

        {/* Subtasks Checklist */}
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wider text-zinc-500 uppercase">
              Subtasks ({subtasks.filter((s) => s.done).length}/{subtasks.length})
            </h3>
          </div>

          <div className="space-y-2">
            {subtasks.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center gap-2.5 rounded-2xl bg-[#F5F6F8] px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => toggleSubtask(sub.id)}
                  aria-label={sub.done ? 'Uncheck subtask' : 'Check subtask'}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    sub.done
                      ? 'border-[#1E2022] bg-[#1E2022] text-white'
                      : 'border-zinc-300 bg-white'
                  }`}
                >
                  {sub.done && <Check className="h-3 w-3 stroke-[3]" />}
                </button>
                <span
                  className={`flex-1 text-xs font-medium ${
                    sub.done ? 'text-zinc-400 line-through' : 'text-[#1E2022]'
                  }`}
                >
                  {sub.title}
                </span>
                <button
                  type="button"
                  onClick={() => removeSubtask(sub.id)}
                  aria-label="Remove subtask"
                  className="rounded-full p-1 text-zinc-400 hover:text-rose-500"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddSubtask} className="flex gap-2 pt-1">
            <input
              type="text"
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              placeholder="Add a subtask…"
              className="flex-1 rounded-full bg-[#F5F6F8] px-4 py-2 text-xs text-[#1E2022] placeholder-zinc-400 outline-none focus:ring-2 focus:ring-[#1E2022]/15"
            />
            <button
              type="submit"
              disabled={!newSubtask.trim()}
              aria-label="Add subtask"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E2022] text-white disabled:opacity-35"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
