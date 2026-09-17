import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AsyncQueueService } from '../asyncQueueService';
import { supabase } from '../../lib/supabaseClient';

describe('Serviço de Fila Assíncrona de Background Jobs (AsyncQueueService)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('deve enfileirar um novo background job com status QUEUED e prioridade', async () => {
    vi.spyOn(supabase, 'from').mockReturnValue({
      insert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: {
              id: 'job-real-1',
              company_id: 'company-uuid-123',
              job_type: 'GENERATE_AEJ_REPORT',
              status: 'QUEUED',
              priority: 2,
              payload: { year: 2026, month: 8 },
              attempts: 0,
              max_attempts: 3,
              progress_percent: 0,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            error: null,
          }),
        }),
      }),
    } as any);
    vi.spyOn(supabase, 'functions', 'get').mockReturnValue({ invoke: vi.fn().mockResolvedValue({ data: null, error: null }) } as any);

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

  it('deve propagar o erro real em vez de fabricar um job local quando o insert falhar', async () => {
    vi.spyOn(supabase, 'from').mockReturnValue({
      insert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: null, error: { message: 'new row violates row-level security policy' } }),
        }),
      }),
    } as any);

    await expect(
      AsyncQueueService.enqueueJob('company-uuid-123', 'GENERATE_AEJ_REPORT', { year: 2026, month: 8 })
    ).rejects.toThrow('new row violates row-level security policy');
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
