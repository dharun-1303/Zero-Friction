import { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Task } from '../../types';
import { getLocalDateKey } from '../../utils/date';
import { MobileTaskCard } from './MobileTaskCard';

interface MobileCalendarViewProps {
  tasks: Task[];
  onToggleComplete: (id: string) => void;
  onToggleTop3: (id: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onAddForDate: (dateKey: string) => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function MobileCalendarView({
  tasks,
  onToggleComplete,
  onToggleTop3,
  onEditTask,
  onDeleteTask,
  onAddForDate,
}: MobileCalendarViewProps) {
  const todayKey = getLocalDateKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [showMonthGrid, setShowMonthGrid] = useState<boolean>(true);

  const activeTasks = tasks.filter((t) => !t.archived);

  // Map dateKey -> count of incomplete/total tasks
  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of activeTasks) {
      if (!t.dueDate) continue;
      const list = map.get(t.dueDate) || [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return map;
  }, [activeTasks]);

  // Horizontal 14-day strip centered around selected date
  const stripDates = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const center = new Date(y, (m || 1) - 1, d || 1);
    const items: { key: string; dayName: string; dayNum: number }[] = [];
    for (let offset = -3; offset <= 10; offset++) {
      const dt = new Date(center);
      dt.setDate(center.getDate() + offset);
      items.push({
        key: getLocalDateKey(dt),
        dayName: dt.toLocaleDateString(undefined, { weekday: 'short' }),
        dayNum: dt.getDate(),
      });
    }
    return items;
  }, [selectedDate]);

  // Monthly calendar grid cells
  const monthCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ key: string; day: number } | null> = [];

    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(year, month, day);
      cells.push({ key: getLocalDateKey(dt), day });
    }
    return cells;
  }, [viewMonth]);

  const selectedTasks = (tasksByDate.get(selectedDate) || []).sort(
    (a, b) => Number(a.completed) - Number(b.completed)
  );
  const unscheduledTasks = activeTasks
    .filter((t) => !t.dueDate && !t.completed)
    .slice(0, 5);

  const selectedFormatted = (() => {
    if (selectedDate === todayKey) return 'Today';
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  })();

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Calendar
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {viewMonth.toLocaleDateString(undefined, {
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedDate !== todayKey && (
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setSelectedDate(todayKey);
                setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
              className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              Today
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowMonthGrid((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <CalendarIcon className="h-3.5 w-3.5" />
            {showMonthGrid ? 'Compact' : 'Month'}
          </button>
        </div>
      </header>

      {/* Horizontal Date Selector Strip */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {stripDates.map((item) => {
          const isSelected = item.key === selectedDate;
          const isToday = item.key === todayKey;
          const hasTasks = (tasksByDate.get(item.key)?.length ?? 0) > 0;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSelectedDate(item.key)}
              className={`flex w-12 shrink-0 flex-col items-center rounded-2xl py-2.5 transition-all active:scale-95 ${
                isSelected
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : isToday
                    ? 'border border-indigo-300 bg-indigo-50/70 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300'
                    : 'border border-zinc-200/80 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              <span
                className={`text-[10px] font-medium ${
                  isSelected ? 'text-indigo-100' : 'text-zinc-400'
                }`}
              >
                {item.dayName}
              </span>
              <span className="mt-0.5 text-sm font-bold tabular-nums">
                {item.dayNum}
              </span>
              <span
                className={`mt-1 h-1.5 w-1.5 rounded-full ${
                  hasTasks
                    ? isSelected
                      ? 'bg-white'
                      : 'bg-indigo-500'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Monthly Calendar Grid */}
      {showMonthGrid && (
        <section className="rounded-3xl border border-zinc-200/70 bg-white p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              {viewMonth.toLocaleDateString(undefined, {
                month: 'long',
                year: 'numeric',
              })}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w, idx) => (
              <span
                key={idx}
                className="pb-1 text-[10px] font-semibold text-zinc-400"
              >
                {w}
              </span>
            ))}

            {monthCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const isSelected = cell.key === selectedDate;
              const isToday = cell.key === todayKey;
              const dayTasks = tasksByDate.get(cell.key) || [];
              const hasOpen = dayTasks.some((t) => !t.completed);
              const hasAny = dayTasks.length > 0;

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDate(cell.key)}
                  className={`flex h-9 flex-col items-center justify-center rounded-xl text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 font-semibold text-white'
                      : isToday
                        ? 'bg-indigo-50 font-semibold text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300'
                        : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span className="tabular-nums">{cell.day}</span>
                  <span
                    className={`mt-0.5 h-1 w-1 rounded-full ${
                      hasAny
                        ? isSelected
                          ? 'bg-white'
                          : hasOpen
                            ? 'bg-indigo-500'
                            : 'bg-emerald-500'
                        : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Selected Date Tasks */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
            {selectedFormatted} ({selectedTasks.length})
          </h2>
          <button
            type="button"
            onClick={() => onAddForDate(selectedDate)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Schedule
          </button>
        </div>

        {selectedTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 bg-white/60 px-4 py-6 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No tasks scheduled for {selectedFormatted}.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {selectedTasks.map((task) => (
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

      {/* Unscheduled quick glance */}
      {unscheduledTasks.length > 0 && (
        <section className="space-y-2 pt-1">
          <h2 className="px-0.5 text-xs font-semibold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
            Unscheduled ({unscheduledTasks.length})
          </h2>
          <div className="space-y-2">
            {unscheduledTasks.map((task) => (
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
        </section>
      )}
    </div>
  );
}
