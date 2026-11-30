import { useState } from 'react';
import { Archive, Search, X } from 'lucide-react';
import { BUCKET_META, Bucket, Task } from '../../types';
import { MobileTaskCard } from './MobileTaskCard';

type FilterTab = 'all' | Bucket | 'completed';

interface MobileTasksViewProps {
  tasks: Task[];
  onToggleComplete: (id: string) => void;
  onToggleTop3: (id: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onEndOfDayReset: () => void;
}

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'quick', label: BUCKET_META.quick.shortLabel },
  { id: 'personal', label: BUCKET_META.personal.shortLabel },
  { id: 'waiting', label: BUCKET_META.waiting.shortLabel },
  { id: 'completed', label: 'Done' },
];

export function MobileTasksView({
  tasks,
  onToggleComplete,
  onToggleTop3,
  onEditTask,
  onDeleteTask,
  onEndOfDayReset,
}: MobileTasksViewProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');

  const activeTasks = tasks.filter((t) => !t.archived);
  const completedCount = activeTasks.filter((t) => t.completed).length;

  const filtered = activeTasks
    .filter((t) => {
      if (filter === 'completed') return t.completed;
      if (filter !== 'all' && t.bucket !== filter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            My Tasks
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {activeTasks.filter((t) => !t.completed).length} active ·{' '}
            {completedCount} completed
          </p>
        </div>

        {completedCount > 0 && (
          <button
            type="button"
            onClick={onEndOfDayReset}
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white shadow-xs active:scale-95 dark:bg-zinc-100 dark:text-zinc-900"
          >
            <Archive className="h-3.5 w-3.5" />
            Archive ({completedCount})
          </button>
        )}
      </header>

      {/* Search Bar */}
      <div className="relative flex items-center rounded-2xl border border-zinc-200/80 bg-white px-3.5 py-2.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <Search className="mr-2.5 h-4 w-4 text-zinc-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks..."
          className="w-full bg-transparent text-sm text-zinc-900 placeholder-zinc-400 outline-none dark:text-zinc-100"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="rounded-full p-1 text-zinc-400 hover:text-zinc-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Filter Chips */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-zinc-200/80 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Task List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white/60 px-4 py-10 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
          <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
            No matching tasks
          </p>
          <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
            Try switching filters or tap + to create one.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((task) => (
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
    </div>
  );
}
