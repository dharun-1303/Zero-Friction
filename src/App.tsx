import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing, Calendar, Home, Plus, RefreshCw, X } from 'lucide-react';
import { SettingsModal } from './components/SettingsModal';
import { AddTaskModal } from './components/pastel/AddTaskModal';
import { PastelBoardView } from './components/pastel/PastelBoardView';
import { PastelHomeView } from './components/pastel/PastelHomeView';
import { TaskDetailModal } from './components/pastel/TaskDetailModal';
import { useFocusStore } from './hooks/useFocusStore';
import { useInstallPrompt } from './hooks/useInstallPrompt';
import {
  clearTaskReminderStamp,
  enableWebPushNotifications,
  findDueTaskReminder,
  getNotificationUiState,
  NotificationUiState,
  playReminderChime,
} from './services/notifications';
import { Bucket, CreateTaskInput, Task, TaskStatus } from './types';
import { addMinutesToHHMM } from './utils/date';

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
  const [notifState, setNotifState] = useState<NotificationUiState>(
    getNotificationUiState
  );
  const [activeAlertTask, setActiveAlertTask] = useState<Task | null>(null);
  const { canInstall, isIosTipVisible, promptInstall } = useInstallPrompt();

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;

  // Keep refs of current UI layers so hardware/browser Back button steps back cleanly
  const uiStateRef = useRef({
    view,
    selectedTaskId,
    addModalOpen,
    settingsOpen,
  });
  uiStateRef.current = { view, selectedTaskId, addModalOpen, settingsOpen };
  const historyDepthRef = useRef(0);

  const pushLayerHistory = useCallback(() => {
    historyDepthRef.current += 1;
    window.history.pushState({ zffDepth: historyDepthRef.current }, '');
  }, []);

  const popLayerOrClose = useCallback((fallbackClose: () => void) => {
    if (historyDepthRef.current > 0) {
      window.history.back();
    } else {
      fallbackClose();
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      if (historyDepthRef.current > 0) {
        historyDepthRef.current -= 1;
      }
      const cur = uiStateRef.current;
      if (cur.settingsOpen) {
        setSettingsOpen(false);
      } else if (cur.addModalOpen) {
        setAddModalOpen(false);
      } else if (cur.selectedTaskId) {
        setSelectedTaskId(null);
      } else if (cur.view === 'board') {
        setView('home');
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToBoard = useCallback(() => {
    if (uiStateRef.current.view !== 'board') {
      pushLayerHistory();
      setView('board');
    }
  }, [pushLayerHistory]);

  const navigateToHome = useCallback(() => {
    if (uiStateRef.current.view === 'board') {
      popLayerOrClose(() => setView('home'));
    }
  }, [popLayerOrClose]);

  const openTaskDetail = useCallback(
    (task: Task) => {
      if (!uiStateRef.current.selectedTaskId) {
        pushLayerHistory();
      }
      setSelectedTaskId(task.id);
    },
    [pushLayerHistory]
  );

  const openSettings = useCallback(() => {
    if (!uiStateRef.current.settingsOpen) {
      pushLayerHistory();
    }
    setSettingsOpen(true);
  }, [pushLayerHistory]);

  // Background 15s check for today's incomplete tasks hitting reminderTime
  useEffect(() => {
    const check = () => {
      const due = findDueTaskReminder(tasks);
      if (due) {
        playReminderChime();
        setActiveAlertTask(due);
      }
    };
    check();
    const id = window.setInterval(check, 15_000);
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
        if (!uiStateRef.current.addModalOpen) {
          pushLayerHistory();
        }
        setAddModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pushLayerHistory]);

  const openAddModal = (title = '', dueDate: string | null = null) => {
    setPrefillTitle(title);
    setDefaultDueDate(dueDate);
    if (!uiStateRef.current.addModalOpen) {
      pushLayerHistory();
    }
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

  const handleEnableNotifications = async () => {
    await enableWebPushNotifications();
    setNotifState(getNotificationUiState());
  };

  const handleSnooze10m = () => {
    if (!activeAlertTask) return;
    const base =
      activeAlertTask.reminderTime ||
      activeAlertTask.dueTime ||
      `${String(new Date().getHours()).padStart(2, '0')}:${String(
        new Date().getMinutes()
      ).padStart(2, '0')}`;
    const nextReminder = addMinutesToHHMM(base, 10);
    clearTaskReminderStamp(activeAlertTask.id);
    updateTask(activeAlertTask.id, { reminderTime: nextReminder });
    setActiveAlertTask(null);
  };

  const handleAlertMarkDone = () => {
    if (!activeAlertTask) return;
    updateTask(activeAlertTask.id, { status: 'done', completed: true });
    setActiveAlertTask(null);
  };

  return (
    <div className="min-h-dvh bg-[#F5F6F8] pb-[calc(6rem+env(safe-area-inset-bottom))] text-[#1E2022]">
      {/* Top Floating Live Reminder Alert Banner */}
      {activeAlertTask && (
        <div
          role="alert"
          className="fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-50 mx-auto flex max-w-md flex-col gap-2.5 rounded-3xl bg-[#1E2022] p-4 text-white shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF9F43] text-[#1E2022]">
                <BellRing className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#FF9F43] uppercase">
                  Reminder
                </p>
                <p className="text-sm font-bold leading-snug">
                  {activeAlertTask.title}
                </p>
                {activeAlertTask.timeSlot && (
                  <p className="text-xs text-zinc-300">
                    Starts at {activeAlertTask.timeSlot}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveAlertTask(null)}
              aria-label="Dismiss reminder"
              className="rounded-full p-1 text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleSnooze10m}
              className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/25"
            >
              Snooze 10m
            </button>
            <button
              type="button"
              onClick={handleAlertMarkDone}
              className="rounded-full bg-[#FF9F43] px-3.5 py-1.5 text-xs font-bold text-[#1E2022] hover:brightness-95"
            >
              Mark Done
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-md px-4 pt-[max(1.25rem,env(safe-area-inset-top))] md:max-w-4xl md:px-6 md:pt-7">
        {view === 'home' ? (
          <PastelHomeView
            tasks={tasks}
            habits={habits}
            syncStatus={syncStatus}
            notifState={notifState}
            canInstall={canInstall}
            onInstallApp={() => void promptInstall()}
            onEnableNotifications={() => void handleEnableNotifications()}
            onToggleHabit={toggleHabit}
            onToggleComplete={toggleTask}
            onSelectTask={openTaskDetail}
            onOpenAddModal={(title) => openAddModal(title || '', null)}
            onOpenBoard={navigateToBoard}
            onOpenSettings={openSettings}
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
            onSelectTask={openTaskDetail}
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
            onClick={navigateToHome}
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
            onClick={navigateToBoard}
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
                openSettings();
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
        onClose={() => popLayerOrClose(() => setAddModalOpen(false))}
        onCreate={handleCreateTask}
      />

      {/* Task Detail & Analytics Modal */}
      <TaskDetailModal
        task={selectedTask}
        onClose={() => popLayerOrClose(() => setSelectedTaskId(null))}
        onUpdateTask={handleUpdateTask}
        onToggleTop3={toggleTop3}
        onDeleteTask={deleteTask}
      />

      {/* Sync & Notifications Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => popLayerOrClose(() => setSettingsOpen(false))}
        onSaveUrl={updateGasUrl}
        onNotifStateChange={setNotifState}
        canInstall={canInstall}
        isIosTipVisible={isIosTipVisible}
        onInstallApp={() => void promptInstall()}
      />
    </div>
  );
}

export default App;
