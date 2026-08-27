import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AsyncQueueService } from '../asyncQueueService';
import { BackgroundJob } from '../../types/rh';

describe('Serviço de Fila Assíncrona de Background Jobs (AsyncQueueService)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deve enfileirar um novo background job com status QUEUED e prioridade', async () => {
    const job = await AsyncQueueService.enqueueJob(
      'company-uuid-123',
      'GENERATE_AEJ_REPORT',
      { year: 2026, month: 8 },
      2
    );

    expect(job.id).toBeDefined();
    expect(job.job_type).toBe('GENERATE_AEJ_REPORT');
    expect(job.status).toBe('QUEUED');
    expect(job.priority).toBe(2);
    expect(job.progress_percent).toBe(0);
  });

  it('deve permitir se inscrever em atualizações de job e executar cleanup', () => {
    const mockUpdateCallback = vi.fn();
    const cleanup = AsyncQueueService.subscribeToJob('job-123', mockUpdateCallback);

    expect(typeof cleanup).toBe('function');
    cleanup();
  });

  it('deve acionar o trigger do worker com retorno booleano resiliente', async () => {
    const result = await AsyncQueueService.triggerJobWorker('job-123');
    expect(typeof result).toBe('boolean');
  });
});
