import { useEffect } from 'react';
import { listen } from '@tauri-apps/api/event';
import { GameLogEntry } from '../types';
import { useGameStore } from '../stores/useGameStore';
import { useInstanceStore } from '../stores/useInstanceStore';

export const useGameLogs = () => {
  const { addLog, setGameRunning } = useGameStore();
  const { setInstanceRunningStatus, fetchInstances } = useInstanceStore();

  useEffect(() => {
    const unlistenLog = listen<GameLogEntry>('ambar:game:log', (event) => {
      addLog(event.payload);
    });

    const unlistenStarted = listen<string>('ambar:game:started', (event) => {
      const instanceName = event.payload;
      setGameRunning(instanceName, true);
      setInstanceRunningStatus(instanceName, true);
    });

    const unlistenStopped = listen<{ instance_name: string; total_time_seconds: number }>(
      'ambar:game:stopped',
      (event) => {
        const { instance_name } = event.payload;
        setGameRunning(instance_name, false);
        setInstanceRunningStatus(instance_name, false);
        fetchInstances();
      }
    );

    return () => {
      unlistenLog.then((u) => u());
      unlistenStarted.then((u) => u());
      unlistenStopped.then((u) => u());
    };
  }, [addLog, setGameRunning, setInstanceRunningStatus, fetchInstances]);
};
