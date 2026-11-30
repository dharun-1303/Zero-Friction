import { Pin, Star } from 'lucide-react';
import { Task } from '../../types';
import { MobileTaskCard } from './MobileTaskCard';

interface MobileImportantViewProps {
  tasks: Task[];
  onToggleComplete: (id: string) => void;
  onToggleTop3: (id: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
}

export function MobileImportantView({
  tasks,
  onToggleComplete,
  onToggleTop3,
  onEditTask,
  onDeleteTask,
}: MobileImportantViewProps) {
  const activeTasks = tasks.filter((t) => !t.archived);
  const top3Tasks = activeTasks
    .filter((t) => t.isTop3)
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  const highPriorityTasks = activeTasks
    .filter((t) => !t.isTop3 && t.priority === 'high')
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Important
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Your Top 3 Focus &amp; high-priority commitments
        </p>
      </header>

      {/* Top 3 Focus */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5">
            <Pin className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-xs font-semibold tracking-wider text-zinc-600 uppercase dark:text-zinc-300">
              Top 3 Focus
            </h2>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
              top3Tasks.length >= 3
                ? 'bg-indigo-600 text-white'
                : 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            {top3Tasks.length}/3 pinned
          </span>
        </div>

        {top3Tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 bg-white/60 px-4 py-7 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No Top 3 priorities pinned yet. Tap the menu on any task to pin it
              (max 3).
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {top3Tasks.map((task) => (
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

      {/* High Priority */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-1.5 px-0.5">
          <Star className="h-3.5 w-3.5 text-rose-500" />
          <h2 className="text-xs font-semibold tracking-wider text-zinc-600 uppercase dark:text-zinc-300">
            High Priority ({highPriorityTasks.length})
          </h2>
        </div>

        {highPriorityTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 bg-white/60 px-4 py-6 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No other high-priority tasks right now.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {highPriorityTasks.map((task) => (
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
