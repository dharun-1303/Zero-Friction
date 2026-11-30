import { useMemo, useState } from 'react';
import {
  Archive,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
} from 'lucide-react';
import { BUCKET_META, Bucket, Task, TaskStatus } from '../../types';
import {
  formatDaysAgoBadge,
  formatReminderBadge,
  getLocalDateKey,
} from '../../utils/date';

interface PastelBoardViewProps {
  tasks: Task[];
  bucketFilter: Bucket | 'all';
  onChangeBucketFilter: (bucket: Bucket | 'all') => void;
  statusFilter: TaskStatus;
  onChangeStatusFilter: (status: TaskStatus) => void;
  onToggleComplete: (id: string) => void;
  onUpdateTask: (id: string, patch: Partial<Task>) => void;
  onSelectTask: (task: Task) => void;
  onOpenAddModal: (prefillTitle?: string, defaultDueDate?: string | null) => void;
  onEndOfDayReset: () => void;
}

const BENTO_BUCKETS: {
  bucket: Bucket;
  bg: string;
  shadow: string;
  barBg: string;
}[] = [
  {
    bucket: 'quick',
    bg: 'bg-[#9BB8FF]',
    shadow: 'shadow-[0_6px_20px_rgba(155,184,255,0.28)]',
    barBg: 'bg-white/45',
  },
  {
    bucket: 'personal',
    bg: 'bg-[#E09EFF]',
    shadow: 'shadow-[0_6px_20px_rgba(224,158,255,0.28)]',
    barBg: 'bg-white/45',
  },
  {
    bucket: 'waiting',
    bg: 'bg-[#FF9F43]',
    shadow: 'shadow-[0_6px_20px_rgba(255,159,67,0.28)]',
    barBg: 'bg-white/45',
  },
];

const NEXT_STATUS: Record<TaskStatus, { next: TaskStatus; label: string }> = {
  todo: { next: 'in_progress', label: 'To do' },
  in_progress: { next: 'done', label: 'In progress' },
  done: { next: 'todo', label: 'Completed' },
};

