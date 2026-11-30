import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bucket,
  CreateTaskInput,
  DEFAULT_HABITS,
  HabitStore,
  SyncStatus,
  Task,
  ToastMessage,
} from '../types';
import { getLocalDateKey, getYesterdayDateKey } from '../utils/date';
import { parseQuickCapture } from '../utils/smartTags';
import {
  getActiveGasUrl,
  getFromGas,
  postToGas,
  saveGasUrl,
  serializeTaskForSheet,
} from '../services/gasClient';
import {
  clearTaskReminderStamp,
  syncTaskToPushServer,
} from '../services/notifications';

const TASKS_KEY = 'zff_tasks_v1';
const HABITS_KEY = 'zff_habits_v1';
const PENDING_OPS_KEY = 'zff_pending_ops_v1';

type PendingOp = Record<string, unknown>;

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeStatus(rawStatus: unknown, completed: boolean, progress: number): Task['status'] {
  const s = String(rawStatus || '').toLowerCase().trim();
  if (s === 'done' || s === 'completed') return 'done';
  if (s === 'in_progress' || s === 'in process' || s === 'in progress') return 'in_progress';
  if (s === 'todo') return 'todo';
  return completed ? 'done' : progress > 0 ? 'in_progress' : 'todo';
}

function normalizePriority(rawPriority: unknown, isTop3: boolean): Task['priority'] {
  const p = String(rawPriority || '').toLowerCase().trim();
  if (p === 'high') return 'high';
  if (p === 'low') return 'low';
  if (p === 'medium' || p === 'normal') return 'medium';
  return isTop3 ? 'high' : 'medium';
}

function normalizeBucket(rawBucket: unknown, rawCategory: unknown): Bucket {
  const b = String(rawBucket || rawCategory || '').toLowerCase().trim();
  if (b === 'quick' || b.includes('quick')) return 'quick';
  if (b === 'waiting' || b.includes('wait')) return 'waiting';
  return 'personal';
}

function normalizeDateStr(val: unknown): string | null {
  const s = String(val || '').trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) return null;
  return getLocalDateKey(dt);
}

function normalizeTimeStr(val: unknown): string | null {
  const s = String(val || '').trim();
  if (!s) return null;
  const hhmmMatch = s.match(/^(\d{1,2}):(\d{2})/);
  if (hhmmMatch) {
    return `${hhmmMatch[1].padStart(2, '0')}:${hhmmMatch[2]}`;
  }
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) return null;
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

function normalizeTask(raw: Partial<Task>): Task {
  const completed = Boolean(raw.completed);
  const subtasks = Array.isArray(raw.subtasks) ? raw.subtasks : [];
  let progress = typeof raw.progress === 'number' ? raw.progress : completed ? 100 : 0;
  if (subtasks.length > 0) {
    const done = subtasks.filter((s) => s.done).length;
    progress = Math.round((done / subtasks.length) * 100);
  }
  const status = normalizeStatus(raw.status, completed, progress);
  const bucket = normalizeBucket(raw.bucket, raw.category);

  return {
    id: String(raw.id || generateId()),
    title: String(raw.title || ''),
    description: raw.description || '',
    category: raw.category || bucket,
    bucket,
    status,
    priority: normalizePriority(raw.priority, Boolean(raw.isTop3)),
    isTop3: Boolean(raw.isTop3),
    completed: status === 'done' ? true : completed,
    archived: Boolean(raw.archived),
    dueDate: normalizeDateStr(raw.dueDate),
    dueTime: normalizeTimeStr(raw.dueTime),
    timeSlot: raw.timeSlot || null,
    reminderOffset:
      raw.reminderOffset === null || raw.reminderOffset === undefined || raw.reminderOffset === ('' as unknown)
        ? null
        : Number(raw.reminderOffset),
    reminderTime: normalizeTimeStr(raw.reminderTime),
    progress,
    subtasks,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
    completedAt: raw.completedAt || null,
  };
}

function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((t) => t && !t.archived).map(normalizeTask)
      : [];
  } catch {
    return [];
  }
}

