import { useState } from 'react';
import {
  Bell,
  Check,
  Clock,
  Download,
  Flame,
  Plus,
  Search,
  Settings,
  Star,
  X,
} from 'lucide-react';
import {
  BUCKET_META,
  DEFAULT_HABITS,
  HabitStore,
  SyncStatus,
  Task,
} from '../../types';
import {
  formatDaysAgoBadge,
  formatReminderBadge,
  getLocalDateKey,
} from '../../utils/date';
import { NotificationUiState } from '../../services/notifications';

interface PastelHomeViewProps {
  tasks: Task[];
  habits: HabitStore;
  syncStatus: SyncStatus;
  notifState: NotificationUiState;
  canInstall?: boolean;
  onInstallApp?: () => void;
  onEnableNotifications: () => void;
  onToggleHabit: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onSelectTask: (task: Task) => void;
  onOpenAddModal: (prefillTitle?: string) => void;
  onOpenBoard: () => void;
  onOpenSettings: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function DiagonalPattern() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute -right-2 -bottom-2 h-20 w-24 opacity-20"
      viewBox="0 0 96 80"
      fill="none"
    >
      <path
        d="M12 80L64 28M28 80L80 28M44 80L96 28M60 80L96 44M76 80L96 60"
        stroke="#1E2022"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PastelHomeView({
  tasks,
  habits,
  syncStatus,
  notifState,
  canInstall = false,
  onInstallApp,
  onEnableNotifications,
  onToggleHabit,
  onToggleComplete,
  onSelectTask,
  onOpenAddModal,
  onOpenBoard,
  onOpenSettings,
}: PastelHomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const activeTasks = tasks.filter((t) => !t.archived);
  const pendingCount = activeTasks.filter((t) => !t.completed).length;

  // Bento 1: In Schedule (Personal & Errands + scheduled tasks)
  const scheduleTasks = activeTasks.filter(
    (t) => t.bucket === 'personal' || Boolean(t.dueDate)
  );
  const scheduleDone = scheduleTasks.filter((t) => t.completed).length;

  // Bento 2: High Priorities (Top 3 or priority === 'high')
  const highTasks = activeTasks.filter(
    (t) => t.isTop3 || t.priority === 'high'
  );
  const highDone = highTasks.filter((t) => t.completed).length;

  const todayKey = getLocalDateKey();
  const filteredFeed = activeTasks
    .filter((t) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
      if (a.isTop3 !== b.isTop3) return Number(b.isTop3) - Number(a.isTop3);
      return 0;
    });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenAddModal(searchQuery.trim());
    setSearchQuery('');
  };

  return (
    <div className="space-y-5">
      {/* Top Greeting Header */}
      <header className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1E2022] text-sm font-bold text-white shadow-sm">
            ZF
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-500">{getGreeting()}</p>
            <h1 className="text-lg leading-tight font-bold tracking-tight text-[#1E2022] sm:text-xl">
              You have {pendingCount} {pendingCount === 1 ? 'task' : 'tasks'} this week
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canInstall && onInstallApp && (
            <button
              type="button"
              onClick={onInstallApp}
              aria-label="Install App"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1E2022] px-3 py-2 text-[11px] font-bold text-white shadow-xs transition-transform active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install App</span>
            </button>
          )}

          <button
            type="button"
            onClick={onEnableNotifications}
            aria-label="Notifications"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-bold shadow-[0_2px_10px_rgba(30,32,34,0.06)] transition-transform active:scale-95 ${
              notifState === 'active'
                ? 'bg-emerald-100 text-emerald-800'
                : notifState === 'blocked'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-white text-[#1E2022]'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {notifState === 'active'
                ? 'Notifications Active'
                : notifState === 'blocked'
                  ? 'Permission Blocked'
                  : 'Enable Alerts'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Sync and settings"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#1E2022] shadow-[0_2px_10px_rgba(30,32,34,0.06)] transition-transform active:scale-95"
          >
            <Settings className="h-5 w-5" />
            <span
              className={`absolute top-2.5 right-2.5 h-2 w-2 rounded-full ring-2 ring-white ${
                syncStatus === 'synced'
                  ? 'bg-emerald-500'
                  : syncStatus === 'syncing'
                    ? 'bg-amber-500 animate-pulse'
                    : syncStatus === 'offline'
                      ? 'bg-rose-500'
                      : 'bg-zinc-400'
              }`}
            />
          </button>
        </div>
      </header>

      {/* Pill Search & Quick-Add Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-4 shadow-[0_2px_12px_rgba(30,32,34,0.04)]"
      >
        <Search className="h-4 w-4 shrink-0 text-zinc-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search or add a task…"
          className="w-full bg-transparent text-sm text-[#1E2022] placeholder-zinc-400 outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="rounded-full p-1 text-zinc-400 hover:text-zinc-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="submit"
          aria-label="Add task"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1E2022] text-white transition-transform hover:bg-zinc-800 active:scale-95"
        >
          <Plus className="h-4.5 w-4.5" />
        </button>
      </form>

      {/* Summary Bento Cards (2-column grid) */}
      <section className="grid grid-cols-2 gap-3.5">
        {/* Card 1: Pastel Purple — In Schedule */}
        <button
          type="button"
          onClick={onOpenBoard}
          className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[#E09EFF] p-4 text-left text-[#1E2022] shadow-[0_6px_20px_rgba(224,158,255,0.28)] transition-transform active:scale-[0.98]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1E2022] text-white">
              <Clock className="h-4 w-4" />
            </span>
            <span className="rounded-full bg-white/55 px-2.5 py-1 text-[11px] font-bold tabular-nums">
              {scheduleDone}/{scheduleTasks.length}
            </span>
          </div>

          <div className="relative z-10 mt-6">
            <h2 className="text-base font-bold leading-snug">In Schedule</h2>
            <p className="mt-0.5 text-xs font-medium text-[#1E2022]/75">
              {scheduleTasks.length}{' '}
              {scheduleTasks.length === 1 ? 'Task' : 'Tasks'}
            </p>
          </div>
          <DiagonalPattern />
        </button>

        {/* Card 2: Pastel Orange — High Priorities */}
        <button
          type="button"
          onClick={onOpenBoard}
          className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[#FF9F43] p-4 text-left text-[#1E2022] shadow-[0_6px_20px_rgba(255,159,67,0.28)] transition-transform active:scale-[0.98]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1E2022] text-white">
              <Clock className="h-4 w-4" />
            </span>
            <span className="rounded-full bg-white/55 px-2.5 py-1 text-[11px] font-bold tabular-nums">
              {highDone}/{highTasks.length}
            </span>
          </div>

          <div className="relative z-10 mt-6">
            <h2 className="text-base font-bold leading-snug">
              High Priorities
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#1E2022]/75">
              {highTasks.length} {highTasks.length === 1 ? 'Task' : 'Tasks'}
            </p>
          </div>
          <DiagonalPattern />
        </button>
      </section>

      {/* Compact Daily Habits Pills */}
      <section aria-label="Daily habits" className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {DEFAULT_HABITS.map((habit) => {
          const isDone = Boolean(habits.completed[habit.id]);
          const streak = habits.streaks[habit.id]?.count ?? 0;

          return (
            <button
              key={habit.id}
              type="button"
              onClick={() => onToggleHabit(habit.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                isDone
                  ? 'bg-[#1E2022] text-white shadow-xs'
                  : 'bg-white text-zinc-600 shadow-[0_2px_8px_rgba(30,32,34,0.04)]'
              }`}
            >
              <span
                className={`flex h-3.5 w-3.5 items-center justify-center rounded-full ${
                  isDone ? 'bg-white/20 text-white' : 'border border-zinc-300'
                }`}
              >
                {isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </span>
              <span>{habit.label}</span>
              {streak > 0 && (
                <span
                  className={`inline-flex items-center gap-0.5 text-[10px] tabular-nums ${
                    isDone ? 'text-amber-300' : 'text-amber-500'
                  }`}
                >
                  <Flame className="h-2.5 w-2.5" />
                  {streak}
                </span>
              )}
            </button>
          );
        })}
      </section>

      {/* Today's task Feed */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-bold text-[#1E2022]">
            Today&apos;s task
          </h2>
          <button
            type="button"
            onClick={onOpenBoard}
            className="text-xs font-semibold text-zinc-500 hover:text-[#1E2022]"
          >
            View board →
          </button>
        </div>

        {filteredFeed.length === 0 ? (
          <div className="rounded-3xl bg-white p-8 text-center shadow-[0_2px_12px_rgba(30,32,34,0.04)]">
            <p className="text-sm font-semibold text-[#1E2022]">
              No tasks found
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Tap the + button to capture your next focus item.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredFeed.map((task) => {
              const badgeColor = task.completed
                ? 'bg-emerald-100 text-emerald-700'
                : task.isTop3 || task.priority === 'high'
                  ? 'bg-[#FF9F43]/25 text-[#b85e00]'
                  : task.bucket === 'quick'
                    ? 'bg-[#9BB8FF]/30 text-[#1d4ed8]'
                    : 'bg-[#E09EFF]/30 text-[#7e22ce]';

              const dotColor =
                task.priority === 'high'
                  ? 'bg-[#FF9F43]'
                  : task.bucket === 'quick'
                    ? 'bg-[#9BB8FF]'
                    : 'bg-[#E09EFF]';

              const timeOrBucket = task.timeSlot
                ? task.timeSlot
                : task.dueDate === todayKey
                  ? 'Today'
                  : task.bucket === 'waiting'
                    ? `${BUCKET_META[task.bucket].shortLabel} · ${formatDaysAgoBadge(task.createdAt)}`
                    : BUCKET_META[task.bucket].shortLabel;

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
                  className="group flex cursor-pointer items-start justify-between gap-3 rounded-3xl bg-white p-4 shadow-[0_2px_12px_rgba(30,32,34,0.04)] transition-all hover:shadow-[0_6px_20px_rgba(30,32,34,0.07)] active:scale-[0.99]"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h3
                      className={`text-[15px] font-bold leading-snug ${
                        task.completed
                          ? 'text-zinc-400 line-through'
                          : 'text-[#1E2022]'
                      }`}
                    >
                      {task.title}
                    </h3>

                    {task.description && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-zinc-500">
                        {task.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-zinc-500">
                      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                      <span>{timeOrBucket}</span>
                      {task.reminderTime &&
                        formatReminderBadge(task.reminderOffset) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FF9F43]/20 px-2 py-0.5 text-[10px] font-bold text-[#b85e00]">
                            <Bell className="h-2.5 w-2.5" />
                            {formatReminderBadge(task.reminderOffset)}
                          </span>
                        )}
                      {task.progress > 0 && task.progress < 100 && (
                        <span className="rounded-full bg-[#F5F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#1E2022] tabular-nums">
                          {task.progress}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pastel circular status/star badge */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleComplete(task.id);
                    }}
                    aria-label={
                      task.completed ? 'Mark incomplete' : 'Mark complete'
                    }
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90 ${badgeColor}`}
                  >
                    {task.completed ? (
                      <Check className="h-4 w-4 stroke-[2.75]" />
                    ) : (
                      <Star
                        className={`h-4 w-4 ${task.isTop3 ? 'fill-current' : ''}`}
                      />
                    )}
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
