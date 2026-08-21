# 🛠️ Guia Técnico de Extensibilidade & Desenvolvimento da API (CoreRH Enterprise)

**Versão da Arquitetura:** CoreRH v4.2 Enterprise Multi-Tenant  
**Target Runtimes:** Node.js 20+, TypeScript 5.8+, Vite / React 18+, Supabase / PostgreSQL 15+ com RLS  
**Padrões Adotados:** Clean Architecture, Domain-Driven Design (DDD), Portaria MTP nº 671/2021, eSocial S-1.3, WCAG 2.1 AA.

---

## 📌 Sumário

1. [Visão Geral da Arquitetura](#1-visão-geral-da-arquitetura)
2. [Como Criar e Registrar um Novo Módulo](#2-como-criar-e-registrar-um-novo-módulo)
3. [Como Estender o Motor de Folha & Criar Novas Rubricas](#3-como-estender-o-motor-de-folha--criar-novas-rubricas)
4. [Como Criar Novos Conectores de ERP e Relógios Fiscais (AFD)](#4-como-criar-novos-conectores-de-erp-e-relógios-fiscais-afd)
5. [Padrões de Multi-Tenancy e Políticas RLS (Row-Level Security)](#5-padrões-de-multi-tenancy-e-políticas-rls)
6. [Gerenciamento de Feature Flags & Canary Releases](#6-gerenciamento-de-feature-flags--canary-releases)
7. [Camadas de Cache (Redis) e Rate Limiting](#7-camadas-de-cache-redis-e-rate-limiting)
8. [Pipeline de Testes & Verificação de Qualidade](#8-pipeline-de-testes--verificação-de-qualidade)

---

## 🏗️ 1. Visão Geral da Arquitetura

O CoreRH é estruturado em camadas desacopladas:

```
src/
├── components/          # Telas operacionais e componentes de UI atômicos (Design System)
├── context/             # Provedores de contexto (AuthContext, Multi-Tenant Session)
├── lib/
│   ├── cache/          # Cache multi-camadas (React Query em L1 + Redis em L2)
│   ├── crypto/         # Assinatura SHA-256 e encadeamento criptográfico Portaria 671
│   ├── features/       # Motor de Feature Flags e Canary Delivery
│   ├── security/       # Rate Limiting (Sliding Window) e sanitização
│   └── validation/     # Validadores de CPF, CNPJ, PIS e regras trabalhistas
├── services/            # Lógica de negócio e integrações (eSocial, ERPs, AFD, Folha, OCR)
├── store/               # Gerenciamento de estado global com Zustand (useUIStore)
└── types/               # Definições centrais TypeScript (rh.ts)
```

---

## 🚀 2. Como Criar e Registrar um Novo Módulo

Para adicionar uma nova funcionalidade (ex: *Módulo de Saúde Ocupacional & Exames PCMSO*):

### Passo 1: Definir os Tipos em `src/types/rh.ts`
```typescript
export interface MedicalExamRecord {
  id: string;
  company_id: string;
  user_id: string;
  exam_type: 'ADMISSIONAL' | 'PERIODICO' | 'RETORNO_TRABALHO' | 'DEMISSIONAL';
  exam_date: string;
  doctor_crm: string;
  is_fit: boolean;
  certificate_url?: string;
  created_at: string;
}
```

### Passo 2: Criar o Serviço de Negócio em `src/services/healthExamService.ts`
```typescript
export class HealthExamService {
  public static async scheduleExam(payload: Partial<MedicalExamRecord>): Promise<MedicalExamRecord> {
    // Validação e persistência via Supabase
    return { ...payload, id: `exam-${Date.now()}` } as MedicalExamRecord;
  }
}
```

### Passo 3: Criar a Tela em `src/components/HealthExamsScreen.tsx`
```tsx
import React from 'react';
import { Card } from './ui/Card';

export const HealthExamsScreen: React.FC = () => {
  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-bold">Saúde Ocupacional (PCMSO)</h1>
      <Card className="p-5">Lista de exames e agendamentos...</Card>
    </div>
  );
};
```

### Passo 4: Registrar no Roteamento (`src/components/AppLayout.tsx` e `src/App.tsx`)
1. Adicione a chave no tipo `ActiveTab` e no dicionário `TAB_TITLES` em `AppLayout.tsx`.
2. Adicione o botão no menu de navegação da sidebar.
3. Importe via `lazy()` e renderize com `<ProtectedRoute>` em `App.tsx`.

---

## 💰 3. Como Estender o Motor de Folha & Criar Novas Rubricas

O serviço [`payrollCalculationService.ts`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/services/payrollCalculationService.ts) processa eventos de folha:

```typescript
// Adicionando um novo adicional (ex: Adicional de Periculosidade 30%)
export function calculateHazardPay(baseSalary: number): PayslipItem {
  return {
    rubric_code: '020',
    description: 'Adicional de Periculosidade (30%)',
    item_type: 'PROVENTO',
    reference_quantity: 30,
    amount: Number((baseSalary * 0.30).toFixed(2)),
  };
}
```

---

## 🔌 4. Como Criar Novos Conectores de ERP e Relógios Fiscais (AFD)

### 4.1 Novo Exportador de ERP em `src/services/erpPayrollIntegrationService.ts`
```typescript
export class ERPPayrollIntegrationService {
  public static generateSeniorHcmLayout(payslips: Payslip[]): string {
    return payslips
      .map(p => `SENIOR|${p.user_id}|${p.employee_cpf}|${p.net_salary}`)
      .join('\r\n');
  }
}
```

### 4.2 Novo Parser de Relógio de Ponto REP em `src/services/afdPunchImporterService.ts`
- O layout de linha tipo 3 da Portaria 671 é padronizado:
  - Posições 1-9: NSR
  - Posição 10: Tipo (3 = Batida)
  - Posições 11-18: Data (`DDMMAAAA`)
  - Posições 19-22: Hora (`HHMM`)
  - Posições 23-34: PIS / CPF

---

## 🔒 5. Padrões de Multi-Tenancy e Políticas RLS

Todas as tabelas no PostgreSQL/Supabase devem conter a coluna `company_id` e políticas de segurança RLS ativas:

```sql
-- Exemplo de política de isolamento multi-tenant
ALTER TABLE public.hr_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_policy"
ON public.hr_documents
FOR ALL
USING (
  company_id = (SELECT company_id FROM public.user_profiles WHERE id = auth.uid())
);
```

---

## 🚩 6. Gerenciamento de Feature Flags & Canary Releases

Utilize [`featureFlags.ts`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/lib/features/featureFlags.ts) para lançamentos graduais seguros:

```typescript
import { FeatureFlagsService } from '../lib/features/featureFlags';

// Verificação de liberação com contexto do usuário
const isNewModuleActive = FeatureFlagsService.isEnabled('FEATURE_NEW_RECRUITMENT_KANBAN', {
  userId: currentUser.id,
  role: currentUser.role,
  companyId: currentUser.company_id,
});
```

---

## ⚡ 7. Camadas de Cache (Redis) e Rate Limiting

- **Cache L2:** Utilize [`redisCacheService.ts`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/lib/cache/redisCacheService.ts) para dados estáticos com TTL e namespaces:
  ```typescript
  const cachedSettings = await RedisCacheService.getOrSet('company-settings', companyId, async () => {
    return await fetchCompanySettingsFromDB(companyId);
  }, 3600); // 1 hora de TTL
  ```
- **Rate Limiting:** Utilize [`rateLimiter.ts`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/lib/security/rateLimiter.ts) para proteger rotas contra abusos.

---

## 🧪 8. Pipeline de Testes & Verificação de Qualidade

Antes de submeter pull requests ou builds de produção, execute a bateria completa de validação:

```bash
# 1. Executar todos os testes automatizados
npm run test

# 2. Validar tipagem TypeScript estrita
npx tsc --noEmit

# 3. Compilar bundle de produção
npm run build
```
