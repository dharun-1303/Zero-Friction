import { Bell, Check, Flame, Sparkles } from 'lucide-react';
import { DEFAULT_HABITS, HabitStore, SyncStatus, Task } from '../../types';
import { getLocalDateKey } from '../../utils/date';
import { MobileTaskCard } from './MobileTaskCard';

interface MobileHomeViewProps {
  tasks: Task[];
  habits: HabitStore;
  displayName: string;
  syncStatus: SyncStatus;
  onToggleHabit: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onToggleTop3: (id: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onOpenProfile: () => void;
  onSyncTap: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function MobileHomeView({
  tasks,
  habits,
  displayName,
  syncStatus,
  onToggleHabit,
  onToggleComplete,
  onToggleTop3,
  onEditTask,
  onDeleteTask,
  onOpenProfile,
  onSyncTap,
}: MobileHomeViewProps) {
  const today = getLocalDateKey();
  const activeTasks = tasks.filter((t) => !t.archived);
  const completedCount = activeTasks.filter((t) => t.completed).length;
  const pendingCount = activeTasks.length - completedCount;
  const totalCount = activeTasks.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Circular progress ring math
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const dateLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // Today's focus tasks: pinned Top 3 OR due today, falling back to active tasks
  const todayRelevant = activeTasks.filter(
    (t) => t.isTop3 || t.dueDate === today
  );
  const displayTasks = (
    todayRelevant.length > 0 ? todayRelevant : activeTasks
  ).sort((a, b) => {
    if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
    if (a.isTop3 !== b.isTop3) return Number(b.isTop3) - Number(a.isTop3);
    return 0;
  });

  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'ZF';

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {dateLabel}
          </p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {getGreeting()}
            {displayName.trim() ? `, ${displayName.trim()}` : ''}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSyncTap}
            aria-label="Sync status"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200/80 bg-white text-zinc-600 shadow-xs active:scale-95 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <Bell className="h-4.5 w-4.5" />
            <span
              className={`absolute top-2.5 right-2.5 h-2 w-2 rounded-full ring-2 ring-white dark:ring-zinc-900 ${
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

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Open profile"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white shadow-sm shadow-indigo-600/25 active:scale-95"
          >
            {initials}
          </button>
        </div>
      </header>

      {/* Productivity Summary Card */}
      <section className="rounded-3xl border border-zinc-200/70 bg-white p-4 shadow-[0_4px_20px_rgba(15,23,42,0.04)] dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Sparkles className="h-3 w-3" />
              Today&apos;s Focus
            </div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {totalCount === 0
                ? 'Clear slate today'
                : pendingCount === 0
                  ? 'All tasks completed!'
                  : `${pendingCount} ${pendingCount === 1 ? 'task' : 'tasks'} remaining`}
            </h2>
            <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="tabular-nums">
                <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {pendingCount}
                </strong>{' '}
                pending
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">•</span>
              <span className="tabular-nums">
                <strong className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {completedCount}
                </strong>{' '}
                completed
              </span>
            </div>
          </div>

          {/* Circular Progress Ring */}
          <div className="relative flex h-18 w-18 shrink-0 items-center justify-center">
            <svg className="h-18 w-18 -rotate-90" viewBox="0 0 68 68">
              <circle
                cx="34"
                cy="34"
                r={radius}
                fill="none"
                strokeWidth="6"
                className="stroke-zinc-100 dark:stroke-zinc-800"
              />
              <circle
                cx="34"
                cy="34"
                r={radius}
                fill="none"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="stroke-indigo-600 transition-all duration-500 ease-out dark:stroke-indigo-500"
              />
            </svg>
            <span className="absolute text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
              {pct}%
            </span>
          </div>
        </div>
      </section>

      {/* Compact Daily Habits Strip */}
      <section aria-label="Daily habits" className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
            Daily Habits
          </h3>
          <span className="text-xs font-medium text-zinc-400 tabular-nums">
            {DEFAULT_HABITS.filter((h) => habits.completed[h.id]).length}/
            {DEFAULT_HABITS.length}
          </span>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {DEFAULT_HABITS.map((habit) => {
            const isDone = Boolean(habits.completed[habit.id]);
            const streak = habits.streaks[habit.id]?.count ?? 0;
            return (
              <button
                key={habit.id}
                type="button"
                onClick={() => onToggleHabit(habit.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-medium transition-all active:scale-95 ${
                  isDone
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-500'
                    : 'border-zinc-200/80 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full ${
                    isDone
                      ? 'bg-white/20 text-white'
                      : 'border border-zinc-300 dark:border-zinc-700'
                  }`}
                >
                  {isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                </span>
                <span>{habit.label}</span>
                {streak > 0 && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] tabular-nums ${
                      isDone ? 'text-indigo-100' : 'text-amber-500'
                    }`}
                  >
                    <Flame className="h-2.5 w-2.5" />
                    {streak}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Today's Task List */}
      <section aria-label="Today's tasks" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
            {todayRelevant.length > 0 ? "Today's Tasks" : 'Active Tasks'}
          </h3>
          <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
            Swipe right to complete
          </span>
        </div>

        {displayTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 bg-white/60 px-4 py-8 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Nothing on your plate yet
            </p>
            <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
              Tap the + button below to add your first task.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayTasks.map((task) => (
              <MobileTaskCard
                key={task.id}
                task={task}
                onToggleComplete={onToggleComplete}
                onToggleTop3={onToggleTop3}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
