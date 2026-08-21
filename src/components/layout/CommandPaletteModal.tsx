import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import { useUIStore } from '../../store/useUIStore';
import {
  Clock,
  FileText,
  BarChart3,
  CheckSquare,
  FolderArchive,
  Target,
  MessageSquare,
  GraduationCap,
  Network,
  Users,
  Search,
} from 'lucide-react';

export interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab?: (tabId: string) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onSelectTab,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else useUIStore.getState().toggleCommandPalette(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const navigateTo = (tabId: string) => {
    if (typeof (window as any).__setTab === 'function') {
      (window as any).__setTab(tabId);
    }
    if (onSelectTab) onSelectTab(tabId);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-ink/60 backdrop-blur-sm animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-app-surface rounded-2xl shadow-lg border border-line overflow-hidden font-sans"
      >
        <Command className="w-full">
          <div className="flex items-center px-4 border-b border-line bg-app-raised">
            <Search className="w-4 h-4 text-ink-faint mr-3 flex-shrink-0" />
            <Command.Input
              placeholder="Digite um comando ou busque uma tela (ex: Ponto, Espelho, Analytics)..."
              className="w-full py-3.5 text-xs text-ink placeholder-ink-faint bg-transparent focus:outline-none"
              autoFocus
            />
            <span className="text-[10px] font-mono font-bold text-ink-faint bg-app-surface px-1.5 py-0.5 rounded border border-line">
              ESC
            </span>
          </div>

          <Command.List className="max-h-72 overflow-y-auto p-2 divide-y divide-line">
            <Command.Empty className="p-4 text-center text-xs text-ink-faint">
              Nenhum resultado encontrado.
            </Command.Empty>

            <Command.Group heading="Módulos Principais" className="text-[10px] font-bold text-ink-faint px-2 py-1 uppercase">
              <Command.Item
                onSelect={() => navigateTo('ponto')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <Clock className="w-4 h-4 text-ink-muted" />
                <span>Registro de Ponto Eletrônico (REP-P)</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('espelho')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <FileText className="w-4 h-4 text-ink-muted" />
                <span>Espelho de Ponto em Tempo Real</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('analytics')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <BarChart3 className="w-4 h-4 text-ink-muted" />
                <span>People Analytics & Diagnóstico</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('aprovacoes')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <CheckSquare className="w-4 h-4 text-ink-muted" />
                <span>Central de Aprovações de Gestão</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Gestão de Pessoas & Carreira" className="text-[10px] font-bold text-ink-faint px-2 py-1 uppercase mt-2">
              <Command.Item
                onSelect={() => navigateTo('recrutamento')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <Users className="w-4 h-4 text-ink-muted" />
                <span>Recrutamento & Seleção (ATS Kanban)</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('documentos')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <FolderArchive className="w-4 h-4 text-ink-muted" />
                <span>Prontuário Digital do Colaborador</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('desempenho-pdi')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <Target className="w-4 h-4 text-ink-muted" />
                <span>Avaliação 9-Box & Metas PDI</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('clima-enps')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-ink-muted" />
                <span>Pesquisa de Clima & eNPS</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('treinamentos')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <GraduationCap className="w-4 h-4 text-ink-muted" />
                <span>LMS & Treinamentos Corporativos</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('organograma')}
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent cursor-pointer transition-colors"
              >
                <Network className="w-4 h-4 text-ink-muted" />
                <span>Organograma Hierárquico</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
};
