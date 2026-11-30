export type Bucket = 'quick' | 'personal' | 'waiting';
export type Priority = 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  category?: string;
  bucket: Bucket;
  status: TaskStatus;
  priority: Priority;
  isTop3: boolean;
  completed: boolean;
  archived: boolean;
  dueDate?: string | null; // YYYY-MM-DD
  dueTime?: string | null;
  timeSlot?: string | null; // e.g. "14:30 - 15:30" or "14:30"
  reminderOffset?: number | null; // 0, 5, 15, 30, or null
  reminderTime?: string | null; // HH:mm trigger time
  progress: number; // 0..100
  subtasks?: Subtask[];
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  timeSlot?: string | null;
  reminderOffset?: number | null;
  reminderTime?: string | null;
  priority?: Priority;
  bucket?: Bucket;
  status?: TaskStatus;
  isTop3?: boolean;
  subtasks?: Subtask[];
}

export interface HabitDef {
  id: string;
  label: string;
}

export interface HabitStreak {
  count: number;
  lastCompletedDate: string | null;
}

export interface HabitStore {
  date: string; // YYYY-MM-DD in local time
  completed: Record<string, boolean>;
  streaks: Record<string, HabitStreak>;
}

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'unconfigured';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'warning' | 'success';
}

export const DEFAULT_HABITS: HabitDef[] = [
  { id: 'workout', label: 'Workout' },
  { id: 'read', label: 'Read 20m' },
  { id: 'deep_work', label: 'Deep Work' },
  { id: 'hydrate', label: 'Hydrate' },
];

export const BUCKET_META: Record<
  Bucket,
  { label: string; shortLabel: string; description: string }
> = {
  quick: {
    label: 'Quick Wins (<15m)',
    shortLabel: 'Quick Wins',
    description: 'Low-effort tasks under 15 minutes',
  },
  personal: {
    label: 'Personal & Errands',
    shortLabel: 'Personal',
    description: 'General tasks and daily errands',
  },
  waiting: {
    label: 'Waiting On',
    shortLabel: 'Waiting On',
    description: 'Blocked or awaiting someone else',
  },
};
