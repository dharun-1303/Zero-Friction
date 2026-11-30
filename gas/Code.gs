/**
 * Zero-Friction Focus — Google Apps Script Backend
 *
 * Setup:
 * 1. Create a new Google Sheet.
 * 2. Open Extensions -> Apps Script.
 * 3. Paste this entire file into Code.gs and save.
 * 4. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone (or Anyone with Google account if you prefer, though "Anyone" is required for unauthenticated Vercel fetch)
 * 5. Copy the Web App URL and set it as VITE_GAS_URL in Vercel (or paste it in the app's Settings modal).
 */

const TASKS_SHEET = 'Tasks';
const HABITS_SHEET = 'Habits';

const TASK_HEADERS = [
  'id',
  'title',
  'bucket',
  'isTop3',
  'completed',
  'archived',
  'createdAt',
  'updatedAt',
  'completedAt',
  'description',
  'dueDate',
  'dueTime',
  'priority',
  'category',
  'status',
  'timeSlot',
  'progress',
  'subtasks',
  'reminderOffset',
  'reminderTime',
];

const HABIT_HEADERS = ['date', 'habitId', 'done', 'updatedAt'];

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function toBool(val) {
  return val === true || val === 'TRUE' || val === 'true' || val === 1;
}

function readTasks() {
  const sheet = getOrCreateSheet(TASKS_SHEET, TASK_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const colCount = Math.max(sheet.getLastColumn(), TASK_HEADERS.length);
  const values = sheet.getRange(2, 1, lastRow - 1, colCount).getValues();
  const tasks = [];

  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const id = String(row[0] || '').trim();
    if (!id) continue;

    const archived = toBool(row[5]);
    if (archived) continue; // Only return active (non-archived) tasks to the client

    var completed = toBool(row[4]);
    var status = row[14] ? String(row[14]) : (completed ? 'done' : 'todo');
    var subtasks = [];
    if (row[17]) {
      try {
        subtasks = JSON.parse(String(row[17]));
      } catch (e) {
        subtasks = [];
      }
    }

    tasks.push({
      id: id,
      title: String(row[1] || ''),
      bucket: String(row[2] || 'personal'),
      isTop3: toBool(row[3]),
      completed: completed,
      archived: false,
      createdAt: row[6] ? new Date(row[6]).toISOString() : new Date().toISOString(),
      updatedAt: row[7] ? new Date(row[7]).toISOString() : new Date().toISOString(),
      completedAt: row[8] ? new Date(row[8]).toISOString() : null,
      description: row[9] ? String(row[9]) : '',
      dueDate: row[10] ? String(row[10]) : null,
      dueTime: row[11] ? String(row[11]) : null,
      priority: row[12] ? String(row[12]) : 'medium',
      category: row[13] ? String(row[13]) : String(row[2] || 'personal'),
      status: status,
      timeSlot: row[15] ? String(row[15]) : null,
      progress: typeof row[16] === 'number' ? row[16] : (completed ? 100 : 0),
      subtasks: Array.isArray(subtasks) ? subtasks : [],
      reminderOffset:
        row[18] === '' || row[18] === null || row[18] === undefined
          ? null
          : Number(row[18]),
      reminderTime: row[19] ? String(row[19]) : null,
    });
  }

  return tasks;
}

function readHabits(targetDate) {
  const sheet = getOrCreateSheet(HABITS_SHEET, HABIT_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return {};

  const values = sheet.getRange(2, 1, lastRow - 1, HABIT_HEADERS.length).getValues();
  const habits = {};

  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const rowDate =
      row[0] instanceof Date
        ? Utilities.formatDate(row[0], Session.getScriptTimeZone(), 'yyyy-MM-dd')
        : String(row[0] || '').trim();
    if (targetDate && rowDate !== targetDate) continue;

    const habitId = String(row[1] || '').trim();
    if (!habitId) continue;

    habits[habitId] = toBool(row[2]);
  }

  return habits;
}

