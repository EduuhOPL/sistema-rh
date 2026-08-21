# 📘 Grid RH - Gestão Integrativa de Pessoas
## Documentação Completa de Arquitetura, 25 Módulos Operacionais, Multi-Tenancy, Folha, ATS, Benefícios, D&I, Nova Arquitetura de Ponto REP-P sem Fotos (PIN 4 Dígitos + Device Fingerprinting + Geofencing + Encadeamento SHA-256), Motor Determinístico de Regras Trabalhistas, Leitor PDF417 de CNH (100% Matemático), Auto-Tabulação, Assinatura Digital, SCORM/xAPI, Acessibilidade WCAG 2.1, Desempenho, Cache Redis, Rate Limiting, CI/CD, OpenAPI, Feature Flags, Ecossistema de Integrações, Data Warehouse / BI, Benchmarking Interno e Central de Ajuda

---

## 📌 Sumário Executivo

O **Grid RH - Gestão Integrativa de Pessoas** é um ecossistema corporativo completo para **Recursos Humanos (RH)** e **Departamento Pessoal (DP)**, desenvolvido para atender a legislação trabalhista brasileira (**CLT**, **Portaria MTP nº 671/2021** para REP-P, **eSocial**, **MP 2.200-2/2001 e Lei nº 14.063/2020** para Assinatura Eletrônica, **LGPD nº 13.709/2018** e **Diretrizes de Acessibilidade WCAG 2.1 AA**).

---

## ⏱️ 1. Nova Arquitetura do Ponto Eletrônico REP-P (Portaria 671 / MTP)

A autenticação e irrefutabilidade do registro de ponto operam sob 4 pilares criptográficos e físicos, **sem dependência de fotos ou validação manual**:

1. **Autenticação com Sessão Ativa + PIN de Segurança (4 Dígitos)**:
   - Registro individual ágil via teclado numérico virtual. Permite uso tanto em smartphones pessoais quanto em tablets compartilhados na portaria (Modo Quiosque).
2. **Impressão Digital do Dispositivo (Device Fingerprinting)**:
   - Serviço [`deviceFingerprintService.ts`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/lib/security/deviceFingerprintService.ts) gerando identificador determinístico de hardware/navegador. Reconhece *Dispositivos Confiáveis* (*Trusted Devices*) e detecta tentativas de registros em aparelhos não autorizados.
3. **Cerca Geográfica Estrita (Geofencing GPS via Haversine)**:
   - Validação física em tempo real da proximidade do colaborador com as coordenadas da matriz ou filial (ex: raio de 200m).
4. **Corrente Criptográfica SHA-256 Encadeada (Ledger Imutável)**:
   - Cada marcação gera um hash irrevogável assinado:
     `Hash = SHA-256(ID + Timestamp + UserID + Lat + Long + DeviceFingerprint + PreviousHash + SecretSalt)`
   - Emissão instantânea do Comprovante de Registro de Ponto do Trabalhador (CRPT) com validade jurídica absoluta.

---

## 🏢 2. Motor de Regras, BI, Governança & Suporte

### 2.1 Motor Determinístico de Regras Trabalhistas (100% Explicável)
- Serviço [`businessRuleAlertEngine.ts`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/services/businessRuleAlertEngine.ts) com regras explícitas para:
  - *Burnout & Fadiga* (Art. 59 CLT: > 10h extras/mês)
  - *Risco de Turnover* (> 24 meses sem promoção + performance < 3.0)
  - *Férias em Dobro* (Art. 137 CLT: < 45 dias para vencer)
  - *Absenteísmo & Equidade Salarial* (Art. 461 CLT).

### 2.2 Decodificador Matemático PDF417 de CNH (100% Local / Zero Custo)
- Serviço [`pdf417DocumentDecoder.ts`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/lib/scanner/pdf417DocumentDecoder.ts) com decodificação matemática Reed-Solomon do verso da CNH.

