import { create } from 'zustand';
import { TimeLog, TimeLogType } from '../types/rh';

interface PontoState {
  todayLogs: TimeLog[];
  isOffline: boolean;
  pendingOfflineSyncCount: number;

  // Ações
  setTodayLogs: (logs: TimeLog[]) => void;
  addTimeLog: (log: TimeLog) => void;
  setOfflineStatus: (offline: boolean) => void;
  setPendingOfflineCount: (count: number) => void;
}

export const usePontoStore = create<PontoState>((set) => ({
  todayLogs: [],
  isOffline: !navigator.onLine,
  pendingOfflineSyncCount: 0,

  setTodayLogs: (todayLogs) => set({ todayLogs }),

  addTimeLog: (log) =>
    set((state) => ({
      todayLogs: [log, ...state.todayLogs],
    })),

  setOfflineStatus: (isOffline) => set({ isOffline }),

  setPendingOfflineCount: (pendingOfflineSyncCount) => set({ pendingOfflineSyncCount }),
}));
