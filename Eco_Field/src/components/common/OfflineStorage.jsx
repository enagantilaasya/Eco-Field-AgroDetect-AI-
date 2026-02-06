// Offline storage utility for Echo Field
const DB_NAME = 'echofield_offline';
const DB_VERSION = 1;

let db = null;

export const initOfflineDB = () => {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;
      
      // Offline scans queue
      if (!database.objectStoreNames.contains('pendingScans')) {
        database.createObjectStore('pendingScans', { keyPath: 'id', autoIncrement: true });
      }
      
      // Cached pest calendar data
      if (!database.objectStoreNames.contains('pestCalendar')) {
        database.createObjectStore('pestCalendar', { keyPath: 'id' });
      }
      
      // Cached alerts
      if (!database.objectStoreNames.contains('alerts')) {
        database.createObjectStore('alerts', { keyPath: 'id' });
      }
      
      // Cached scans history
      if (!database.objectStoreNames.contains('scansHistory')) {
        database.createObjectStore('scansHistory', { keyPath: 'id' });
      }
      
      // Settings cache
      if (!database.objectStoreNames.contains('settings')) {
        database.createObjectStore('settings', { keyPath: 'key' });
      }
    };
  });
};

export const saveOfflineData = async (storeName, data) => {
  await initOfflineDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    
    if (Array.isArray(data)) {
      data.forEach(item => store.put(item));
    } else {
      store.put(data);
    }
    
    transaction.oncomplete = () => resolve(true);
    transaction.onerror = () => reject(transaction.error);
  });
};

export const getOfflineData = async (storeName) => {
  await initOfflineDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();
    
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
};

export const clearOfflineData = async (storeName) => {
  await initOfflineDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.clear();
    
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
  });
};

export const addPendingScan = async (scanData) => {
  const data = {
    ...scanData,
    id: Date.now(),
    timestamp: new Date().toISOString(),
    synced: false
  };
  await saveOfflineData('pendingScans', data);
  return data;
};

export const getPendingScans = async () => {
  return getOfflineData('pendingScans');
};

export const removePendingScan = async (id) => {
  await initOfflineDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['pendingScans'], 'readwrite');
    const store = transaction.objectStore('pendingScans');
    const request = store.delete(id);
    
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
  });
};

// Check online status
export const isOnline = () => navigator.onLine;

// Cache data for offline use
export const cacheForOffline = async (type, data) => {
  try {
    if (type === 'alerts') {
      await clearOfflineData('alerts');
      await saveOfflineData('alerts', data.map((item, idx) => ({ ...item, id: item.id || idx })));
    } else if (type === 'pestCalendar') {
      await clearOfflineData('pestCalendar');
      await saveOfflineData('pestCalendar', data.map((item, idx) => ({ ...item, id: item.id || idx })));
    } else if (type === 'scansHistory') {
      await clearOfflineData('scansHistory');
      await saveOfflineData('scansHistory', data.map((item, idx) => ({ ...item, id: item.id || idx })));
    }
  } catch (e) {
    console.error('Cache error:', e);
  }
};

// Get cached data when offline
export const getCachedData = async (type) => {
  try {
    return await getOfflineData(type);
  } catch (e) {
    console.error('Get cache error:', e);
    return [];
  }

};