function upsertTask(task) {
  const sheet = getOrCreateSheet(TASKS_SHEET, TASK_HEADERS);
  const lastRow = sheet.getLastRow();
  const nowIso = new Date().toISOString();

  const rowData = [
    task.id,
    task.title,
    task.bucket || 'personal',
    Boolean(task.isTop3),
    Boolean(task.completed),
    Boolean(task.archived),
    task.createdAt || nowIso,
    task.updatedAt || nowIso,
    task.completedAt || '',
    task.description || '',
    task.dueDate || '',
    task.dueTime || '',
    task.priority || 'medium',
    task.category || task.bucket || 'personal',
    task.status || (task.completed ? 'done' : 'todo'),
    task.timeSlot || '',
    typeof task.progress === 'number' ? task.progress : (task.completed ? 100 : 0),
    Array.isArray(task.subtasks) ? JSON.stringify(task.subtasks) : '[]',
    task.reminderOffset === null || task.reminderOffset === undefined ? '' : Number(task.reminderOffset),
    task.reminderTime || '',
  ];

  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(task.id)) {
        sheet.getRange(i + 2, 1, 1, TASK_HEADERS.length).setValues([rowData]);
        return;
      }
    }
  }

  sheet.appendRow(rowData);
}

function deleteTask(taskId) {
  const sheet = getOrCreateSheet(TASKS_SHEET, TASK_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(taskId)) {
      sheet.deleteRow(i + 2);
      return;
    }
  }
}

function archiveCompleted(taskIds) {
  const sheet = getOrCreateSheet(TASKS_SHEET, TASK_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;

  const idSet = taskIds && taskIds.length ? new Set(taskIds.map(String)) : null;
  const range = sheet.getRange(2, 1, lastRow - 1, TASK_HEADERS.length);
  const values = range.getValues();
  const nowIso = new Date().toISOString();
  let changed = false;

  for (let i = 0; i < values.length; i++) {
    const id = String(values[i][0] || '');
    const completed = toBool(values[i][4]);
    const archived = toBool(values[i][5]);

    if (!archived && completed && (!idSet || idSet.has(id))) {
      values[i][3] = false; // unpin from Top 3 when archived
      values[i][5] = true; // mark archived
      values[i][7] = nowIso; // updatedAt
      changed = true;
    }
  }

  if (changed) {
    range.setValues(values);
  }
}

function upsertHabit(dateStr, habitId, done) {
  const sheet = getOrCreateSheet(HABITS_SHEET, HABIT_HEADERS);
  const lastRow = sheet.getLastRow();
  const nowIso = new Date().toISOString();

  if (lastRow > 1) {
    const values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (let i = 0; i < values.length; i++) {
      const rowDate =
        values[i][0] instanceof Date
          ? Utilities.formatDate(values[i][0], Session.getScriptTimeZone(), 'yyyy-MM-dd')
          : String(values[i][0] || '').trim();
      const rowHabit = String(values[i][1] || '').trim();

      if (rowDate === dateStr && rowHabit === habitId) {
        sheet.getRange(i + 2, 3, 1, 2).setValues([[Boolean(done), nowIso]]);
        return;
      }
    }
  }

  sheet.appendRow([dateStr, habitId, Boolean(done), nowIso]);
}

function doGet(e) {
  try {
    const dateStr = (e && e.parameter && e.parameter.date) || '';
    return jsonResponse({
      ok: true,
      tasks: readTasks(),
      habits: readHabits(dateStr),
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    const action = body.action || 'getState';

    if ((action === 'upsertTask' || action === 'ADD' || action === 'UPDATE') && body.task) {
      upsertTask(body.task);
    } else if (action === 'DELETE' && body.task && body.task.id) {
      deleteTask(body.task.id);
    } else if (action === 'deleteTask' && body.id) {
      deleteTask(body.id);
    } else if (action === 'archiveCompleted') {
      archiveCompleted(body.ids || []);
    } else if (action === 'toggleHabit' && body.date && body.habitId) {
      upsertHabit(String(body.date), String(body.habitId), Boolean(body.done));
    } else if (action === 'syncAll') {
      if (Array.isArray(body.tasks)) {
        body.tasks.forEach(upsertTask);
      }
      if (body.date && body.habits && typeof body.habits === 'object') {
        Object.keys(body.habits).forEach(function (habitId) {
          upsertHabit(String(body.date), habitId, Boolean(body.habits[habitId]));
        });
      }
    }

    const dateStr = body.date || '';
    return jsonResponse({
      status: 'ok',
      ok: true,
      tasks: readTasks(),
      habits: readHabits(dateStr),
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse({ status: 'error', ok: false, message: String(err), error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
