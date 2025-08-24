// IndexedDB wrapper for large files + JSON data
const DB_NAME = 'unistudy_db_v1';
const DB_STORE = 'records';

let dbPromise = null;
function openDB(){
  if(dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject)=>{
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e)=>{
      const db = req.result;
      if(!db.objectStoreNames.contains(DB_STORE)){
        const store = db.createObjectStore(DB_STORE, { keyPath:'id' });
        store.createIndex('bySubject', 'subject');
        store.createIndex('byType', 'type');
      }
    };
    req.onsuccess = ()=> resolve(req.result);
    req.onerror = ()=> reject(req.error);
  });
  return dbPromise;
}

async function dbAdd(record){
  const db = await openDB();
  return new Promise((resolve,reject)=>{
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put(record);
    tx.oncomplete = ()=> resolve();
    tx.onerror = ()=> reject(tx.error);
  });
}

async function dbDelete(id){
  const db = await openDB();
  return new Promise((resolve,reject)=>{
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).delete(id);
    tx.oncomplete = ()=> resolve();
    tx.onerror = ()=> reject(tx.error);
  });
}

async function dbList(filter){
  const db = await openDB();
  return new Promise((resolve,reject)=>{
    const tx = db.transaction(DB_STORE, 'readonly');
    const store = tx.objectStore(DB_STORE);
    const req = store.getAll();
    req.onsuccess = ()=>{
      const all = req.result || [];
      const out = all.filter(r => {
        if(!filter) return true;
        return Object.keys(filter).every(k => r[k] === filter[k]);
      });
      resolve(out);
    };
    req.onerror = ()=> reject(req.error);
  });
}

// Export/Import JSON (metadata only or including blobs as base64 for portability)
async function exportSubject(subject){
  const items = await dbList({ subject });
  // convert blobs to base64 for portability
  const serialized = await Promise.all(items.map(async r=>{
    if(r.blob){
      const buf = await r.blob.arrayBuffer();
      const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      return { ...r, blob: null, blob_b64: b64, blob_type: r.blob_type };
    }
    return r;
  }));
  return JSON.stringify({ subject, exportedAt: Date.now(), items: serialized }, null, 2);
}

async function importSubject(jsonText){
  const data = JSON.parse(jsonText);
  const items = data.items || [];
  for(const r of items){
    let rec = { ...r };
    if(r.blob_b64){
      const bin = Uint8Array.from(atob(r.blob_b64), c=>c.charCodeAt(0));
      rec.blob = new Blob([bin], { type: r.blob_type || 'application/octet-stream' });
      delete rec.blob_b64;
    }
    await dbAdd(rec);
  }
}
