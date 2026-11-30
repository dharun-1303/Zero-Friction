import { useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Home,
  Plus,
  Star,
  User,
} from 'lucide-react';
import { CreateTaskInput, HabitStore, SyncStatus, Task } from '../../types';
import { MobileCalendarView } from './MobileCalendarView';
import { MobileHomeView } from './MobileHomeView';
import { MobileImportantView } from './MobileImportantView';
import { MobileProfileView } from './MobileProfileView';
import { MobileTasksView } from './MobileTasksView';
import { TaskBottomSheet } from './TaskBottomSheet';

export type MobileTab = 'home' | 'tasks' | 'calendar' | 'important' | 'profile';

const PROFILE_NAME_KEY = 'zff_profile_name';

interface MobileShellProps {
  tasks: Task[];
  habits: HabitStore;
  syncStatus: SyncStatus;
  isDark: boolean;
  onToggleTheme: () => void;
  onToggleHabit: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onToggleTop3: (id: string) => void;
  onCreateTask: (input: CreateTaskInput) => boolean;
  onUpdateTask: (id: string, patch: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onEndOfDayReset: () => void;
  onManualSync: () => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: { id: MobileTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tasks', label: 'My Tasks', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'important', label: 'Important', icon: Star },
  { id: 'profile', label: 'Profile', icon: User },
];

export function MobileShell({
  tasks,
  habits,
  syncStatus,
  isDark,
  onToggleTheme,
  onToggleHabit,
  onToggleComplete,
  onToggleTop3,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onEndOfDayReset,
  onManualSync,
  onOpenSettings,
}: MobileShellProps) {
  const [activeTab, setActiveTab] = useState<MobileTab>('home');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultDueDate, setDefaultDueDate] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string>(() => {
    try {
      return localStorage.getItem(PROFILE_NAME_KEY) || '';
    } catch {
      return '';
    }
  });

  const handleChangeDisplayName = (name: string) => {
    setDisplayName(name);
    try {
      localStorage.setItem(PROFILE_NAME_KEY, name);
    } catch {
      // Ignore storage errors
    }
  };

  const openCreateSheet = (dueDate: string | null = null) => {
    setEditingTask(null);
    setDefaultDueDate(dueDate);
    setSheetOpen(true);
  };

  const openEditSheet = (task: Task) => {
    setEditingTask(task);
    setDefaultDueDate(null);
    setSheetOpen(true);
  };

  return (
    <div className="min-h-dvh bg-[#F7F8FC] pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-zinc-900 md:hidden dark:bg-zinc-950 dark:text-zinc-100">
      <main className="mx-auto max-w-lg px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        {activeTab === 'home' && (
          <MobileHomeView
            tasks={tasks}
            habits={habits}
            displayName={displayName}
            syncStatus={syncStatus}
            onToggleHabit={onToggleHabit}
            onToggleComplete={onToggleComplete}
            onToggleTop3={onToggleTop3}
            onEditTask={openEditSheet}
            onDeleteTask={onDeleteTask}
            onOpenProfile={() => setActiveTab('profile')}
            onSyncTap={() => {
              if (syncStatus === 'unconfigured') {
                onOpenSettings();
              } else {
                onManualSync();
              }
            }}
          />
        )}

        {activeTab === 'tasks' && (
          <MobileTasksView
            tasks={tasks}
            onToggleComplete={onToggleComplete}
            onToggleTop3={onToggleTop3}
            onEditTask={openEditSheet}
            onDeleteTask={onDeleteTask}
            onEndOfDayReset={onEndOfDayReset}
          />
        )}

        {activeTab === 'calendar' && (
          <MobileCalendarView
            tasks={tasks}
            onToggleComplete={onToggleComplete}
            onToggleTop3={onToggleTop3}
            onEditTask={openEditSheet}
            onDeleteTask={onDeleteTask}
            onAddForDate={(dateKey) => openCreateSheet(dateKey)}
          />
        )}

        {activeTab === 'important' && (
          <MobileImportantView
            tasks={tasks}
            onToggleComplete={onToggleComplete}
            onToggleTop3={onToggleTop3}
            onEditTask={openEditSheet}
            onDeleteTask={onDeleteTask}
          />
        )}

        {activeTab === 'profile' && (
          <MobileProfileView
            displayName={displayName}
            onChangeDisplayName={handleChangeDisplayName}
            tasks={tasks}
            habits={habits}
            syncStatus={syncStatus}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onManualSync={onManualSync}
            onOpenSettings={onOpenSettings}
            onEndOfDayReset={onEndOfDayReset}
          />
        )}
      </main>

      {/* Floating Add Button */}
      <button
        type="button"
        onClick={() => openCreateSheet(null)}
        aria-label="Add new task"
        className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/35 transition-transform duration-150 hover:bg-indigo-700 active:scale-90"
      >
        <Plus className="h-6 w-6 stroke-[2.5]" />
      </button>

      {/* Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/80 bg-white/95 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center justify-center gap-1 py-1 transition-all active:scale-95"
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200 ${
                    active
                      ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400'
                      : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 transition-transform duration-200 ${
                      active ? 'scale-105 stroke-[2.25]' : 'stroke-[1.75]'
                    }`}
                  />
                </span>
                <span
                  className={`text-[10px] font-medium transition-colors ${
                    active
                      ? 'font-semibold text-indigo-600 dark:text-indigo-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Add / Edit Bottom Sheet */}
      <TaskBottomSheet
        isOpen={sheetOpen}
        editingTask={editingTask}
        defaultDueDate={defaultDueDate}
        onClose={() => setSheetOpen(false)}
        onCreate={onCreateTask}
        onUpdate={onUpdateTask}
      />
    </div>
  );
}
