import { useEffect, useState } from 'react';
import { Calendar, Home, Plus, RefreshCw, X } from 'lucide-react';
import { SettingsModal } from './components/SettingsModal';
import { AddTaskModal } from './components/pastel/AddTaskModal';
import { PastelBoardView } from './components/pastel/PastelBoardView';
import { PastelHomeView } from './components/pastel/PastelHomeView';
import { TaskDetailModal } from './components/pastel/TaskDetailModal';
import { useFocusStore } from './hooks/useFocusStore';
import { checkDueTaskReminders } from './services/notifications';
import { Bucket, CreateTaskInput, Task, TaskStatus } from './types';

type ActiveView = 'home' | 'board';

export function App() {
  const {
    tasks,
    habits,
    syncStatus,
    toast,
    dismissToast,
    createTask,
    updateTask,
    toggleTask,
    toggleTop3,
    deleteTask,
    endOfDayReset,
    toggleHabit,
    manualSync,
    updateGasUrl,
  } = useFocusStore();

  const [view, setView] = useState<ActiveView>('home');
  const [bucketFilter, setBucketFilter] = useState<Bucket | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<TaskStatus>('todo');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [prefillTitle, setPrefillTitle] = useState('');
  const [defaultDueDate, setDefaultDueDate] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;

  // Periodic browser reminder check for tasks with dueDate + dueTime
  useEffect(() => {
    checkDueTaskReminders(tasks);
    const id = window.setInterval(() => checkDueTaskReminders(tasks), 30_000);
    return () => window.clearInterval(id);
  }, [tasks]);

  // Keyboard shortcut: '/' or 'n' opens quick-add modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '/' || e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setPrefillTitle('');
        setDefaultDueDate(null);
        setAddModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openAddModal = (title = '', dueDate: string | null = null) => {
    setPrefillTitle(title);
    setDefaultDueDate(dueDate);
    setAddModalOpen(true);
  };

  const handleCreateTask = (input: CreateTaskInput): boolean => {
    const ok = createTask(input);
    if (ok) {
      const resolvedBucket: Bucket =
        input.bucket ||
        (input.title.toLowerCase().includes('#quick')
          ? 'quick'
          : input.title.toLowerCase().includes('@wait')
            ? 'waiting'
            : 'personal');
      setBucketFilter(resolvedBucket);
      setStatusFilter(input.status || 'todo');
    }
    return ok;
  };

  const handleUpdateTask = (id: string, patch: Partial<Task>) => {
    updateTask(id, patch);
    if (patch.bucket) {
      setBucketFilter(patch.bucket);
    }
    if (patch.status) {
      setStatusFilter(patch.status);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F6F8] pb-[calc(6rem+env(safe-area-inset-bottom))] text-[#1E2022]">
      <main className="mx-auto max-w-md px-4 pt-[max(1.25rem,env(safe-area-inset-top))] md:max-w-4xl md:px-6 md:pt-7">
        {view === 'home' ? (
          <PastelHomeView
            tasks={tasks}
            habits={habits}
            syncStatus={syncStatus}
            onToggleHabit={toggleHabit}
            onToggleComplete={toggleTask}
            onSelectTask={(t) => setSelectedTaskId(t.id)}
            onOpenAddModal={(title) => openAddModal(title || '', null)}
            onOpenBoard={() => setView('board')}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        ) : (
          <PastelBoardView
            tasks={tasks}
            bucketFilter={bucketFilter}
            onChangeBucketFilter={setBucketFilter}
            statusFilter={statusFilter}
            onChangeStatusFilter={setStatusFilter}
            onToggleComplete={toggleTask}
            onUpdateTask={handleUpdateTask}
            onSelectTask={(t) => setSelectedTaskId(t.id)}
            onOpenAddModal={(title, due) => openAddModal(title || '', due ?? null)}
            onEndOfDayReset={endOfDayReset}
          />
        )}
      </main>

      {/* Bottom Floating Pill Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-4"
      >
        <div className="flex items-center gap-1.5 rounded-full bg-white p-1.5 shadow-[0_8px_30px_rgba(30,32,34,0.12)]">
          <button
            type="button"
            onClick={() => setView('home')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition-all active:scale-95 ${
              view === 'home'
                ? 'bg-[#1E2022] text-white'
                : 'text-zinc-500 hover:bg-[#F5F6F8] hover:text-[#1E2022]'
            }`}
          >
            <Home className="h-4 w-4" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => setView('board')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition-all active:scale-95 ${
              view === 'board'
                ? 'bg-[#1E2022] text-white'
                : 'text-zinc-500 hover:bg-[#F5F6F8] hover:text-[#1E2022]'
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span>Calendar</span>
          </button>

          <button
            type="button"
            onClick={() => openAddModal('', null)}
            aria-label="Add task"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FF9F43] text-[#1E2022] shadow-xs transition-transform hover:brightness-95 active:scale-90"
          >
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (syncStatus === 'unconfigured') {
                setSettingsOpen(true);
              } else {
                void manualSync();
              }
            }}
            aria-label="Sync with Google Sheets"
            title={
              syncStatus === 'unconfigured'
                ? 'Configure Google Sheets Sync'
                : `Sync status: ${syncStatus}`
            }
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F6F8] text-[#1E2022] transition-transform active:scale-90"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                syncStatus === 'syncing' ? 'animate-spin' : ''
              }`}
            />
          </button>
        </div>
      </nav>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-20 left-4 z-50 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl bg-[#1E2022] px-4 py-3 text-xs font-semibold text-white shadow-xl"
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="rounded-full p-0.5 text-zinc-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Add Task Modal */}
      <AddTaskModal
        isOpen={addModalOpen}
        prefillTitle={prefillTitle}
        defaultDueDate={defaultDueDate}
        onClose={() => setAddModalOpen(false)}
        onCreate={handleCreateTask}
      />

      {/* Task Detail & Analytics Modal */}
      <TaskDetailModal
        task={selectedTask}
        onClose={() => setSelectedTaskId(null)}
        onUpdateTask={handleUpdateTask}
        onToggleTop3={toggleTop3}
        onDeleteTask={deleteTask}
      />

      {/* Sync Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaveUrl={updateGasUrl}
      />
    </div>
  );
}

export default App;
