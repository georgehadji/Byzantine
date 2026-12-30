// Where the scores read from photos are kept: on the phone. They leave it only if the user sends them.
import { keepable, restore } from '../src/reader/sheet.ts';
import type { KeptSheet, Sheet } from '../src/reader/sheet.ts';

let opening: Promise<IDBDatabase> | undefined;
const db = () => opening ??= new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('byzantine', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('sheets', { keyPath: 'id' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function store<T>(mode: IDBTransactionMode, ask: (sheets: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const request = ask((await db()).transaction('sheets', mode).objectStore('sheets'));
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
/** Without a store the melodies of the app still work. */
export const allSheets = () => store<KeptSheet[]>('readonly', (sheets) => sheets.getAll())
  .then((kept) => kept.map(restore).filter((sheet) => !!sheet), (): Sheet[] => []);
export const saveSheet = (sheet: Sheet) => store('readwrite', (sheets) => sheets.put(keepable(sheet)));
export const deleteSheet = (id: string) => store('readwrite', (sheets) => sheets.delete(id));
