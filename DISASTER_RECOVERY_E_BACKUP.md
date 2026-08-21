# 🛡️ Política de Backup, Continuidade de Negócios e Disaster Recovery (CoreRH Enterprise)

**Documento:** Plano de Recuperação de Desastres (DRP) & Estratégia de Backup  
**Versão:** 4.2  
**Data:** 21 de Agosto de 2026  
**Classificação:** Confidencial / Governança Corporativa  
**Conformidade:** LGPD (Lei 13.709/2018), Portaria MTP nº 671/2021 (REP-P) e ISO 27001

---

## 📌 1. Objetivos de Recuperação (SLAs de Resiliência)

Para assegurar a continuidade ininterrupta das operações de RH, Departamento Pessoal e Controle de Ponto dos múltiplos tenants, o sistema opera sob os seguintes acordos de nível de serviço:

| Métrica | Meta Operacional | Descrição |
| :--- | :---: | :--- |
| **RPO (Recovery Point Objective)** | **< 1 Minuto** | Perda máxima tolerável de dados transacionais em caso de pane catastrófica. |
| **RTO (Recovery Time Objective)** | **< 15 Minutos** | Tempo máximo para restabelecimento completo de todos os serviços essenciais. |
| **Disponibilidade (SLA)** | **99.95%** | Uptime operacional garantido para registro de ponto e emissão de folha. |

---

## 🗄️ 2. Arquitetura de Backup em Camadas

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CORE POSTGRESQL CLUSTER                          │
│                                                                             │
│   ┌──────────────────────────────┐         ┌────────────────────────────┐   │
│   │    Primary Node (Multi-AZ)   ├────────►│  Standby Replica (Hot Sync)│   │
│   └──────────────┬───────────────┘         └────────────────────────────┘   │
│                  │                                                          │
│   ┌──────────────▼───────────────┐                                          │
│   │ Continuous WAL Archiving     │ (Envio contínuo a cada transação)         │
│   └──────────────┬───────────────┘                                          │
└──────────────────┼──────────────────────────────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────────────────────────────┐
│                   ARMAZENAMENTO DE BACKUP MULTI-REGIÃO                      │
│                                                                             │
│   ┌──────────────────────────────┐         ┌────────────────────────────┐   │
│   │   S3 Primary Vault (SP)      ├────────►│ S3 Disaster Recovery Vault │   │
│   │   (Criptografia AES-256)     │ Cross-  │ (Região Secundária)        │   │
│   │   Point-in-Time Recovery     │ Region  │ Imutável (Object Lock)     │   │
│   └──────────────────────────────┘         └────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Tipos de Backup Executados
1. **Backups Contínuos de WAL (Write-Ahead Logging):**
   - Transmitidos a cada transação confirmada para o storage de retenção.
   - Permite a restauração para **qualquer segundo específico no tempo** (*Point-in-Time Recovery - PITR*), garantindo RPO < 1 minuto.
2. **Snapshots Diários Completos (Full Database Dump):**
   - Executados automaticamente às 02:00 UTC (horário de menor tráfego).
   - Retenção: 30 dias na camada ativa, 7 anos em camada fria (*Glacier*) para conformidade trabalhista (CLT).
3. **Backup Criptografado de Documentos do Storage:**
   - Dossiês funcionais, atestados médicos, fotos de ponto e contratos assinados são replicados assincronamente entre regiões com versionamento e bloqueio de exclusão (*WORM / Object Lock*).

---

## 🔒 3. Integridade Criptográfica dos Registros de Ponto (Portaria 671)

Conforme exigido pelo Artigo 75 da Portaria MTP nº 671/2021:
- Cada batida de ponto possui um hash criptográfico `SHA-256` encadeado com o registro anterior (`previous_hash`).
- Durante o procedimento de Disaster Recovery, o script de validação recalcula toda a cadeia de hashes para atestar que nenhum registro foi corrompido, adulterado ou suprimido após o restore.

---

## 🚨 4. Procedimento de Failover e Disaster Recovery Runbook

Em caso de indisponibilidade severa da zona primária:

```bash
# 1. Acionamento do failover automático para a réplica síncrona
promote-standby --cluster=rh-production-db

# 2. Em caso de perda total, inicialização do Point-in-Time Recovery (PITR)
pg_restore --target-time="2026-08-21 09:20:00-03" --s3-vault=backup-primary

# 3. Verificação de integridade da cadeia de hashes do ponto
npm run verify-audit-signatures

# 4. Redirecionamento de DNS e tráfego da API
route53-failover --domain=api.corerh.com.br --target=region-dr
```

---

## 🧪 5. Rotina de Testes e Simulações Periódicas (DR Drills)

- **Frequência:** Simulações trimestrais de recuperação de desastres (*Chaos Engineering & DR Drills*).
- **Critérios de Aprovação:**
  - Restabelecimento do banco de dados em menos de 15 minutos (RTO validado).
  - Integridade de 100% dos dados dos múltiplos tenants confirmada por queries de validação de RLS.
  - Zero divergências na cadeia de hashes de ponto da Portaria 671.
