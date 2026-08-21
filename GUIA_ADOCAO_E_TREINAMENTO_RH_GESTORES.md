# 🎓 Guia de Adoção Corporativa & Plano de Treinamento (CoreRH Enterprise)
## Estratégia de Change Management, Capacitação para RH, Gestores e Colaboradores

---

## 📌 Sumário Executivo

A implementação bem-sucedida do **CoreRH Enterprise** transcende a tecnologia: exige um plano estruturado de **Gestão da Mudança (Change Management)** para garantir engajamento, conformidade jurídica e redução de atritos operacionais.

Este guia fornece o **Roteiro de Implantação em 4 Semanas**, a **Matriz de Responsabilidades (RACI)**, os **Roteiros de Workshops Práticos** e os **Indicadores de Sucesso da Adoção**.

---

## 🗓️ 1. Cronograma de Adoção em 4 Semanas

```mermaid
gantt
    title Cronograma de Implementação e Adoção Corporativa (30 Dias)
    dateFormat  YYYY-MM-DD
    section Semana 1: Setup & Governança
    Parametrização de Filiais e Tolerâncias :2026-09-01, 7d
    Importação da Base de Colaboradores e Saldos :2026-09-03, 5d
    section Semana 2: Capacitação do RH/DP
    Workshop de Fechamento de Folha & eSocial :2026-09-08, 4d
    Homologação de Atestados & Mesa de Validação :2026-09-10, 4d
    section Semana 3: Capacitação de Gestores
    Treinamento de Lideranças (Aprovações & Férias) :2026-09-15, 5d
    Workshop de Avaliação 9-Box e PDI :2026-09-17, 4d
    section Semana 4: Go-Live & Colaboradores
    Campanha de Comunicação & Tour Interativo :2026-09-22, 7d
    Go-Live Oficial & Acompanhamento de Ponto :2026-09-25, 6d
```

---

## 👥 2. Matriz RACI de Governança da Implantação

| Atividade / Marco | RH / DP | Gestores de Equipe | Colaboradores | TI / Desenvolvedores |
| :--- | :---: | :---: | :---: | :---: |
| **Configuração de Parâmetros & RLS Multi-Tenant** | C | I | I | **A / R** |
| **Carga de Dados & Saldos de Banco de Horas** | **A / R** | I | I | S |
| **Aprovação de Ajustes de Ponto & Atestados** | C | **A / R** | I | I |
| **Programação e Homologação de Férias CLT** | **A** | **R** | C | I |
| **Fechamento de Folha & Transmissão eSocial** | **A / R** | I | I | S |
| **Registro Diário de Ponto no PWA Mobile** | I | I | **A / R** | S |
| **Participação em Pesquisas de Clima & eNPS** | **A** | I | **R** | I |

*Legenda: **R** = Responsável pela Execução, **A** = Aprovador Final, **C** = Consultado, **S** = Suporte Técnico, **I** = Informado.*

---

## 🏢 3. Roteiro de Treinamento Prático para Equipe de RH / DP

### Módulo RH-01: Gestão Diária de Ponto & Mesa de Validação
- **Objetivo:** Auditar inconsistências diárias e homologar documentos admissionais.
- **Roteiro Prático (Duração: 2 horas):**
  1. Acessar a **Mesa de Validação RH** e conferir documentos extraídos por IA (CNH com QR Code e CIN).
  2. Identificar marcações ímpares no **Espelho de Ponto em Tempo Real**.
  3. Emitir notificações push para colaboradores sobre pendências de batida.

### Módulo RH-02: Fechamento de Folha, Encargos & eSocial
- **Objetivo:** Processar cálculos trabalhistas com precisão jurídica.
- **Roteiro Prático (Duração: 3 horas):**
  1. Executar a simulação de cálculo em **Folha & eSocial** conferindo faixas progressivas do INSS 2026 e IRRF.
  2. Gerar lotes de eventos do eSocial (`S-1200`, `S-2200`, `S-2230`) e verificar protocolos de homologação.
  3. Exportar arquivo **CNAB 240** para o banco e layout de integração **TOTVS / SAP**.

---

## 👔 4. Roteiro de Treinamento Prático para Gestores de Equipe

### Módulo GESTOR-01: Central de Aprovações & Gestão de Jornada
- **Objetivo:** Capacitar a liderança para responder solicitações em menos de 24 horas.
- **Roteiro Prático (Duração: 1.5 horas):**
  1. Navegar na **Central de Aprovações** e filtrar solicitações por tipo (*Atestado*, *Férias*, *Esquecimento*).
  2. Aprovar ou justificar reprovações de horas extras com auditoria registrada.
  3. Monitorar o mapa de calor de absenteísmo da equipe.

### Módulo GESTOR-02: Gestão de Férias & Matriz 9-Box
- **Objetivo:** Planejar escalas sem conflito e conduzir ciclos de desenvolvimento.
- **Roteiro Prático (Duração: 1.5 horas):**
  1. Visualizar o calendário corporativo com sincronização automática (Google/Outlook).
  2. Monitorar alertas de *Risco de Férias em Dobro* (Art. 137 da CLT).
  3. Realizar avaliações de Desempenho e traçar planos de ação no **PDI**.

---

## 📱 5. Estratégia de Engajamento para Colaboradores

1. **Tour Interativo Automático:** No primeiro acesso, o colaborador é guiado pelos recursos essenciais (*Bater Ponto*, *Ver Espelho*, *Pedir Férias*).
2. **Central de Ajuda & Tutoriais:** Acesso com 1 clique a vídeos demonstrativos e FAQ interativo.
3. **PWA Mobile-First:** Instalação direta no smartphone sem necessidade de download em lojas de aplicativos, com suporte completo a registro offline e biometria.

---

## 📊 6. Métricas de Sucesso da Adoção (KPIs)

| Indicador | Meta Esperada (30 Dias) | Ferramenta de Medição |
| :--- | :---: | :---: |
| **Taxa de Adoção do Ponto Mobile** | > 95% dos colaboradores ativos | People Analytics / Auditoria |
| **Tempo Médio de Resposta dos Gestores** | < 24 horas úteis por solicitação | Central de Aprovações |
| **Redução de Chamados sobre Holerite/Férias** | > 70% de redução | Central de Ajuda / Tickets RH |
| **Índice de Satisfação com o Sistema (eNPS)** | Score > +70 (Zona de Excelência) | Módulo Clima & eNPS |
