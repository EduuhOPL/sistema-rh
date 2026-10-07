import { getPendingOfflinePunches, removeOfflinePunch, getPendingOfflineCount, readOfflinePin } from './offlineStorage';
import { callPunchRpc } from '../ponto/punchRpc';
import { usePontoStore } from '../../store/usePontoStore';
import { useUIStore } from '../../store/useUIStore';
import { supabase, isSupabaseConfigured } from '../supabaseClient';

/**
 * Inicializa os ouvintes de estado de conexão e sincronização offline
 */
export function initPWANetworkSync() {
  const updateStatus = async () => {
    const isOnline = navigator.onLine;
    usePontoStore.getState().setOfflineStatus(!isOnline);

    const pendingCount = await getPendingOfflineCount();
    usePontoStore.getState().setPendingOfflineCount(pendingCount);

    if (isOnline && pendingCount > 0) {
      await syncOfflineQueue();
    }
  };

  window.addEventListener('online', () => {
    useUIStore.getState().addNotification({
      type: 'success',
      title: 'Conexão Restabelecida',
      message: 'Conectado à internet. Sincronizando registros offline...',
    });
    updateStatus();
  });

  window.addEventListener('offline', () => {
    useUIStore.getState().addNotification({
      type: 'warning',
      title: 'Modo Offline Ativado',
      message: 'Você está sem conexão. As marcações de ponto serão salvas localmente.',
    });
    updateStatus();
  });

  // Checagem inicial ao carregar
  updateStatus();
}

/**
 * Sincroniza a fila de marcações salvas offline no IndexedDB com o servidor
 */
export async function syncOfflineQueue(): Promise<number> {
  if (!isSupabaseConfigured) return 0;

  try {
    const pendingPunches = await getPendingOfflinePunches();
    if (pendingPunches.length === 0) return 0;

    let syncedCount = 0;
    let failedCount = 0;

    for (const item of pendingPunches) {
      // Envio real via a mesma RPC oficial usada no fluxo online — é ela que
      // gera o timestamp do servidor, encadeia o hash a partir do último
      // registro real em time_logs e assina com pgcrypto. Só é removido da
      // fila e considerado oficializado se a chamada realmente suceder.
      // O horario oficial e o do servidor no envio; o horario que o aparelho registrou
      // (punchData.timestamp) viaja junto, so como informacao declarada (client_timestamp).
      let pin: string;
      try {
        pin = await readOfflinePin(item);
      } catch (e) {
        console.error(`Não foi possível ler o PIN da marcação offline ${item.id}:`, e);
        failedCount++;
        continue;
      }
      const { data, error } = await callPunchRpc({
        type: item.punchData.type,
        pin,
        latitude: item.punchData.latitude ?? null,
        longitude: item.punchData.longitude ?? null,
        deviceInfo: item.punchData.device_info ?? 'WEB_BROWSER',
        clientTimestamp: item.punchData.timestamp,
        offline: true,
      });

      if (error) {
        console.error(`Falha ao sincronizar marcação offline ${item.id}:`, error);
        failedCount++;
        continue;
      }

      usePontoStore.getState().addTimeLog(data as any);
      await removeOfflinePunch(item.id);
      syncedCount++;
    }

    const remaining = await getPendingOfflineCount();
    usePontoStore.getState().setPendingOfflineCount(remaining);

    if (syncedCount > 0) {
      useUIStore.getState().addNotification({
        type: 'success',
        title: 'Sincronização Concluída',
        message: `${syncedCount} marcação(ões) offline oficializada(s) com sucesso no servidor.`,
      });
    }

    if (failedCount > 0) {
      useUIStore.getState().addNotification({
        type: 'error',
        title: 'Falha na Sincronização',
        message: `${failedCount} marcação(ões) offline não puderam ser enviadas e continuam pendentes. Nova tentativa ocorrerá na próxima reconexão.`,
      });
    }

    return syncedCount;
  } catch (error) {
    console.error('Erro ao sincronizar fila offline:', error);
    return 0;
  }
}
