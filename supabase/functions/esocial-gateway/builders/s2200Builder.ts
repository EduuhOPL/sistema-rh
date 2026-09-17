// ==============================================================================
// CONSTRUTOR DE XML: EVENTO S-2200 (Cadastramento Inicial e Admissão)
// eSocial Layout Versão S-1.2 / S-1.3
// ==============================================================================

export interface S2200InputData {
  company: {
    id: string;
    razao_social: string;
    cnpj: string;
    endereco?: {
      logradouro?: string;
      numero?: string;
      bairro?: string;
      cidade?: string;
      uf?: string;
      cep?: string;
    };
  };
  profile: {
    id: string;
    full_name: string;
    cpf?: string;
    cargo: string;
    departamento: string;
    data_admissao?: string;
    base_salary?: number;
    dependents_count?: number;
    email?: string;
    birth_date?: string; // Opcional ou fallback
  };
  environment?: '1' | '2'; // 1=Produção, 2=Produção Restrita (Homologação)
}

/**
 * Gera o identificador único oficial do evento (Id) conforme padrão do eSocial:
 * ID + (1=CNPJ/2=CPF) + NrInscrição (14 dígitos) + Timestamp (14 dígitos) + Sequencial (6 dígitos) = 37 caracteres.
 */
export function generateESocialEventId(cnpjOrCpf: string, isCnpj: boolean = true): string {
  const cleanId = cnpjOrCpf.replace(/\D/g, '').padStart(isCnpj ? 14 : 11, '0');
  const now = new Date();
  const pad = (n: number, l = 2) => String(n).padStart(l, '0');
  
  const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const seq = String(Math.floor(100000 + Math.random() * 900000)); // 6 dígitos
  const tp = isCnpj ? '1' : '2';

  return `ID${tp}${cleanId}${timestamp}${seq}`;
}

/**
 * Constrói o XML oficial do evento S-2200 a partir dos dados do Supabase.
 */
export function buildS2200Xml(data: S2200InputData): string {
  const missing: string[] = [];
  if (!data.profile.cpf) missing.push('CPF do colaborador');
  if (!data.profile.birth_date) missing.push('data de nascimento do colaborador');
  const addr = data.company.endereco || {};
  if (!addr.logradouro) missing.push('logradouro do endereço da empresa');
  if (!addr.cep) missing.push('CEP do endereço da empresa');
  if (!addr.cidade) missing.push('cidade do endereço da empresa');
  if (!addr.uf) missing.push('UF do endereço da empresa');
  if (missing.length > 0) {
    throw new Error(
      `Dados obrigatórios ausentes para gerar o evento S-2200: ${missing.join(', ')}. Complete o cadastro antes de gerar o evento.`
    );
  }

  const cleanCnpj = data.company.cnpj.replace(/\D/g, '');
  const cleanCpf = data.profile.cpf!.replace(/\D/g, '').padStart(11, '0');
  const eventId = generateESocialEventId(cleanCnpj, true);
  const tpAmb = data.environment || '1';

  const admDate = data.profile.data_admissao || new Date().toISOString().split('T')[0];
  const birthDate = data.profile.birth_date!;
  const salary = Number(data.profile.base_salary || 0).toFixed(2);
  const employeeName = data.profile.full_name.trim().toUpperCase();
  const cargoName = data.profile.cargo.trim().toUpperCase();

  const logradouro = addr.logradouro!;
  const numero = addr.numero || 'S/N';
  const bairro = addr.bairro || '';
  const cidade = addr.cidade!;
  const uf = addr.uf!;
  const cep = addr.cep!.replace(/\D/g, '');

  return `<?xml version="1.0" encoding="UTF-8"?>
<eSocial xmlns="http://www.esocial.gov.br/schema/evt/evtAdmissao/v_S_01_02_00">
  <evtAdmissao Id="${eventId}">
    <ideEvento>
      <tpAmb>${tpAmb}</tpAmb>
      <procEmi>1</procEmi>
      <verProc>CoreRH_v4.2</verProc>
    </ideEvento>
    <ideEmpregador>
      <tpInsc>1</tpInsc>
      <nrInsc>${cleanCnpj}</nrInsc>
    </ideEmpregador>
    <trabalhador>
      <cpfTrab>${cleanCpf}</cpfTrab>
      <nmTrab>${employeeName}</nmTrab>
      <sexo>M</sexo>
      <racaCor>1</racaCor>
      <nascimento>
        <dtNascto>${birthDate}</dtNascto>
        <paisNascto>105</paisNascto>
      </nascimento>
      <endereco>
        <brasil>
          <tpLogdr>R</tpLogdr>
          <dscLograd>${logradouro}</dscLograd>
          <nrLograd>${numero}</nrLograd>
          <bairro>${bairro}</bairro>
          <cep>${cep}</cep>
          <cidade>${cidade}</cidade>
          <uf>${uf}</uf>
        </brasil>
      </endereco>
    </trabalhador>
    <vinculo>
      <matricula>${data.profile.id.slice(0, 30)}</matricula>
      <tpRegTrab>1</tpRegTrab>
      <tpRegPrev>1</tpRegPrev>
      <cadIni>N</cadIni>
      <infoRegimeTrab>
        <infoCLT>
          <dtAdm>${admDate}</dtAdm>
          <tpAdmissao>1</tpAdmissao>
          <tpRegJor>1</tpRegJor>
          <natAtividade>1</natAtividade>
          <tpContr>1</tpContr>
        </infoCLT>
      </infoRegimeTrab>
      <infoContrato>
        <cargo>
          <nmCargo>${cargoName}</nmCargo>
          <cbCargo>212405</cbCargo>
        </cargo>
        <remuneracao>
          <vrSalFx>${salary}</vrSalFx>
          <undSalFixo>7</undSalFixo>
        </remuneracao>
        <duracao>
          <tpContr>1</tpContr>
        </duracao>
        <localTrabalho>
          <localTrabGeral>
            <tpInsc>1</tpInsc>
            <nrInsc>${cleanCnpj}</nrInsc>
          </localTrabGeral>
        </localTrabalho>
      </infoContrato>
    </vinculo>
  </evtAdmissao>
</eSocial>`;
}
