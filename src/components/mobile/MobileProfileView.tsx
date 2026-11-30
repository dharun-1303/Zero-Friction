import { useState } from 'react';
import {
  Archive,
  Check,
  Cloud,
  Moon,
  Pencil,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react';
import { DEFAULT_HABITS, HabitStore, SyncStatus, Task } from '../../types';

interface MobileProfileViewProps {
  displayName: string;
  onChangeDisplayName: (name: string) => void;
  tasks: Task[];
  habits: HabitStore;
  syncStatus: SyncStatus;
  isDark: boolean;
  onToggleTheme: () => void;
  onManualSync: () => void;
  onOpenSettings: () => void;
  onEndOfDayReset: () => void;
}

export function MobileProfileView({
  displayName,
  onChangeDisplayName,
  tasks,
  habits,
  syncStatus,
  isDark,
  onToggleTheme,
  onManualSync,
  onOpenSettings,
  onEndOfDayReset,
}: MobileProfileViewProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);

  const activeTasks = tasks.filter((t) => !t.archived);
  const completedCount = activeTasks.filter((t) => t.completed).length;
  const pendingCount = activeTasks.length - completedCount;
  const habitsDone = DEFAULT_HABITS.filter((h) => habits.completed[h.id]).length;

  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'ZF';

  const saveName = () => {
    onChangeDisplayName(draftName.trim());
    setEditingName(false);
  };

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Profile &amp; Settings
        </h1>
      </header>

      {/* Profile Card */}
      <section className="flex items-center gap-3.5 rounded-3xl border border-zinc-200/70 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white shadow-sm shadow-indigo-600/25">
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          {editingName ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-zinc-300 bg-[#F7F8FC] px-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <button
                type="button"
                onClick={saveName}
                aria-label="Save name"
                className="rounded-xl bg-indigo-600 p-2 text-white"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {displayName.trim() || 'Zero-Friction User'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Personal Focus Workspace
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDraftName(displayName);
                  setEditingName(true);
                }}
                aria-label="Edit display name"
                className="rounded-full p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-zinc-200/70 bg-white p-3.5 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-lg font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
            {pendingCount}
          </p>
          <p className="text-[11px] font-medium text-zinc-500">Pending</p>
        </div>
        <div className="rounded-2xl border border-zinc-200/70 bg-white p-3.5 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {completedCount}
          </p>
          <p className="text-[11px] font-medium text-zinc-500">Done</p>
        </div>
        <div className="rounded-2xl border border-zinc-200/70 bg-white p-3.5 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-lg font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
            {habitsDone}/{DEFAULT_HABITS.length}
          </p>
          <p className="text-[11px] font-medium text-zinc-500">Habits</p>
        </div>
      </section>

      {/* Controls */}
      <section className="divide-y divide-zinc-100 overflow-hidden rounded-3xl border border-zinc-200/70 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
        {/* Theme */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left active:bg-zinc-50 dark:active:bg-zinc-800/50"
        >
          <span className="flex items-center gap-3 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {isDark ? (
              <Moon className="h-4.5 w-4.5 text-indigo-500" />
            ) : (
              <Sun className="h-4.5 w-4.5 text-amber-500" />
            )}
            Appearance
          </span>
          <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {isDark ? 'Dark' : 'Light'}
          </span>
        </button>

        {/* Sync Now */}
        <button
          type="button"
          onClick={() => {
            if (syncStatus === 'unconfigured') {
              onOpenSettings();
            } else {
              onManualSync();
            }
          }}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left active:bg-zinc-50 dark:active:bg-zinc-800/50"
        >
          <span className="flex items-center gap-3 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            <Cloud className="h-4.5 w-4.5 text-indigo-500" />
            Google Sheets Sync
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                syncStatus === 'syncing' ? 'animate-spin' : ''
              }`}
            />
            {syncStatus === 'unconfigured'
              ? 'Setup'
              : syncStatus === 'syncing'
                ? 'Syncing…'
                : syncStatus === 'offline'
                  ? 'Offline'
                  : 'Synced'}
          </span>
        </button>

        {/* Apps Script URL */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left active:bg-zinc-50 dark:active:bg-zinc-800/50"
        >
          <span className="flex items-center gap-3 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            <Settings className="h-4.5 w-4.5 text-zinc-500" />
            Apps Script URL
          </span>
          <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Configure
          </span>
        </button>

        {/* End of Day Reset */}
        <button
          type="button"
          onClick={onEndOfDayReset}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left active:bg-zinc-50 dark:active:bg-zinc-800/50"
        >
          <span className="flex items-center gap-3 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            <Archive className="h-4.5 w-4.5 text-emerald-500" />
            End-of-Day Reset
          </span>
          <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            Archive {completedCount}
          </span>
        </button>
      </section>
    </div>
  );
}