### 2.3 Formulários com Auto-Tabulação e Módulo 11
- Salto automático de foco entre campos ao completar a quantidade exata de dígitos na [`OnboardingScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/OnboardingScreen.tsx).

### 2.4 Central de Ajuda & Manual Interativo In-App
- Componente [`HelpCenterModal.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/help/HelpCenterModal.tsx) com vídeos tutoriais, FAQ com busca instantânea e abertura de chamados ao RH.

### 2.5 Guia de Extensibilidade da API & Plano de Treinamento
- Manuais [`DEVELOPER_EXTENSION_GUIDE.md`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/DEVELOPER_EXTENSION_GUIDE.md) e [`GUIA_ADOCAO_E_TREINAMENTO_RH_GESTORES.md`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/GUIA_ADOCAO_E_TREINAMENTO_RH_GESTORES.md).

### 2.6 Data Warehouse / BI & Benchmarking Interno
- [`biDataWarehouseService.ts`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/services/biDataWarehouseService.ts) e [`internalBenchmarkingService.ts`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/services/internalBenchmarkingService.ts).

### 2.7 Ecossistema de Integrações Externas
- Conectores **eSocial Oficial**, **TOTVS**, **SAP**, **CNAB 240**, **Google/Outlook Calendar** e **Importador AFD Portaria 671**.

---

## 🎨 3. Experiência do Usuário (UX), Acessibilidade & Produtividade

- **Acessibilidade WCAG 2.1 AA:** Ajuste de fontes e Alto Contraste via [`AccessibilityControlBar.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/accessibility/AccessibilityControlBar.tsx).
- **Modo Escuro (Dark Mode):** Alternância instantânea no `useUIStore.ts`.
- **Mobile-First & PWA:** Bottom dock com botões táteis de 48px, feedback háptico (*Vibration API*), GPS de alta precisão e fila offline com sincronização automática.
- **Tour Interativo de Onboarding:** Guia passo a passo ilustrado no [`UserOnboardingTour.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/onboarding/UserOnboardingTour.tsx).

---

## 💻 4. Módulos Operacionais do Sistema (25 Módulos)

