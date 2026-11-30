import { Task } from '../types';

const GAS_URL_STORAGE_KEY = 'zff_gas_url';

export interface GasResponse {
  status?: string;
  ok?: boolean;
  message?: string;
  error?: string;
  tasks?: Partial<Task>[];
  habits?: Record<string, boolean>;
  serverTime?: string;
}

export function getEnvGasUrl(): string {
  return (import.meta.env.VITE_GAS_URL as string | undefined)?.trim() || '';
}

export function getSavedGasUrl(): string {
  try {
    return localStorage.getItem(GAS_URL_STORAGE_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function getActiveGasUrl(): string {
  return getSavedGasUrl() || getEnvGasUrl();
}

export function saveGasUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (trimmed) {
      localStorage.setItem(GAS_URL_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(GAS_URL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function assertGasSuccess(data: GasResponse): GasResponse {
  if (data.status === 'error' || data.ok === false) {
    throw new Error(data.message || data.error || 'Apps Script returned an error');
  }
  if (data.status !== 'ok' && data.ok !== true && !Array.isArray(data.tasks)) {
    throw new Error(data.message || data.error || 'Unexpected Apps Script response');
  }
  return data;
}

export function serializeTaskForSheet(task: Task): Record<string, unknown> {
  return {
    id: task.id,
    title: task.title,
    description: task.description || '',
    category: task.category || task.bucket || 'personal',
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate || '',
    timeSlot: task.timeSlot || '',
    reminderOffset:
      task.reminderOffset === null || task.reminderOffset === undefined
        ? null
        : Number(task.reminderOffset),
    reminderTime: task.reminderTime || '',
    progress: typeof task.progress === 'number' ? task.progress : 0,
    bucket: task.bucket,
    isTop3: Boolean(task.isTop3),
    completed: Boolean(task.completed),
    archived: Boolean(task.archived),
    subtasks: task.subtasks || [],
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    completedAt: task.completedAt || '',
  };
}

/**
 * Fetches tasks from Google Apps Script using a plain GET request
 * with NO custom headers to avoid CORS preflight.
 */
export async function getFromGas(url: string): Promise<GasResponse> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET failed with HTTP ${response.status}`);
  }
  const data = (await response.json()) as GasResponse;
  console.log('[Sheets Sync] Response:', data);
  return assertGasSuccess(data);
}

/**
 * Sends a POST request to Google Apps Script using text/plain;charset=utf-8
 * and redirect: "follow" to avoid CORS preflight OPTIONS requests.
 */
export async function postToGas(
  url: string,
  payload: Record<string, unknown>
): Promise<GasResponse> {
  console.log('[Sheets Sync] Sending payload:', payload);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    redirect: 'follow',
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`POST failed with HTTP ${response.status}`);
  }

  const data = (await response.json()) as GasResponse;
  console.log('[Sheets Sync] Response:', data);
  return assertGasSuccess(data);
}

/**
 * Diagnostic: writes a test task via POST (ADD) and verifies it is returned via GET.
 */
export async function testSheetConnection(
  url: string
): Promise<{ ok: boolean; message: string }> {
  const trimmed = url.trim();
  if (!trimmed) {
    return { ok: false, message: 'Please enter a Google Apps Script Web App URL first.' };
  }

  const testId = `test_${Date.now()}`;
  const testPayload = {
    action: 'ADD',
    task: {
      id: testId,
      title: 'Sync Test Task',
      category: 'In Schedule',
      status: 'TODO',
      priority: 'Normal',
      dueDate: new Date().toISOString().split('T')[0],
      progress: 0,
    },
  };

  try {
    await postToGas(trimmed, testPayload);
    const getRes = await getFromGas(trimmed);
    const tasks = Array.isArray(getRes.tasks) ? getRes.tasks : [];
    const found = tasks.some(
      (t) => t && (String(t.id) === testId || String(t.title) === 'Sync Test Task')
    );

    if (!found) {
      return {
        ok: false,
        message:
          'POST succeeded, but "Sync Test Task" was not returned by the GET request.',
      };
    }

    return {
      ok: true,
      message: 'Success: Row written and read back from Google Sheets',
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Unknown error testing Google Sheet.',
    };
  }
}
