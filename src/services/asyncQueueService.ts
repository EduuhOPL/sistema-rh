// ==============================================================================
// SERVIÇO DE MENSAGERIA ASSÍNCRONA E FILAS DE PROCESSAMENTO (BACKGROUND JOBS)
// Integração Realtime / Polling com Supabase Edge Functions & PostgreSQL
// ==============================================================================

import { BackgroundJob, JobType } from '../types/rh';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { logger } from '../lib/observability/logger';
import { apm } from '../lib/observability/apm';

export class AsyncQueueService {
  /**
   * Enfileira uma nova tarefa assíncrona pesada e aciona o worker na Edge Function
   */
  public static async enqueueJob(
    companyId: string,
    jobType: JobType,
    payload: Record<string, any>,
    priority: number = 1
  ): Promise<BackgroundJob> {
    const span = apm.startSpan(`enqueueJob_${jobType}`);
    logger.info(`Enfileirando tarefa assíncrona: ${jobType}`, 'AsyncQueue', { companyId, priority });

    if (!isSupabaseConfigured || !supabase) {
      span.end();
      return {
        id: 'job_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
        company_id: companyId,
        job_type: jobType,
        status: 'QUEUED',
        priority,
        payload,
        attempts: 0,
        max_attempts: 3,
        progress_percent: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }

    try {
      const { data, error } = await supabase
        .from('background_jobs')
        .insert({
          company_id: companyId,
          job_type: jobType,
          status: 'QUEUED',
          priority,
          payload,
          progress_percent: 0,
        })
        .select()
        .single();

      if (error || !data) throw new Error(error?.message || 'Não foi possível enfileirar a tarefa.');

      const queuedJob = data as BackgroundJob;
      // Dispara a Edge Function de forma não-bloqueante
      this.triggerJobWorker(queuedJob.id).catch((e) =>
        logger.warn(`Worker trigger aviso: ${e.message}`, 'AsyncQueue')
      );

      span.end();
      return queuedJob;
    } catch (err: any) {
      span.end();
      logger.warn(`Falha ao enfileirar job: ${err.message}`, 'AsyncQueue');
      throw err;
    }
  }

  /**
   * Dispara o processamento do worker na Supabase Edge Function
   */
  public static async triggerJobWorker(jobId?: string): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) {
      return false;
    }

    try {
      const { error } = await supabase.functions.invoke('process-background-jobs', {
        body: { job_id: jobId },
      });

      if (error) {
        logger.warn(`Edge function invoker error: ${error.message}`, 'AsyncQueue');
        return false;
      }
      return true;
    } catch (err: any) {
      logger.warn(`Erro ao invocar process-background-jobs: ${err.message}`, 'AsyncQueue');
      return false;
    }
  }

  /**
   * Consulta o estado atual de um job por ID
   */
  public static async getJobById(jobId: string): Promise<BackgroundJob | null> {
    if (!isSupabaseConfigured || !supabase) {
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('background_jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (!error && data) {
        return data as BackgroundJob;
      }
    } catch (err) {
      // Ignora erro
    }

    return null;
  }

  /**
   * Escuta atualizações do Job em tempo real via Supabase Realtime (com Polling Fallback)
   * @param jobId ID do Job a ser monitorado
   * @param onUpdate Callback executado a cada atualização de progresso ou conclusão
   * @returns Função para cancelar a inscrição / parar o monitoramento
   */
  public static subscribeToJob(
    jobId: string,
    onUpdate: (job: BackgroundJob) => void
  ): () => void {
    let isSubscribed = true;
    let channel: any = null;

    // 1. Canal Realtime no Supabase
    if (isSupabaseConfigured && supabase) {
      try {
        channel = supabase
          .channel(`job_${jobId}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'background_jobs',
              filter: `id=eq.${jobId}`,
            },
            (payload) => {
              if (isSubscribed && payload.new) {
                const updated = payload.new as BackgroundJob;
                onUpdate(updated);
                if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(updated.status)) {
                  cleanup();
                }
              }
            }
          )
          .subscribe();
      } catch (err) {
        logger.warn(`Realtime channel error: ${err}`, 'AsyncQueue');
      }
    }

    // 2. Polling Fallback (1s interval) para garantir sincronização mesmo se Realtime falhar
    const pollingInterval = setInterval(async () => {
      if (!isSubscribed) return;

      const job = await this.getJobById(jobId);
      if (job && isSubscribed) {
        onUpdate(job);
        if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(job.status)) {
          cleanup();
        }
      }
    }, 1000);

    const cleanup = () => {
      isSubscribed = false;
      clearInterval(pollingInterval);
      if (channel && supabase) {
        supabase.removeChannel(channel);
        channel = null;
      }
    };

    return cleanup;
  }
}