1. **Ponto Eletrônico REP-P (Portaria 671):** Autenticação PIN 4 dígitos, Device Fingerprinting, Geofencing e Encadeamento SHA-256 ([`TimeClockScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/TimeClockScreen.tsx)).
2. **Espelho de Ponto em Tempo Real:** Visualização detalhada e alertas push via WebSocket ([`TimesheetScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/TimesheetScreen.tsx)).
3. **Central de Aprovações:** Gestão unificada de atestados, ajustes de ponto e férias ([`ApprovalsHubScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/ApprovalsHubScreen.tsx)).
4. **Folha de Pagamento (Payroll):** Cálculo de INSS progressivo 2026, IRRF com dependentes, FGTS 8%, DSR e holerite digital ([`PayrollScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/PayrollScreen.tsx)).
5. **Hub de Integrações & Ecossistema:** Painel para eSocial, ERPs (TOTVS/SAP), Google/Outlook e Importador AFD ([`IntegrationsHubScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/IntegrationsHubScreen.tsx)).
6. **Benchmarking Interno & Data Warehouse BI:** Comparativo multi-unidade e exportação anonimizada ([`InternalBenchmarkingScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/InternalBenchmarkingScreen.tsx)).
7. **Recrutamento & Seleção (ATS Kanban):** 6 etapas de triagem e admissão integrada ([`RecruitmentScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/RecruitmentScreen.tsx)).
8. **Portal do Candidato:** Vagas públicas e autosserviço de acompanhamento ([`CandidatePortalScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/CandidatePortalScreen.tsx)).
9. **Plano de Carreira & Sucessão:** Trilhas em Y e Matriz de Sucessão ([`CareerSuccessionScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/CareerSuccessionScreen.tsx)).
10. **Gestão de Benefícios:** Catálogo corporativo com rateio Empresa x Colaborador ([`BenefitsManagementScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/BenefitsManagementScreen.tsx)).
11. **Diversidade & Inclusão (D&I):** Painéis de representatividade e paridade salarial ([`DiversityInclusionScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/DiversityInclusionScreen.tsx)).
12. **Gestão de Férias & Riscos CLT:** Férias, abono e alertas de Férias em Dobro ([`VacationManagementScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/VacationManagementScreen.tsx)).
13. **Admissão Digital & Leitor PDF417:** Leitura matemática do verso da CNH e formulário com auto-tabulação ([`OnboardingScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/OnboardingScreen.tsx)).
14. **Mesa de Validação do RH:** Homologação de admissões ([`OnboardingValidationScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/OnboardingValidationScreen.tsx)).
15. **Prontuário Digital:** Dossiê eletrônico funcional ([`DigitalDossierScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/DigitalDossierScreen.tsx)).
16. **Organograma Corporativo:** Árvore hierárquica visual ([`OrgChartScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/OrgChartScreen.tsx)).
17. **Matriz 9-Box & PDI:** Desempenho x Potencial ([`PerformancePDIScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/PerformancePDIScreen.tsx)).
18. **LMS & Treinamentos:** SCORM 1.2/2004 e eventos xAPI ([`LMSTrainingScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/LMSTrainingScreen.tsx)).
19. **Clima & eNPS:** Blind Ephemeral Token anti-duplicidade ([`ClimateNpsScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/ClimateNpsScreen.tsx)).
20. **People Analytics & Motor de Alertas:** Diagnóstico preventivo de Burnout, Turnover e Férias ([`PeopleAnalyticsDashboard.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/PeopleAnalyticsDashboard.tsx)).
21. **Relatório Fiscal AEJ:** Arquivo Eletrônico de Jornada da Portaria 671 ([`AEJReportView.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/AEJReportView.tsx)).
22. **Trilha de Auditoria & LGPD:** Logs de acessos a dados sensíveis ([`AuditTrailScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/audit/AuditTrailScreen.tsx)).
23. **Painel Executivo:** Hub central com widgets personalizáveis ([`ExecutiveHomeDashboard.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/ExecutiveHomeDashboard.tsx)).
24. **Configurações Multi-Empresa:** Administração de matriz e filiais ([`CompanySettingsScreen.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/CompanySettingsScreen.tsx)).
25. **Central de Ajuda In-App:** Tutoriais em vídeo, FAQ e chamados ao RH ([`HelpCenterModal.tsx`](file:///c:/Users/eduardo.souza/Desktop/Projetos/RH/src/components/help/HelpCenterModal.tsx)).

---

## 🧪 5. Suíte de Testes Automatizados

```bash
✓ src/lib/security/__tests__/deviceFingerprintService.test.ts (3 tests)
✓ src/services/__tests__/esocialIntegrationService.test.ts (3 tests)
✓ src/__tests__/integration/pontoWorkflow.test.ts (3 tests)
✓ src/store/__tests__/useUIStore.test.ts (6 tests)
✓ src/services/__tests__/ocrExtractionService.test.ts (4 tests)
✓ src/lib/crypto/__tests__/pontoSignatureService.test.ts (3 tests)
✓ src/lib/validation/__tests__/validators.test.ts (10 tests)
✓ src/services/__tests__/biDataWarehouseService.test.ts (4 tests)
✓ src/lib/cache/__tests__/redisCacheService.test.ts (4 tests)
✓ src/lib/security/__tests__/rateLimiter.test.ts (4 tests)
✓ src/lib/scanner/__tests__/pdf417DocumentDecoder.test.ts (2 tests)
✓ src/services/__tests__/calendarSyncService.test.ts (2 tests)
✓ src/services/__tests__/payrollCalculationService.test.ts (3 tests)
✓ src/services/__tests__/businessRuleAlertEngine.test.ts (3 tests)
✓ src/lib/features/__tests__/featureFlags.test.ts (4 tests)
✓ src/services/__tests__/afdPunchImporterService.test.ts (2 tests)
✓ src/services/__tests__/internalBenchmarkingService.test.ts (2 tests)

Test Files  17 passed (17)
      Tests  62 passed (62)
  Duration  12.15s
```
