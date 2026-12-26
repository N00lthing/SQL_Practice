/** Файли-докази лежать окремо від прогресу: у localStorage місця лише близько 5 МБ на все. У копію прогресу вони не входять. */
export const MAX_FILE = 1024 * 1024

const run = <T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((ok, no) => {
  const open = indexedDB.open('de.files', 1)
  open.onupgradeneeded = () => open.result.createObjectStore('files')
  open.onerror = () => no(open.error)
  open.onsuccess = () => {
    const db = open.result, t = db.transaction('files', mode), q = act(t.objectStore('files'))
    t.oncomplete = () => { db.close(); ok(q.result) }
    t.onabort = () => { db.close(); no(t.error) }
  }
})
export const putFile = (topic: string, file: Blob) => run('readwrite', (s) => s.put(file, topic))
export const getFile = (topic: string) => run<Blob | undefined>('readonly', (s) => s.get(topic))
export const dropFile = (topic: string) => run('readwrite', (s) => s.delete(topic))
export const dropFiles = () => run('readwrite', (s) => s.clear())
