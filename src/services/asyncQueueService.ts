// ==============================================================================
// SERVIÇO DE MENSAGERIA ASSÍNCRONA E FILAS DE PROCESSAMENTO (BACKGROUND JOBS)
// ==============================================================================

import { BackgroundJob, JobType, JobStatus } from '../types/rh';
import { supabase } from '../lib/supabaseClient';
import { logger } from '../lib/observability/logger';
import { apm } from '../lib/observability/apm';

export class AsyncQueueService {
  /**
   * Enfileira uma nova tarefa assíncrona pesada
   */
  public static async enqueueJob(
    companyId: string,
    jobType: JobType,
    payload: Record<string, any>,
    priority: number = 1
  ): Promise<BackgroundJob> {
    const span = apm.startSpan(`enqueueJob_${jobType}`);
    logger.info(`Enfileirando tarefa assíncrona: ${jobType}`, 'AsyncQueue', { companyId, priority });

    const newJob: BackgroundJob = {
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

    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('background_jobs')
          .insert({
            company_id: companyId,
            job_type: jobType,
            status: 'QUEUED',
            priority,
            payload,
            progress_percent: 0
          })
          .select()
          .single();

        if (!error && data) {
          span.end();
          return data as BackgroundJob;
        }
      }
    } catch (err: any) {
      logger.warn(`Fallback local para job queue: ${err.message}`, 'AsyncQueue');
    }

    span.end();
    return newJob;
  }

  /**
   * Simula ou processa um job em background (usado no cliente ou Edge Function)
   */
  public static async processJobLocally(
    job: BackgroundJob,
    onProgress?: (progress: number) => void
  ): Promise<BackgroundJob> {
    logger.info(`Iniciando processamento assíncrono do job ${job.id} (${job.job_type})`, 'AsyncWorker');
    
    // Simula etapas assíncronas
    for (let p = 10; p <= 100; p += 25) {
      await new Promise((r) => setTimeout(r, 400));
      if (onProgress) onProgress(p);
    }

    const updatedJob: BackgroundJob = {
      ...job,
      status: 'COMPLETED',
      progress_percent: 100,
      completed_at: new Date().toISOString(),
      artifact_url: `/downloads/artifacts/${job.job_type.toLowerCase()}_${Date.now()}.txt`,
      result: { success: true, processedRecords: 154, generatedAt: new Date().toISOString() }
    };

    logger.info(`Job ${job.id} concluído com sucesso`, 'AsyncWorker', { artifactUrl: updatedJob.artifact_url });
    return updatedJob;
  }
}
