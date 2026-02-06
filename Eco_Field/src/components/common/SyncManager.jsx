import React, { useState, useEffect, useCallback } from 'react';
import { Cloud, CloudOff, RefreshCw, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { 
  getPendingScans, 
  removePendingScan, 
  isOnline, 
  cacheForOffline 
} from './OfflineStorage';

export default function SyncManager({ onSyncComplete }) {
  const [online, setOnline] = useState(isOnline());
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSync, setLastSync] = useState(null);

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      syncPendingData();
    };
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check pending items
    checkPendingItems();

    // Initial sync if online
    if (isOnline()) {
      syncPendingData();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const checkPendingItems = async () => {
    const pending = await getPendingScans();
    setPendingCount(pending.length);
  };

  const syncPendingData = useCallback(async () => {
    if (!isOnline() || syncing) return;

    setSyncing(true);
    try {
      const pendingScans = await getPendingScans();
      
      for (const scan of pendingScans) {
        try {
          // Upload image if it's a blob URL
          let imageUrl = scan.image_url;
          if (scan.imageBlob) {
            const { file_url } = await base44.integrations.Core.UploadFile({ 
              file: scan.imageBlob 
            });
            imageUrl = file_url;
          }

          // Create scan record
          await base44.entities.Scan.create({
            ...scan,
            image_url: imageUrl
          });

          // Remove from pending
          await removePendingScan(scan.id);
        } catch (e) {
          console.error('Sync scan error:', e);
        }
      }

      // Refresh cache
      await refreshCache();

      setLastSync(new Date());
      setPendingCount(0);
      
      if (onSyncComplete) {
        onSyncComplete();
      }
    } catch (e) {
      console.error('Sync error:', e);
    }
    setSyncing(false);
  }, [syncing, onSyncComplete]);

  const refreshCache = async () => {
    try {
      // Cache alerts
      const alerts = await base44.entities.CommunityAlert.list('-created_date', 50);
      await cacheForOffline('alerts', alerts);

      // Cache pest calendar
      const pestCalendar = await base44.entities.PestCalendar.list();
      await cacheForOffline('pestCalendar', pestCalendar);

      // Cache scan history
      const scans = await base44.entities.Scan.list('-created_date', 50);
      await cacheForOffline('scansHistory', scans);
    } catch (e) {
      console.error('Cache refresh error:', e);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {online ? (
        <div className="flex items-center gap-1 text-green-600">
          <Cloud className="h-4 w-4" />
          {syncing ? (
            <RefreshCw className="h-3 w-3 animate-spin" />
          ) : pendingCount > 0 ? (
            <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
              {pendingCount} pending
            </span>
          ) : (
            <Check className="h-3 w-3" />
          )}
        </div>
      ) : (
        <div className="flex items-center gap-1 text-gray-500">
          <CloudOff className="h-4 w-4" />
          <span className="text-xs">Offline</span>
        </div>
      )}
    </div>
  );
}

export function useSyncStatus() {
  const [online, setOnline] = useState(isOnline());

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { online, isOnline: online };
}