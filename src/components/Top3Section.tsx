import { Target } from 'lucide-react';
import { Bucket, Task } from '../types';
import { TaskRow } from './TaskRow';

interface Top3SectionProps {
  tasks: Task[];
  onToggleComplete: (id: string) => void;
  onToggleTop3: (id: string) => void;
  onMoveBucket: (id: string, bucket: Bucket) => void;
  onDelete: (id: string) => void;
}

export function Top3Section({
  tasks,
  onToggleComplete,
  onToggleTop3,
  onMoveBucket,
  onDelete,
}: Top3SectionProps) {
  const top3Tasks = tasks.filter((t) => !t.archived && t.isTop3);
  const completedCount = top3Tasks.filter((t) => t.completed).length;

  return (
    <section
      aria-label="Top 3 Focus"
      className="rounded-xl border border-zinc-200 bg-zinc-100/60 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
          <h2 className="text-xs font-semibold tracking-wider text-zinc-700 uppercase dark:text-zinc-200">
            Top 3 Focus
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          {top3Tasks.length > 0 && (
            <span className="tabular-nums">
              {completedCount}/{top3Tasks.length} done
            </span>
          )}
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
              top3Tasks.length >= 3
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            {top3Tasks.length}/3 pinned
          </span>
        </div>
      </div>

      {top3Tasks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300/90 px-4 py-4 text-center text-xs text-zinc-500 dark:border-zinc-700/80 dark:text-zinc-400">
          No priorities pinned yet. Add a task with{' '}
          <code className="rounded bg-zinc-200/70 px-1 py-0.5 font-mono text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            !1
          </code>{' '}
          or click the pin icon on any task (max 3).
        </div>
      ) : (
        <div className="grid gap-2 md:grid-cols-3">
          {top3Tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              showBucketTag
              onToggleComplete={onToggleComplete}
              onToggleTop3={onToggleTop3}
              onMoveBucket={onMoveBucket}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