function normalizeHabitStore(raw: HabitStore | null, today: string): HabitStore {
  const yesterday = getYesterdayDateKey();
  const baseStreaks: HabitStore['streaks'] = {};

  for (const h of DEFAULT_HABITS) {
    const existing = raw?.streaks?.[h.id];
    if (
      existing &&
      (existing.lastCompletedDate === today || existing.lastCompletedDate === yesterday)
    ) {
      baseStreaks[h.id] = existing;
    } else {
      baseStreaks[h.id] = { count: 0, lastCompletedDate: existing?.lastCompletedDate ?? null };
    }
  }

  if (raw && raw.date === today) {
    return {
      date: today,
      completed: raw.completed || {},
      streaks: baseStreaks,
    };
  }

  return {
    date: today,
    completed: {},
    streaks: baseStreaks,
  };
}

function loadHabits(): HabitStore {
  const today = getLocalDateKey();
  try {
    const raw = localStorage.getItem(HABITS_KEY);
    if (!raw) return normalizeHabitStore(null, today);
    return normalizeHabitStore(JSON.parse(raw) as HabitStore, today);
  } catch {
    return normalizeHabitStore(null, today);
  }
}

function loadPendingOps(): PendingOp[] {
  try {
    const raw = localStorage.getItem(PENDING_OPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useFocusStore() {
  const [tasks, setTasks] = useState<Task[]>(loadTasks);
  const [habits, setHabits] = useState<HabitStore>(loadHabits);
  const [gasUrl, setGasUrlState] = useState<string>(getActiveGasUrl);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    getActiveGasUrl() ? 'synced' : 'unconfigured'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const pendingOpsRef = useRef<PendingOp[]>(loadPendingOps());
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: generateId(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3500);
    },
    []
  );

  // Persist tasks & habits to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore quota errors
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(HABITS_KEY, JSON.stringify(habits));
    } catch {
      // Ignore quota errors
    }
  }, [habits]);

  const persistPendingOps = useCallback((ops: PendingOp[]) => {
    pendingOpsRef.current = ops;
    try {
      localStorage.setItem(PENDING_OPS_KEY, JSON.stringify(ops));
    } catch {
      // Ignore quota errors
    }
  }, []);

  // Auto-reset habits when local date rolls over
  const checkDateRollover = useCallback(() => {
    const today = getLocalDateKey();
    setHabits((prev) => {
      if (prev.date === today) return prev;
      return normalizeHabitStore(prev, today);
    });
  }, []);

  useEffect(() => {
    const interval = window.setInterval(checkDateRollover, 60_000);
    const onFocus = () => checkDateRollover();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [checkDateRollover]);

  const sendOp = useCallback(
    async (op: PendingOp) => {
      const url = getActiveGasUrl();
      if (!url) {
        setSyncStatus('unconfigured');
        return;
      }

      setSyncStatus('syncing');
      try {
        await postToGas(url, {
          ...op,
          date: getLocalDateKey(),
        });
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        persistPendingOps([...pendingOpsRef.current, op]);
        setSyncStatus('offline');
        const msg = err instanceof Error ? err.message : 'Sync failed';
        showToast(`Sheet sync error: ${msg}`, 'warning');
      }
    },
    [persistPendingOps, showToast]
  );

  const manualSync = useCallback(
    async (overrideUrl?: string) => {
      const url = (overrideUrl ?? getActiveGasUrl()).trim();
      if (!url) {
        setSyncStatus('unconfigured');
        return;
      }

      setSyncStatus('syncing');
      const today = getLocalDateKey();

      try {
        const queue = [...pendingOpsRef.current];
        if (queue.length > 0) {
          for (const op of queue) {
            await postToGas(url, { ...op, date: today });
          }
          persistPendingOps([]);
        }

        const res = await getFromGas(url);

        if (Array.isArray(res.tasks)) {
          setTasks(res.tasks.filter((t) => t && !t.archived).map(normalizeTask));
        }
        if (res.habits && typeof res.habits === 'object') {
          setHabits((prev) => ({
            ...normalizeHabitStore(prev, today),
            completed: { ...prev.completed, ...res.habits },
          }));
        }

        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        setSyncStatus('offline');
        const msg = err instanceof Error ? err.message : 'Could not reach Google Sheets';
        showToast(`Sheet sync error: ${msg}`, 'warning');
      }
    },
    [persistPendingOps, showToast]
  );

  // Initial sync on mount & when browser comes back online
  useEffect(() => {
    if (gasUrl) {
      void manualSync(gasUrl);
    }
    const handleOnline = () => {
      if (getActiveGasUrl()) {
        void manualSync();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [gasUrl, manualSync]);

  const updateGasUrl = useCallback(
    async (newUrl: string) => {
      saveGasUrl(newUrl);
      const active = getActiveGasUrl();
      setGasUrlState(active);
      if (!active) {
        setSyncStatus('unconfigured');
        showToast('Backend URL cleared. Running in local-only mode.', 'info');
        return;
      }

      // Push current local tasks & habits first so nothing local is lost
      setSyncStatus('syncing');
      try {
        await postToGas(active, {
          action: 'syncAll',
          tasks,
          date: getLocalDateKey(),
          habits: habits.completed,
        });
        persistPendingOps([]);
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
        showToast('Connected & synced with Google Sheets.', 'success');
      } catch {
        setSyncStatus('offline');
        showToast('Saved URL, but could not reach Apps Script yet.', 'warning');
      }
    },
    [habits.completed, persistPendingOps, showToast, tasks]
  );

  const addTask = useCallback(
    (rawInput: string): boolean => {
      const parsed = parseQuickCapture(rawInput);
      if (!parsed.title) return false;

      const activeTop3Count = tasks.filter((t) => !t.archived && t.isTop3).length;
      let isTop3 = false;

      if (parsed.wantsTop3) {
        if (activeTop3Count < 3) {
          isTop3 = true;
        } else {
          showToast(
            'Top 3 Focus is full (3/3). Added to your bucket instead.',
            'warning'
          );
        }
      }

      const now = new Date().toISOString();
      const newTask: Task = {
        id: generateId(),
        title: parsed.title,
        description: '',
        category: parsed.bucket,
        bucket: parsed.bucket,
        status: 'todo',
        priority: isTop3 ? 'high' : 'medium',
        isTop3,
        completed: false,
        archived: false,
        progress: 0,
        subtasks: [],
        createdAt: now,
        updatedAt: now,
        completedAt: null,
      };

      setTasks((prev) => [newTask, ...prev]);
      void sendOp({ action: 'ADD', task: serializeTaskForSheet(newTask) });
      return true;
    },
    [sendOp, showToast, tasks]
  );

  const createTask = useCallback(
    (input: CreateTaskInput): boolean => {
      const parsed = parseQuickCapture(input.title);
      const cleanTitle = parsed.title || input.title.trim();
      if (!cleanTitle) return false;

      const activeTop3Count = tasks.filter((t) => !t.archived && t.isTop3).length;
      const wantsTop3 = Boolean(input.isTop3 || parsed.wantsTop3);
      let isTop3 = false;

      if (wantsTop3) {
        if (activeTop3Count < 3) {
          isTop3 = true;
        } else {
          showToast(
            'Top 3 Focus is full (3/3). Added to your bucket instead.',
            'warning'
          );
        }
      }

      const resolvedBucket =
        input.bucket ?? (parsed.bucket !== 'personal' ? parsed.bucket : 'personal');
      const subtasks = input.subtasks || [];
      const progress =
        subtasks.length > 0
          ? Math.round((subtasks.filter((s) => s.done).length / subtasks.length) * 100)
          : input.status === 'done'
            ? 100
            : input.status === 'in_progress'
              ? 50
              : 0;
      const status = input.status || 'todo';
      const now = new Date().toISOString();
      const newTask: Task = {
        id: generateId(),
        title: cleanTitle,
        description: input.description?.trim() || '',
        category: resolvedBucket,
        dueDate: input.dueDate || null,
        dueTime: input.dueTime || null,
        timeSlot: input.timeSlot || null,
        reminderOffset:
          input.reminderOffset === undefined ? null : input.reminderOffset,
        reminderTime: input.reminderTime || null,
        priority: input.priority || (isTop3 ? 'high' : 'medium'),
        bucket: resolvedBucket,
        status,
        isTop3,
        completed: status === 'done',
        archived: false,
        progress,
        subtasks,
        createdAt: now,
        updatedAt: now,
        completedAt: status === 'done' ? now : null,
      };

      setTasks((prev) => [newTask, ...prev]);
      void sendOp({ action: 'ADD', task: serializeTaskForSheet(newTask) });
      void syncTaskToPushServer(newTask);
      showToast('Task added', 'success');
      return true;
    },
    [sendOp, showToast, tasks]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;

      let nextIsTop3 = patch.isTop3 ?? target.isTop3;
      if (patch.isTop3 && !target.isTop3) {
        const activeTop3Count = tasks.filter((t) => !t.archived && t.isTop3).length;
        if (activeTop3Count >= 3) {
          showToast(
            'Top 3 Focus is capped at 3 tasks. Complete or unpin one first.',
            'warning'
          );
          nextIsTop3 = false;
        }
      }

      const now = new Date().toISOString();
      const mergedSubtasks = patch.subtasks ?? target.subtasks ?? [];
      let nextProgress = patch.progress ?? target.progress ?? 0;
      let nextStatus = patch.status ?? target.status;

      if (patch.subtasks) {
        if (mergedSubtasks.length > 0) {
          const doneCount = mergedSubtasks.filter((s) => s.done).length;
          nextProgress = Math.round((doneCount / mergedSubtasks.length) * 100);
          nextStatus =
            nextProgress === 100 ? 'done' : nextProgress > 0 ? 'in_progress' : 'todo';
        }
      } else if (patch.status && patch.status !== target.status) {
        if (patch.status === 'done') nextProgress = 100;
        else if (patch.status === 'todo') nextProgress = 0;
        else if (patch.status === 'in_progress' && nextProgress === 0) nextProgress = 50;
      } else if (patch.progress !== undefined && patch.status === undefined) {
        nextProgress = Math.max(0, Math.min(100, Math.round(patch.progress)));
        nextStatus =
          nextProgress === 100 ? 'done' : nextProgress > 0 ? 'in_progress' : 'todo';
      }

      const nextCompleted =
        patch.completed !== undefined ? patch.completed : nextStatus === 'done';
      if (patch.completed !== undefined && patch.status === undefined) {
        nextStatus = nextCompleted ? 'done' : 'todo';
        if (mergedSubtasks.length === 0) {
          nextProgress = nextCompleted ? 100 : 0;
        }
      }

      const nextBucket = patch.bucket ?? target.bucket;
      const updated: Task = {
        ...target,
        ...patch,
        bucket: nextBucket,
        category: patch.category ?? nextBucket,
        isTop3: nextIsTop3,
        subtasks: mergedSubtasks,
        progress: nextProgress,
        status: nextStatus,
        completed: nextCompleted,
        completedAt: nextCompleted ? target.completedAt || now : null,
        updatedAt: now,
      };

      if (
        patch.reminderTime !== undefined ||
        patch.dueTime !== undefined ||
        patch.dueDate !== undefined
      ) {
        clearTaskReminderStamp(id);
      }

      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      void sendOp({ action: 'UPDATE', task: serializeTaskForSheet(updated) });
      void syncTaskToPushServer(updated);
      showToast('Task updated', 'success');
    },
    [sendOp, showToast, tasks]
  );

  const toggleTask = useCallback(
    (id: string) => {
      let updatedTask: Task | null = null;
      const now = new Date().toISOString();

      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const nextCompleted = !t.completed;
          const subs = t.subtasks || [];
          const nextProgress =
            nextCompleted
              ? 100
              : subs.length > 0
                ? Math.round((subs.filter((s) => s.done).length / subs.length) * 100)
                : 0;
          updatedTask = {
            ...t,
            completed: nextCompleted,
            status: nextCompleted ? 'done' : nextProgress > 0 ? 'in_progress' : 'todo',
            progress: nextProgress,
            completedAt: nextCompleted ? now : null,
            updatedAt: now,
          };
          return updatedTask;
        })
      );

      if (updatedTask) {
        void sendOp({ action: 'UPDATE', task: serializeTaskForSheet(updatedTask) });
      }
    },
    [sendOp]
  );

  const toggleTop3 = useCallback(
    (id: string) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;

      const activeTop3Count = tasks.filter((t) => !t.archived && t.isTop3).length;
      if (!target.isTop3 && activeTop3Count >= 3) {
        showToast(
          'Top 3 Focus is capped at 3 tasks. Complete or unpin one first.',
          'warning'
        );
        return;
      }

      const updated: Task = {
        ...target,
        isTop3: !target.isTop3,
        updatedAt: new Date().toISOString(),
      };

      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      void sendOp({ action: 'UPDATE', task: serializeTaskForSheet(updated) });
    },
    [sendOp, showToast, tasks]
  );

  const moveTaskBucket = useCallback(
    (id: string, bucket: Bucket) => {
      let updatedTask: Task | null = null;
      const now = new Date().toISOString();

      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          updatedTask = { ...t, bucket, category: bucket, updatedAt: now };
          return updatedTask;
        })
      );

      if (updatedTask) {
        void sendOp({ action: 'UPDATE', task: serializeTaskForSheet(updatedTask) });
      }
    },
    [sendOp]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const target = tasks.find((t) => t.id === id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      void sendOp({
        action: 'DELETE',
        task: target ? serializeTaskForSheet(target) : { id },
      });
    },
    [sendOp, tasks]
  );

  const endOfDayReset = useCallback(() => {
    const completedIds = tasks
      .filter((t) => !t.archived && t.completed)
      .map((t) => t.id);

    if (completedIds.length === 0) {
      showToast('No completed tasks to archive yet.', 'info');
      return;
    }

    setTasks((prev) => prev.filter((t) => !t.completed));
    void sendOp({ action: 'archiveCompleted', ids: completedIds });
    showToast(
      `Archived ${completedIds.length} completed ${
        completedIds.length === 1 ? 'task' : 'tasks'
      }. Active tasks rolled over.`,
      'success'
    );
  }, [sendOp, showToast, tasks]);

  const toggleHabit = useCallback(
    (habitId: string) => {
      const today = getLocalDateKey();
      const yesterday = getYesterdayDateKey();
      let nextDone = false;

      setHabits((prev) => {
        const normalized = normalizeHabitStore(prev, today);
        nextDone = !normalized.completed[habitId];
        const prevStreak = normalized.streaks[habitId] || {
          count: 0,
          lastCompletedDate: null,
        };

        let nextCount = prevStreak.count;
        let nextLastDate = prevStreak.lastCompletedDate;

        if (nextDone) {
          if (prevStreak.lastCompletedDate !== today) {
            nextCount =
              prevStreak.lastCompletedDate === yesterday ? prevStreak.count + 1 : 1;
            nextLastDate = today;
          }
        } else if (prevStreak.lastCompletedDate === today) {
          nextCount = Math.max(0, prevStreak.count - 1);
          nextLastDate = nextCount > 0 ? yesterday : null;
        }

        return {
          date: today,
          completed: {
            ...normalized.completed,
            [habitId]: nextDone,
          },
          streaks: {
            ...normalized.streaks,
            [habitId]: {
              count: nextCount,
              lastCompletedDate: nextLastDate,
            },
          },
        };
      });

      void sendOp({
        action: 'toggleHabit',
        date: today,
        habitId,
        done: nextDone,
      });
    },
    [sendOp]
  );

  return {
    tasks,
    habits,
    gasUrl,
    syncStatus,
    lastSyncedAt,
    toast,
    dismissToast: () => setToast(null),
    addTask,
    createTask,
    updateTask,
    toggleTask,
    toggleTop3,
    moveTaskBucket,
    deleteTask,
    endOfDayReset,
    toggleHabit,
    manualSync,
    updateGasUrl,
  };
}
