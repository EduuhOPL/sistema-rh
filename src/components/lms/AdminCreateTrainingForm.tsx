import React from 'react';
import { NewTrainingFormData } from './types';

interface AdminCreateTrainingFormProps {
  formData: NewTrainingFormData;
  setFormData: React.Dispatch<React.SetStateAction<NewTrainingFormData>>;
  onSubmit: (e: React.FormEvent) => void;
}

export const AdminCreateTrainingForm: React.FC<AdminCreateTrainingFormProps> = ({ formData, setFormData, onSubmit }) => (
  <form onSubmit={onSubmit} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
    <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">Cadastrar Nova Trilha de Aprendizagem</h2>
    <p className="text-xs text-slate-500">Insira as informações do novo treinamento institucional.</p>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-bold text-slate-600 mb-1">Título da Trilha *</label>
        <input
          type="text"
          required
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="Ex: Treinamento em NR-10 e Segurança..."
          className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-600 mb-1">Categoria</label>
        <select
          value={formData.category}
          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
        >
          <option value="Onboarding">Onboarding / Integração</option>
          <option value="Segurança">Segurança do Trabalho & NRs</option>
          <option value="Tecnologia">Tecnologia & Inovação</option>
          <option value="Liderança">Liderança & Gestão</option>
        </select>
      </div>

      <div className="sm:col-span-2">
        <label className="block text-xs font-bold text-slate-600 mb-1">Descrição Detalhada *</label>
        <textarea
          rows={2}
          required
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Descreva o objetivo do treinamento..."
          className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 resize-none focus:outline-none focus:border-accent"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-600 mb-1">Carga Horária (Horas)</label>
        <input
          type="number"
          value={formData.workloadHours}
          onChange={(e) => setFormData({ ...formData, workloadHours: Number(e.target.value) })}
          className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-accent"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-600 mb-1">URL do Vídeo do Módulo 1 (YouTube / Vimeo / S3)</label>
        <input
          type="url"
          value={formData.videoUrl}
          onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
          placeholder="https://www.youtube.com/embed/..."
          className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-accent"
        />
      </div>
    </div>

    <div className="pt-2 flex justify-end">
      <button type="submit" className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all">
        Salvar e Publicar Trilha no LMS
      </button>
    </div>
  </form>
);
