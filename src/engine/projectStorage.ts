import { ProjectData } from '../types/editor';

const DB_NAME = 'power_editor_pro_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_RECOVERY = 'recovery';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_RECOVERY)) {
        db.createObjectStore(STORE_RECOVERY, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function serializeProject(project: ProjectData): ProjectData {
  // Keep blob URLs out of long-term JSON backups unless in-session; preserve sample URLs
  return {
    ...project,
    updatedAt: Date.now(),
    mediaAssets: project.mediaAssets.map((a) => ({
      ...a,
      waveform: a.waveform ? a.waveform.slice(0, 120) : undefined,
    })),
  };
}

export async function saveProjectToDb(project: ProjectData): Promise<void> {
  const db = await openDb();
  const payload = serializeProject(project);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).put(payload);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveAutoRecovery(project: ProjectData): Promise<void> {
  const db = await openDb();
  const payload = { ...serializeProject(project), id: 'latest_recovery', projectId: project.id };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_RECOVERY, 'readwrite');
    tx.objectStore(STORE_RECOVERY).put(payload);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAutoRecovery(): Promise<ProjectData | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_RECOVERY, 'readonly');
      const req = tx.objectStore(STORE_RECOVERY).get('latest_recovery');
      req.onsuccess = () => {
        const res = req.result as (ProjectData & { projectId?: string }) | undefined;
        if (!res) return resolve(null);
        resolve({ ...res, id: res.projectId || res.id });
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearAutoRecovery(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RECOVERY, 'readwrite');
      tx.objectStore(STORE_RECOVERY).delete('latest_recovery');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore if storage unavailable
  }
}

export async function listSavedProjects(): Promise<ProjectData[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => {
        const items = (req.result as ProjectData[]) || [];
        items.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteProjectFromDb(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function exportProjectJsonFile(project: ProjectData) {
  const json = JSON.stringify(serializeProject(project), null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name.replace(/[^a-zA-Z0-9_-]+/g, '_')}.pep.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
