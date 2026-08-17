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
} from 'lucide-react';

export interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tabId: string) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onSelectTab,
}) => {
  // Atalho global de teclado (Cmd+K no Mac / Ctrl+K no Windows)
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
    onSelectTab(tabId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
        <Command className="w-full">
          <div className="flex items-center px-4 border-b border-slate-100 bg-slate-50/50">
            <svg className="w-4 h-4 text-slate-400 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <Command.Input
              placeholder="Digite um comando ou busque uma tela (ex: Ponto, Espelho, Analytics)..."
              className="w-full py-3.5 text-sm text-slate-800 placeholder-slate-400 bg-transparent focus:outline-none"
              autoFocus
            />
            <span className="text-[10px] font-bold text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded">ESC</span>
          </div>

          <Command.List className="max-h-72 overflow-y-auto p-2 divide-y divide-slate-50">
            <Command.Empty className="p-4 text-center text-xs text-slate-400">
              Nenhum resultado encontrado.
            </Command.Empty>

            <Command.Group heading="Módulos Principais" className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase">
              <Command.Item
                onSelect={() => navigateTo('ponto')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                <Clock className="w-4 h-4 text-emerald-500" />
                <span>Registro de Ponto Eletrônico</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('espelho')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                <FileText className="w-4 h-4 text-blue-500" />
                <span>Espelho de Ponto & Ajustes</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('analytics')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                <BarChart3 className="w-4 h-4 text-indigo-500" />
                <span>People Analytics Dashboard</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('aprovacoes')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                <CheckSquare className="w-4 h-4 text-amber-500" />
                <span>Central de Aprovações de Gestão</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Gestão de Pessoas" className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase mt-2">
              <Command.Item
                onSelect={() => navigateTo('documentos')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                <FolderArchive className="w-4 h-4 text-indigo-500" />
                <span>Dossiê Digital de Colaboradores</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('desempenho-pdi')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                <Target className="w-4 h-4 text-rose-500" />
                <span>Desempenho & PDI (9-Box)</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('clima-enps')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-amber-500" />
                <span>Clima Organizacional & eNPS</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('treinamentos')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                <GraduationCap className="w-4 h-4 text-teal-500" />
                <span>LMS & Treinamentos</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigateTo('organograma')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                <Network className="w-4 h-4 text-purple-500" />
                <span>Organograma de Cargos</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
};
