import { useState } from 'react';
import { ESocialIntegrationService, ESocialEventRecord } from '../../services/esocialIntegrationService';
import { INITIAL_ESOCIAL_EVENTS } from './mockData';

export function useEsocialEvents() {
  const [esocialEvents, setEsocialEvents] = useState<ESocialEventRecord[]>(INITIAL_ESOCIAL_EVENTS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [transmissionModalMessage, setTransmissionModalMessage] = useState<string | null>(null);

  const handleGenerateS2200 = async () => {
    setIsGenerating(true);
    try {
      const newEvt = await ESocialIntegrationService.generateS2200ViaGateway({});
      setEsocialEvents((prev) => [newEvt, ...prev]);
    } catch (err: any) {
      alert(`Erro ao gerar S-2200: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateS1200 = async () => {
    setIsGenerating(true);
    try {
      const newEvt = await ESocialIntegrationService.generateS1200ViaGateway({});
      setEsocialEvents((prev) => [newEvt, ...prev]);
    } catch (err: any) {
      alert(`Erro ao gerar S-1200: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleTransmitEvent = async (evt: ESocialEventRecord) => {
    setIsTransmitting(true);
    try {
      const result = await ESocialIntegrationService.transmitEvent(evt);
      setEsocialEvents((prev) => prev.map((e) => (e.id === evt.id ? result : e)));
      if (result.status === 'PENDING') {
        setTransmissionModalMessage(
          'BLOQUEIO DE TRANSMISSÃO OFICIAL:\n\n' +
            'A Supabase Edge Function esocial-gateway detectou que o Certificado Digital ICP-Brasil (A1/A3) ainda não foi configurado no servidor.\n\n' +
            'Conforme exigido pelo Manual de Orientação do eSocial (MOS), o evento precisa ser assinado digitalmente com XML-DSig RSA-SHA256 antes da transmissão ao Ambiente Nacional. Nenhuma simulação fictícia foi realizada.'
        );
      }
    } finally {
      setIsTransmitting(false);
    }
  };

  return {
    esocialEvents,
    isGenerating,
    isTransmitting,
    transmissionModalMessage,
    setTransmissionModalMessage,
    handleGenerateS2200,
    handleGenerateS1200,
    handleTransmitEvent,
  };
}
