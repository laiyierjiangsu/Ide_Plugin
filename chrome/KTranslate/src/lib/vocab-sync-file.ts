const DB_NAME = 'ktranslate';
const STORE_NAME = 'fileHandles';
const HANDLE_KEY = 'vocabMarkdownFile';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('打开 IndexedDB 失败'));
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const req = run(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB 操作失败'));
    tx.oncomplete = () => db.close();
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('IndexedDB 事务失败'));
    };
  });
}

export async function pickVocabSyncFile(): Promise<FileSystemFileHandle> {
  if (!('showOpenFilePicker' in window)) {
    throw new Error('当前浏览器不支持本地文件选择接口');
  }
  const [handle] = await window.showOpenFilePicker({
    id: 'ktranslate-vocab-sync',
    multiple: false,
    types: [
      {
        description: 'Markdown',
        accept: {
          'text/markdown': ['.md', '.markdown'],
          'text/plain': ['.md', '.markdown'],
        },
      },
    ],
  });
  return handle;
}

export async function saveVocabSyncFileHandle(handle: FileSystemFileHandle): Promise<void> {
  await withStore('readwrite', (store) => store.put(handle, HANDLE_KEY));
}

export async function getVocabSyncFileHandle(): Promise<FileSystemFileHandle | null> {
  return withStore('readonly', (store) => store.get(HANDLE_KEY));
}

export async function clearVocabSyncFileHandle(): Promise<void> {
  await withStore('readwrite', (store) => store.delete(HANDLE_KEY));
}

export async function ensureVocabSyncWritePermission(handle: FileSystemFileHandle): Promise<boolean> {
  const readPerm = await handle.queryPermission({ mode: 'readwrite' });
  if (readPerm === 'granted') {
    return true;
  }
  return (await handle.requestPermission({ mode: 'readwrite' })) === 'granted';
}

export async function writeVocabSyncFile(handle: FileSystemFileHandle, content: string): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(content);
  await writable.close();
}
