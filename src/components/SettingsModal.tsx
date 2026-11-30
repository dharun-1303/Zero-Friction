import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Download,
  FlaskConical,
  Smartphone,
  X,
} from 'lucide-react';
import {
  getEnvGasUrl,
  getSavedGasUrl,
  testSheetConnection,
} from '../services/gasClient';
import {
  enableWebPushNotifications,
  fireTestNotification,
  getNotificationUiState,
  NotificationUiState,
} from '../services/notifications';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveUrl: (url: string) => Promise<void>;
  onNotifStateChange?: (state: NotificationUiState) => void;
  canInstall?: boolean;
  isIosTipVisible?: boolean;
  onInstallApp?: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  onSaveUrl,
  onNotifStateChange,
  canInstall = false,
  isIosTipVisible = false,
  onInstallApp,
}: SettingsModalProps) {
  const envUrl = getEnvGasUrl();
  const [urlInput, setUrlInput] = useState<string>(() => getSavedGasUrl() || envUrl);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [notifState, setNotifState] = useState<NotificationUiState>(
    getNotificationUiState
  );
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleEnableNotifications = async () => {
    const res = await enableWebPushNotifications();
    const next = getNotificationUiState();
    setNotifState(next);
    onNotifStateChange?.(next);
    setNotifStatus(res.message);
  };

  const handleTestNotification = async () => {
    const res = await fireTestNotification();
    setNotifStatus(res.message);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveUrl(urlInput);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testSheetConnection(urlInput);
      setTestResult(result);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2022]/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="settings-title"
            className="text-base font-bold text-[#1E2022]"
          >
            Backend Sync Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-[#F5F6F8] hover:text-[#1E2022]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="gas-url-input"
              className="mb-1.5 block text-xs font-semibold text-zinc-700"
            >
              Google Apps Script Web App URL
            </label>
            <input
              id="gas-url-input"
              type="url"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setTestResult(null);
              }}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full rounded-2xl bg-[#F5F6F8] px-3.5 py-2.5 text-xs font-medium text-[#1E2022] placeholder-zinc-400 outline-none focus:ring-2 focus:ring-[#1E2022]/15"
            />
            <p className="mt-1.5 text-[11px] text-zinc-500">
              {envUrl
                ? 'VITE_GAS_URL is configured via environment. Saving a URL here overrides it in localStorage.'
                : 'Stored locally in your browser (localStorage). Leave blank for local-only mode.'}
            </p>
          </div>

          {/* Diagnostic Test Save & Read */}
          <div className="space-y-2.5 rounded-2xl bg-[#F5F6F8] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#1E2022]">
                  Diagnostic Check
                </p>
                <p className="text-[11px] text-zinc-500">
                  Writes a test row via POST and reads it back via GET.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleTestConnection()}
                disabled={testing || !urlInput.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1E2022] px-3.5 py-2 text-xs font-bold text-white transition-transform hover:bg-zinc-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                {testing ? 'Testing…' : 'Test Save & Read'}
              </button>
            </div>

            {testResult && (
              <div
                role="status"
                className={`flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                  testResult.ok
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span className="break-words">{testResult.message}</span>
              </div>
            )}
          </div>

          {/* Browser Notifications & Web Push */}
          <div className="space-y-2.5 rounded-2xl bg-[#F5F6F8] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#1E2022]" />
                <div>
                  <p className="text-xs font-bold text-[#1E2022]">
                    Notifications
                  </p>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      notifState === 'active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : notifState === 'blocked'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-white text-zinc-600'
                    }`}
                  >
                    {notifState === 'active'
                      ? 'Notifications Active'
                      : notifState === 'blocked'
                        ? 'Permission Blocked'
                        : 'Enable Alerts'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleTestNotification()}
                  className="rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#1E2022] shadow-xs hover:bg-zinc-100"
                >
                  Test Notification
                </button>
                <button
                  type="button"
                  onClick={() => void handleEnableNotifications()}
                  className="rounded-full bg-[#1E2022] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-zinc-800"
                >
                  {notifState === 'active' ? 'Sync Push' : 'Enable'}
                </button>
              </div>
            </div>
            {notifStatus && (
              <p className="text-[11px] font-medium text-zinc-600">
                {notifStatus}
              </p>
            )}
          </div>

          {/* Install App (Android/Desktop) or iOS Home Screen Tip */}
          {(canInstall || isIosTipVisible) && (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F5F6F8] p-3.5">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[#1E2022]" />
                <p className="text-[11px] font-medium text-zinc-600">
                  {canInstall
                    ? 'Install Zero-Friction Focus as an app.'
                    : 'On iPhone: tap Share → Add to Home Screen'}
                </p>
              </div>
              {canInstall && onInstallApp && (
                <button
                  type="button"
                  onClick={onInstallApp}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1E2022] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-zinc-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Install App
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#F5F6F8] px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#1E2022] px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {saving ? 'Syncing…' : 'Save & Sync'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
