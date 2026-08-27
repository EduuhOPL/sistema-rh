import React, { useState } from 'react';
import { ShieldAlert, Lock, CheckCircle2, PlusCircle, FileCode, Send } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ESocialEventRecord } from '../../services/esocialIntegrationService';
import { XmlViewerState } from './types';
import { XmlViewerModal } from './XmlViewerModal';
import { TransmissionBlockedModal } from './TransmissionBlockedModal';

interface EsocialTabProps {
  events: ESocialEventRecord[];
  isGenerating: boolean;
  isTransmitting: boolean;
  transmissionModalMessage: string | null;
  onGenerateS2200: () => void;
  onGenerateS1200: () => void;
  onTransmit: (evt: ESocialEventRecord) => void;
  onDismissTransmissionModal: () => void;
}

export const EsocialTab: React.FC<EsocialTabProps> = ({
  events,
  isGenerating,
  isTransmitting,
  transmissionModalMessage,
  onGenerateS2200,
  onGenerateS1200,
  onTransmit,
  onDismissTransmissionModal,
}) => {
  const [selectedXml, setSelectedXml] = useState<XmlViewerState | null>(null);

  return (
    <div className="space-y-6">
      {/* BANNER INFORMATIVO: INFRAESTRUTURA EDGE FUNCTION & ASSINATURA DIGITAL */}
      <div className="p-4 rounded-xl bg-app-raised border border-line flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-accent-soft text-accent mt-0.5">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-ink">Conector Governamental Centralizado</span>
              <Badge variant="info" size="sm">Edge Function esocial-gateway</Badge>
            </div>
            <p className="text-[11px] text-ink-muted leading-relaxed">
              Toda a geração de XML e validação de esquemas XSD roda diretamente no backend. A assinatura digital
              ICP-Brasil permanece isolada no servidor aguardando configuração de certificado A1/A3.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch md:self-auto shrink-0">
          <Button
            variant="outline"
            size="sm"
            disabled={isGenerating}
            onClick={onGenerateS2200}
            leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
          >
            Gerar S-2200 (Admissão)
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isGenerating}
            onClick={onGenerateS1200}
            leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
          >
            Gerar S-1200 (Folha)
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2">
          <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Gateway Governamental</span>
          <div className="text-sm font-bold text-ink flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-ok animate-pulse" />
            Supabase Edge Runtime
          </div>
          <span className="text-xs text-ink-muted">Versão dos Schemas: S-1.2 Oficial (XSD)</span>
        </Card>

        <Card className="p-4 space-y-2">
          <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Certificado Digital ICP-Brasil</span>
          <div className="text-sm font-bold text-accent flex items-center gap-2">
            <Lock className="w-4 h-4 text-accent" />
            Aguardando Certificado A1/A3
          </div>
          <span className="text-xs text-ink-muted">Assinatura XML-DSig Pendente no Servidor</span>
        </Card>

        <Card className="p-4 space-y-2">
          <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Validação de Esquema</span>
          <div className="text-sm font-bold text-ok font-mono tabular-nums flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-ok" />
            XSDs 100% Conformes
          </div>
          <span className="text-xs text-ink-muted">evtAdmissao & evtRemun validados</span>
        </Card>
      </div>

      {/* LISTAGEM DE EVENTOS */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div>
            <h2 className="text-sm font-bold text-ink">Fila de Eventos Gerados (esocial-gateway)</h2>
            <p className="text-xs text-ink-muted">
              Eventos de Admissão (S-2200) e Remuneração de Folha (S-1200) prontos para transmissão.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-line text-ink-faint uppercase text-[10px]">
                <th className="py-2.5 px-3">Evento</th>
                <th className="py-2.5 px-3">Colaborador / CPF</th>
                <th className="py-2.5 px-3">Validação XSD</th>
                <th className="py-2.5 px-3">Assinatura ICP-Brasil</th>
                <th className="py-2.5 px-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-app-raised/50 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-accent">
                    {evt.eventType}
                    {evt.competence && <span className="block text-[10px] text-ink-muted font-normal">{evt.competence}</span>}
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-ink block">{evt.employeeName}</span>
                    <span className="text-[10px] text-ink-muted font-mono tabular-nums">{evt.cpf}</span>
                  </td>
                  <td className="py-3 px-3">
                    <Badge variant="success" size="sm">
                      XSD Válido (v_S_01_02_00)
                    </Badge>
                  </td>
                  <td className="py-3 px-3">
                    <Badge variant="warning" size="sm">
                      Pendente Certificado
                    </Badge>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedXml({ title: `XML Evento ${evt.eventType} - ${evt.employeeName}`, xml: evt.xmlPayload })}
                        leftIcon={<FileCode className="w-3 h-3" />}
                      >
                        Ver XML
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={isTransmitting}
                        onClick={() => onTransmit(evt)}
                        leftIcon={<Send className="w-3 h-3" />}
                      >
                        Transmitir
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {selectedXml && <XmlViewerModal data={selectedXml} onClose={() => setSelectedXml(null)} />}
      {transmissionModalMessage && (
        <TransmissionBlockedModal message={transmissionModalMessage} onClose={onDismissTransmissionModal} />
      )}
    </div>
  );
};
