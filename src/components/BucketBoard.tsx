import { useState } from 'react';
import { BUCKET_META, Bucket, Task } from '../types';
import { TaskRow } from './TaskRow';

interface BucketBoardProps {
  tasks: Task[];
  onToggleComplete: (id: string) => void;
  onToggleTop3: (id: string) => void;
  onMoveBucket: (id: string, bucket: Bucket) => void;
  onDelete: (id: string) => void;
}

const BUCKETS: Bucket[] = ['quick', 'personal', 'waiting'];

export function BucketBoard({
  tasks,
  onToggleComplete,
  onToggleTop3,
  onMoveBucket,
  onDelete,
}: BucketBoardProps) {
  const [activeTab, setActiveTab] = useState<Bucket>('personal');

  const getBucketTasks = (bucket: Bucket) => {
    const list = tasks.filter((t) => !t.archived && t.bucket === bucket);
    // Keep incomplete tasks above completed tasks
    return [...list].sort((a, b) => Number(a.completed) - Number(b.completed));
  };

  return (
    <section aria-label="Task buckets">
      {/* Mobile segmented tabs */}
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 md:hidden dark:border-zinc-800 dark:bg-zinc-900">
        {BUCKETS.map((bucket) => {
          const count = tasks.filter(
            (t) => !t.archived && t.bucket === bucket && !t.completed
          ).length;
          const isActive = activeTab === bucket;

          return (
            <button
              key={bucket}
              type="button"
              onClick={() => setActiveTab(bucket)}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-all ${
                isActive
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <span className="truncate">{BUCKET_META[bucket].shortLabel}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                  isActive
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Responsive columns: single active tab on mobile, 3 columns on md+ */}
      <div className="grid gap-4 md:grid-cols-3">
        {BUCKETS.map((bucket) => {
          const bucketTasks = getBucketTasks(bucket);
          const openCount = bucketTasks.filter((t) => !t.completed).length;
          const isVisibleMobile = activeTab === bucket;

          return (
            <div
              key={bucket}
              className={`${
                isVisibleMobile ? 'flex' : 'hidden md:flex'
              } flex-col rounded-xl border border-zinc-200/90 bg-white/60 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/30`}
            >
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                    {BUCKET_META[bucket].label}
                  </h3>
                  <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                    {BUCKET_META[bucket].description}
                  </p>
                </div>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
                  {openCount}
                </span>
              </div>

              {bucketTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-zinc-200 py-8 text-center text-xs text-zinc-400 dark:border-zinc-800 dark:text-zinc-500">
                  All clear
                </div>
              ) : (
                <div className="space-y-2">
                  {bucketTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      onToggleComplete={onToggleComplete}
                      onToggleTop3={onToggleTop3}
                      onMoveBucket={onMoveBucket}
                      onDelete={onDelete}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