export function PastelBoardView({
  tasks,
  bucketFilter,
  onChangeBucketFilter,
  statusFilter,
  onChangeStatusFilter,
  onToggleComplete,
  onUpdateTask,
  onSelectTask,
  onOpenAddModal,
  onEndOfDayReset,
}: PastelBoardViewProps) {
  const todayKey = getLocalDateKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [filterByDate, setFilterByDate] = useState<boolean>(false);

  const activeTasks = tasks.filter((t) => !t.archived);
  const completedTotal = activeTasks.filter((t) => t.completed).length;

  // 7-day strip centered around selectedDate (3 days before .. 3 days after)
  const weekDays = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const anchor = new Date(y, (m || 1) - 1, d || 1);
    const items: { key: string; dayName: string; dayNum: number }[] = [];
    for (let offset = -3; offset <= 3; offset++) {
      const dt = new Date(anchor);
      dt.setDate(anchor.getDate() + offset);
      items.push({
        key: getLocalDateKey(dt),
        dayName: dt.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
        dayNum: dt.getDate(),
      });
    }
    return items;
  }, [selectedDate]);

  const dateScopedTasks = useMemo(() => {
    if (!filterByDate) return activeTasks;
    return activeTasks.filter((t) => t.dueDate === selectedDate);
  }, [activeTasks, filterByDate, selectedDate]);

  const statusCounts = useMemo(() => {
    let todo = 0;
    let in_progress = 0;
    let done = 0;
    for (const t of dateScopedTasks) {
      if (t.status === 'done' || t.completed) done++;
      else if (t.status === 'in_progress') in_progress++;
      else todo++;
    }
    return { todo, in_progress, done };
  }, [dateScopedTasks]);

  const checklistTasks = useMemo(() => {
    return dateScopedTasks.filter((t) => {
      if (bucketFilter !== 'all' && t.bucket !== bucketFilter) return false;
      if (statusFilter === 'done') return t.status === 'done' || t.completed;
      if (statusFilter === 'in_progress') {
        return !t.completed && t.status === 'in_progress';
      }
      return !t.completed && t.status === 'todo';
    });
  }, [bucketFilter, dateScopedTasks, statusFilter]);

  const shiftWeek = (deltaDays: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    dt.setDate(dt.getDate() + deltaDays);
    setSelectedDate(getLocalDateKey(dt));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <p className="text-xs font-medium text-zinc-500">
            {new Date(selectedDate + 'T00:00:00').toLocaleDateString(undefined, {
              month: 'long',
              year: 'numeric',
            })}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-[#1E2022]">
            Calendar &amp; Board
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {completedTotal > 0 && (
            <button
              type="button"
              onClick={onEndOfDayReset}
              title="Archive completed tasks"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#1E2022] shadow-[0_2px_10px_rgba(30,32,34,0.06)] active:scale-95"
            >
              <Archive className="h-3.5 w-3.5" />
              Archive ({completedTotal})
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenAddModal('', selectedDate)}
            aria-label="Add task for selected date"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1E2022] text-white shadow-sm active:scale-95"
          >
            <Plus className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* Horizontal 7-Day Interactive Date Strip */}
      <section className="rounded-3xl bg-white p-3 shadow-[0_2px_12px_rgba(30,32,34,0.04)]">
        <div className="mb-2 flex items-center justify-between px-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              aria-label="Previous week"
              className="rounded-full p-1 text-zinc-400 hover:bg-[#F5F6F8] hover:text-[#1E2022]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => shiftWeek(7)}
              aria-label="Next week"
              className="rounded-full p-1 text-zinc-400 hover:bg-[#F5F6F8] hover:text-[#1E2022]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFilterByDate((prev) => !prev)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              filterByDate
                ? 'bg-[#1E2022] text-white'
                : 'bg-[#F5F6F8] text-zinc-600'
            }`}
          >
            {filterByDate ? 'Showing selected day' : 'All dates'}
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => {
            const isSelected = day.key === selectedDate;
            const isToday = day.key === todayKey;
            const hasScheduled = activeTasks.some((t) => t.dueDate === day.key);

            return (
              <button
                key={day.key}
                type="button"
                onClick={() => {
                  setSelectedDate(day.key);
                  setFilterByDate(true);
                }}
                className={`flex flex-col items-center rounded-2xl py-2.5 transition-all active:scale-95 ${
                  isSelected
                    ? 'bg-[#1E2022] text-white shadow-sm'
                    : isToday
                      ? 'bg-[#F5F6F8] font-bold text-[#1E2022]'
                      : 'text-zinc-600 hover:bg-[#F5F6F8]'
                }`}
              >
                <span
                  className={`text-[10px] font-medium ${
                    isSelected ? 'text-zinc-300' : 'text-zinc-400'
                  }`}
                >
                  {day.dayName}
                </span>
                <span className="mt-0.5 text-sm font-bold tabular-nums">
                  {day.dayNum}
                </span>
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    hasScheduled
                      ? isSelected
                        ? 'bg-[#FF9F43]'
                        : 'bg-[#1E2022]'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter Pills with Counters */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {(
          [
            { id: 'todo', label: 'To do', count: statusCounts.todo },
            {
              id: 'in_progress',
              label: 'In progress',
              count: statusCounts.in_progress,
            },
            { id: 'done', label: 'Completed', count: statusCounts.done },
          ] as const
        ).map((pill) => {
          const active = statusFilter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => onChangeStatusFilter(pill.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all active:scale-95 ${
                active
                  ? 'bg-[#1E2022] text-white shadow-xs'
                  : 'bg-white text-zinc-600 shadow-[0_2px_8px_rgba(30,32,34,0.04)]'
              }`}
            >
              <span>{pill.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F5F6F8] text-zinc-600'
                }`}
              >
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Staggered Masonry / Bento Project Cards (Blue, Purple, Orange) */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {BENTO_BUCKETS.map((cfg, idx) => {
          const bucketTasks = dateScopedTasks.filter((t) => t.bucket === cfg.bucket);
          const done = bucketTasks.filter((t) => t.completed).length;
          const avgProgress =
            bucketTasks.length > 0
              ? Math.round(
                  bucketTasks.reduce(
                    (sum, t) => sum + (typeof t.progress === 'number' ? t.progress : t.completed ? 100 : 0),
                    0
                  ) / bucketTasks.length
                )
              : 0;
          const isSelected = bucketFilter === cfg.bucket;
          const nextDue = bucketTasks.find((t) => !t.completed && t.dueDate)?.dueDate;

          return (
            <button
              key={cfg.bucket}
              type="button"
              onClick={() =>
                onChangeBucketFilter(isSelected ? 'all' : cfg.bucket)
              }
              className={`flex flex-col justify-between rounded-3xl p-4 text-left text-[#1E2022] transition-all active:scale-[0.98] ${
                cfg.bg
              } ${cfg.shadow} ${
                idx === 2 ? 'col-span-2 md:col-span-1' : ''
              } ${isSelected ? 'ring-2 ring-[#1E2022] ring-offset-2 ring-offset-[#F5F6F8]' : ''}`}
            >
              <div className="flex w-full items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold leading-snug">
                    {BUCKET_META[cfg.bucket].shortLabel}
                  </h3>
                  <p className="mt-0.5 text-[11px] font-medium text-[#1E2022]/75">
                    {bucketTasks.length}{' '}
                    {bucketTasks.length === 1 ? 'task' : 'tasks'}
                  </p>
                </div>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/50 text-[#1E2022]">
                  <Pencil className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                  <span>Progress</span>
                  <span>{avgProgress}%</span>
                </div>
                <div className={`h-2 w-full overflow-hidden rounded-full ${cfg.barBg}`}>
                  <div
                    className="h-full rounded-full bg-[#1E2022] transition-all duration-500"
                    style={{ width: `${avgProgress}%` }}
                  />
                </div>
                <p className="pt-0.5 text-[10px] font-semibold text-[#1E2022]/70">
                  {nextDue ? `Next due: ${nextDue}` : `${done}/${bucketTasks.length} completed`}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* All Task Checklist */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-bold text-[#1E2022]">
            All Task{' '}
            {bucketFilter !== 'all' && (
              <span className="text-xs font-medium text-zinc-500">
                · {BUCKET_META[bucketFilter].shortLabel}
              </span>
            )}
          </h2>
          {bucketFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onChangeBucketFilter('all')}
              className="text-xs font-semibold text-zinc-500 hover:text-[#1E2022]"
            >
              Show all
            </button>
          )}
        </div>

        {checklistTasks.length === 0 ? (
          <div className="rounded-3xl bg-white p-7 text-center shadow-[0_2px_12px_rgba(30,32,34,0.04)]">
            <p className="text-sm font-semibold text-[#1E2022]">
              No tasks in this view
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Switch status pills or tap + to add one.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {checklistTasks.map((task) => {
              const statusMeta = NEXT_STATUS[task.status];
              return (
                <div
                  key={task.id}
                  onClick={() => onSelectTask(task)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTask(task);
                    }
                  }}
                  className="flex cursor-pointer items-center gap-3 rounded-3xl bg-white p-3.5 shadow-[0_2px_12px_rgba(30,32,34,0.04)] transition-all hover:shadow-[0_6px_18px_rgba(30,32,34,0.07)]"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleComplete(task.id);
                    }}
                    aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors active:scale-90 ${
                      task.completed
                        ? 'border-[#1E2022] bg-[#1E2022] text-white'
                        : 'border-zinc-300 bg-transparent'
                    }`}
                  >
                    {task.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-bold ${
                        task.completed
                          ? 'text-zinc-400 line-through'
                          : 'text-[#1E2022]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                      <span>
                        {BUCKET_META[task.bucket].shortLabel}
                        {task.timeSlot ? ` · ${task.timeSlot}` : ''}
                        {task.bucket === 'waiting'
                          ? ` · ${formatDaysAgoBadge(task.createdAt)}`
                          : ''}
                      </span>
                      {task.reminderTime &&
                        formatReminderBadge(task.reminderOffset) && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FF9F43]/20 px-1.5 py-0.2 text-[10px] font-bold text-[#b85e00]">
                            <Bell className="h-2.5 w-2.5" />
                            {formatReminderBadge(task.reminderOffset)}
                          </span>
                        )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateTask(task.id, { status: statusMeta.next });
                    }}
                    title="Cycle status"
                    className="rounded-full bg-[#F5F6F8] px-2.5 py-1 text-[11px] font-bold text-[#1E2022] tabular-nums transition-colors hover:bg-zinc-200/70"
                  >
                    {task.progress}%
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
