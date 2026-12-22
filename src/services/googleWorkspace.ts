// Google Workspace Client API Integration
// Supports Google Classroom, Google Sheets, Google Calendar, Google Tasks, Google Drive & Picker
import { authFetch, AUTH_ERROR_MESSAGE } from '../utils/authFetch';

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  descriptionHeading?: string;
  room?: string;
  alternateLink?: string;
  enrollmentCode?: string;
}

export interface ClassroomWork {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  materials?: any[];
  state?: string;
  alternateLink?: string;
  dueDate?: { year: number; month: number; day: number };
  dueTime?: { hours: number; minutes: number };
  maxPoints?: number;
}

export interface ClassroomAnnouncement {
  id: string;
  courseId: string;
  text: string;
  alternateLink?: string;
  updateTime?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  htmlLink?: string;
}

export interface GoogleTask {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  updated?: string;
}

// 1. Google Classroom APIs
export async function fetchClassroomCourses(accessToken: string): Promise<ClassroomCourse[]> {
  const res = await fetch('https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`فشل جلب صفوف Google Classroom: ${res.status} ${errorText}`);
  }
  const data = await res.json();
  return data.courses || [];
}

export async function fetchClassroomWork(accessToken: string, courseId: string): Promise<ClassroomWork[]> {
  const res = await fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/courseWork?courseWorkStates=PUBLISHED`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    return [];
  }
  const data = await res.json();
  return data.courseWork || [];
}

export async function fetchClassroomAnnouncements(accessToken: string, courseId: string): Promise<ClassroomAnnouncement[]> {
  const res = await fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/announcements`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    return [];
  }
  const data = await res.json();
  return data.announcements || [];
}

// 2. Google Sheets API
export async function createStudyGoogleSheet(
  accessToken: string,
  title: string,
  rows: string[][]
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [
        {
          properties: {
            title: 'جدول الدراسة والدرجات',
            rightToLeft: true,
          },
        },
      ],
    }),
  });

  if (!createRes.ok) {
    const err = await createRes.text();
    throw new Error(`فشل إنشاء جدول Google Sheets: ${err}`);
  }

  const sheetData = await createRes.json();
  const spreadsheetId = sheetData.spreadsheetId;
  const spreadsheetUrl = sheetData.spreadsheetUrl;

  // Insert rows
  if (rows && rows.length > 0) {
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1:append?valueInputOption=USER_ENTERED`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          values: rows,
        }),
      }
    );
  }

  return { spreadsheetId, spreadsheetUrl };
}

// 3. Google Calendar API
export async function fetchGoogleCalendarEvents(accessToken: string): Promise<GoogleCalendarEvent[]> {
  const now = new Date().toISOString();
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(
      now
    )}&maxResults=20&singleEvents=true&orderBy=startTime`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    return [];
  }
  const data = await res.json();
  return data.items || [];
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  event: {
    summary: string;
    description: string;
    startTime: string; // ISO
    endTime: string;   // ISO
  }
): Promise<GoogleCalendarEvent> {
  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: event.summary,
      description: event.description,
      start: { dateTime: event.startTime },
      end: { dateTime: event.endTime },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 15 },
          { method: 'popup', minutes: 60 },
        ],
      },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`فشل إضافة الموعد إلى تقويم Google: ${err}`);
  }

  return await res.json();
}

// 4. Google Tasks API
export async function fetchGoogleTasks(accessToken: string): Promise<GoogleTask[]> {
  const res = await fetch('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    return [];
  }

  const data = await res.json();
  return (data.items || []).filter((item: any) => item.title);
}

export async function createGoogleTask(
  accessToken: string,
  title: string,
  notes?: string,
  dueDate?: string
): Promise<GoogleTask> {
  const body: any = { title };
  if (notes) body.notes = notes;
  if (dueDate) body.due = dueDate;

  const res = await fetch('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`فشل إضافة المهمة إلى مهام Google: ${err}`);
  }

  return await res.json();
}

export async function completeGoogleTask(accessToken: string, taskId: string, completed: boolean): Promise<void> {
  await fetch(`https://tasks.googleapis.com/tasks/v1/lists/@default/tasks/${taskId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      status: completed ? 'completed' : 'needsAction',
    }),
  });
}

// 5. Google Drive Study Files Search & Picker
export interface GooglePickerResult {
  id: string;
  name: string;
  mimeType: string;
  url: string;
  iconUrl?: string;
  sizeBytes?: number;
}

export async function searchGoogleDriveStudyFiles(accessToken: string, query: string = ''): Promise<any[]> {
  const qStr = query
    ? `name contains '${query}' and mimeType != 'application/vnd.google-apps.folder' and trashed = false`
    : `trashed = false and mimeType != 'application/vnd.google-apps.folder'`;

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      qStr
    )}&pageSize=20&fields=files(id,name,mimeType,webViewLink,iconLink,modifiedTime,size,thumbnailLink)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    return [];
  }

  const data = await res.json();
  return data.files || [];
}

// 6. Google Keep Integration
export interface KeepStudyNote {
  id: string;
  title: string;
  content: string;
  subject: string;
  academicYear: string;
  branch?: string;
  tags?: string[];
  createdAt: string;
  keepUrl?: string;
}

export function openGoogleKeepWithNote(title: string, content: string, tags: string[] = []): string {
  // Prepares structured text for Google Keep
  const header = `📌 [طالب متفوق - ملخص دراسي]: ${title}\n` +
    (tags.length > 0 ? `الوسوم: ${tags.map(t => `#${t}`).join(' ')}\n\n` : '\n');
  const fullText = header + content;
  
  // Google Keep Web URL with encoded text in clipboard & intent
  const keepUrl = 'https://keep.google.com/u/0/#home';
  return keepUrl;
}

// 7. Cloud SQL DB Client Sync APIs
export async function syncUserToCloudSQL(userData: {
  uid: string;
  email: string;
  displayName?: string;
  academicYear?: string;
  stream?: string;
  techBranch?: string;
}) {
  try {
    const res = await authFetch('/api/db/sync-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    if (res.status === 401) {
      return { error: AUTH_ERROR_MESSAGE };
    }
    return await res.json();
  } catch (e) {
    console.warn('Cloud SQL sync warning:', e);
    return null;
  }
}

export async function saveNoteToCloudSQL(note: {
  uid: string;
  title: string;
  content: string;
  subject: string;
  academicYear: string;
  tags?: string;
}) {
  try {
    const res = await authFetch('/api/db/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(note),
    });
    if (res.status === 401) {
      return { error: AUTH_ERROR_MESSAGE };
    }
    return await res.json();
  } catch (e) {
    console.warn('Cloud SQL save note warning:', e);
    return null;
  }
}

export async function fetchNotesFromCloudSQL(uid: string = '') {
  try {
    const res = await authFetch(`/api/db/notes?uid=${encodeURIComponent(uid)}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.notes || [];
  } catch (e) {
    console.warn('Cloud SQL fetch notes warning:', e);
    return [];
  }
}

