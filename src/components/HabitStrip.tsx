import { Check, Flame } from 'lucide-react';
import { DEFAULT_HABITS, HabitStore } from '../types';

interface HabitStripProps {
  habits: HabitStore;
  onToggle: (habitId: string) => void;
}

export function HabitStrip({ habits, onToggle }: HabitStripProps) {
  const doneCount = DEFAULT_HABITS.filter((h) => habits.completed[h.id]).length;

  return (
    <section aria-label="Daily habits" className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-medium tracking-wide text-zinc-400 uppercase dark:text-zinc-500">
        Habits {doneCount}/{DEFAULT_HABITS.length}
      </span>

      <div className="flex flex-wrap items-center gap-1.5">
        {DEFAULT_HABITS.map((habit) => {
          const isDone = Boolean(habits.completed[habit.id]);
          const streak = habits.streaks[habit.id]?.count ?? 0;

          return (
            <button
              key={habit.id}
              type="button"
              onClick={() => onToggle(habit.id)}
              aria-pressed={isDone}
              className={`group inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all duration-150 active:scale-[0.97] ${
                isDone
                  ? 'border-zinc-900 bg-zinc-900 text-zinc-50 shadow-xs dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200'
              }`}
            >
              <span
                className={`flex h-3.5 w-3.5 items-center justify-center rounded-full transition-colors ${
                  isDone
                    ? 'bg-zinc-50/20 text-current dark:bg-zinc-900/15'
                    : 'border border-zinc-300 dark:border-zinc-700'
                }`}
              >
                {isDone && <Check className="h-2.5 w-2.5 stroke-[2.75]" />}
              </span>
              <span>{habit.label}</span>
              {streak > 0 && (
                <span
                  className={`inline-flex items-center gap-0.5 text-[10px] tabular-nums ${
                    isDone
                      ? 'text-zinc-300 dark:text-zinc-600'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                  title={`${streak}-day streak`}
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
  );
}
