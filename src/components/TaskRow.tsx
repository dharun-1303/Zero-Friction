import { Check, Clock, Pin, Trash2 } from 'lucide-react';
import { BUCKET_META, Bucket, Task } from '../types';
import { formatDaysAgoBadge } from '../utils/date';

interface TaskRowProps {
  task: Task;
  showBucketTag?: boolean;
  onToggleComplete: (id: string) => void;
  onToggleTop3: (id: string) => void;
  onMoveBucket: (id: string, bucket: Bucket) => void;
  onDelete: (id: string) => void;
}

const BUCKET_ORDER: Bucket[] = ['quick', 'personal', 'waiting'];

export function TaskRow({
  task,
  showBucketTag = false,
  onToggleComplete,
  onToggleTop3,
  onMoveBucket,
  onDelete,
}: TaskRowProps) {
  const nextBucket =
    BUCKET_ORDER[(BUCKET_ORDER.indexOf(task.bucket) + 1) % BUCKET_ORDER.length];

  return (
    <div
      className={`group flex items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-all duration-150 ${
        task.completed
          ? 'border-zinc-100 bg-zinc-50/70 dark:border-zinc-800/60 dark:bg-zinc-900/40'
          : 'border-zinc-200/80 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/90 dark:hover:border-zinc-700'
      }`}
    >
      <button
        type="button"
        onClick={() => onToggleComplete(task.id)}
        aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
        className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-all duration-150 active:scale-90 ${
          task.completed
            ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
            : 'border-zinc-300 bg-transparent hover:border-zinc-500 dark:border-zinc-600 dark:hover:border-zinc-400'
        }`}
      >
        {task.completed && <Check className="h-3 w-3 stroke-[2.75]" />}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={`text-sm leading-snug break-words transition-colors ${
            task.completed
              ? 'text-zinc-400 line-through dark:text-zinc-500'
              : 'text-zinc-800 dark:text-zinc-100'
          }`}
        >
          {task.title}
        </p>

        {(task.bucket === 'waiting' || showBucketTag) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {showBucketTag && (
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                {BUCKET_META[task.bucket].shortLabel}
              </span>
            )}
            {task.bucket === 'waiting' && (
              <span
                className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                title={`Created ${new Date(task.createdAt).toLocaleDateString()}`}
              >
                <Clock className="h-2.5 w-2.5" />
                {formatDaysAgoBadge(task.createdAt)}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        {!showBucketTag && (
          <button
            type="button"
            onClick={() => onMoveBucket(task.id, nextBucket)}
            title={`Move to ${BUCKET_META[nextBucket].shortLabel}`}
            className="rounded p-1 text-[10px] font-medium text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            → {BUCKET_META[nextBucket].shortLabel}
          </button>
        )}

        <button
          type="button"
          onClick={() => onToggleTop3(task.id)}
          title={task.isTop3 ? 'Unpin from Top 3' : 'Pin to Top 3'}
          aria-label={task.isTop3 ? 'Unpin from Top 3' : 'Pin to Top 3'}
          className={`rounded p-1 transition-colors ${
            task.isTop3
              ? 'text-zinc-900 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800'
              : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Pin className={`h-3.5 w-3.5 ${task.isTop3 ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => onDelete(task.id)}
          title="Delete task"
          aria-label="Delete task"
          className="rounded p-1 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-zinc-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
