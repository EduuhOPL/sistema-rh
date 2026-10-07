import React, { useState } from 'react';
import { Building } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUIStore } from '../../store/useUIStore';

/** Seletor de empresa do dono da plataforma. Destaca quando ele atua em cliente. */
export const CompanySwitcher: React.FC = () => {
  const { profile, ownerCompanies, switchCompany } = useAuth();
  const notify = useUIStore((s) => s.addNotification);
  const [switching, setSwitching] = useState(false);

  if (!profile?.isPlatformOwner || ownerCompanies.length === 0) return null;

  const inClient = profile.companyId !== profile.homeCompanyId;

  const change = async (companyId: string) => {
    setSwitching(true);
    const { error } = await switchCompany(companyId);
    setSwitching(false);
    if (error) notify({ type: 'error', message: `Não foi possível trocar de empresa: ${error}` });
  };

  return (
    <label
      className={`flex items-center gap-1.5 rounded border px-2 py-1 text-xs font-semibold ${
        inClient ? 'border-amber-400 bg-amber-50 text-amber-800' : 'border-line bg-app-raised text-ink-muted'
      }`}
      title={inClient ? 'Você está atuando dentro de uma empresa cliente (ações ficam registradas na auditoria dela)' : 'Empresa ativa'}
    >
      <Building className="h-3.5 w-3.5" />
      <span className="hidden lg:inline">{inClient ? 'Atuando em:' : 'Empresa:'}</span>
      <select
        aria-label="Empresa ativa"
        disabled={switching}
        value={profile.companyId}
        onChange={(e) => change(e.target.value)}
        className="max-w-[110px] lg:max-w-[160px] bg-transparent text-xs font-semibold focus:outline-none"
      >
        {ownerCompanies.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nomeFantasia}{c.isHome ? ' (minha)' : ''}
          </option>
        ))}
      </select>
    </label>
  );
};
