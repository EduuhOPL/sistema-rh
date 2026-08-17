import { getPendingOfflinePunches, removeOfflinePunch, getPendingOfflineCount } from './offlineStorage';
import { usePontoStore } from '../../store/usePontoStore';
import { useUIStore } from '../../store/useUIStore';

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
  try {
    const pendingPunches = await getPendingOfflinePunches();
    if (pendingPunches.length === 0) return 0;

    let syncedCount = 0;

    for (const item of pendingPunches) {
      // Simula envio para o servidor/Supabase com delay de rede
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      // Insere na store reativa da UI
      usePontoStore.getState().addTimeLog(item.punchData);
      
      // Remove do IndexedDB após envio com sucesso
      await removeOfflinePunch(item.id);
      syncedCount++;
    }

    const remaining = await getPendingOfflineCount();
    usePontoStore.getState().setPendingOfflineCount(remaining);

    if (syncedCount > 0) {
      useUIStore.getState().addNotification({
        type: 'success',
        title: 'Sincronização Concluída',
        message: `${syncedCount} marcação(ões) offline enviada(s) com sucesso para o banco de dados.`,
      });
    }

    return syncedCount;
  } catch (error) {
    console.error('Erro ao sincronizar fila offline:', error);
    return 0;
  }
}
