// ==============================================================================
// TIPOS E INTERFACES CENTRALIZADAS DO ESOCIAL GATEWAY (SUPABASE EDGE RUNTIME)
// ==============================================================================

export type ESocialEventType = 'S-2200' | 'S-1200' | 'S-2230' | 'S-1210' | 'S-2299';
export type ESocialStatus = 'GERADO' | 'ENVIADO' | 'PROCESSADO_SUCESSO' | 'ERRO_VALIDACAO';

export interface ESocialGatewayRequest {
  action: 'generate-s2200' | 'generate-s1200' | 'validate-xml' | 'transmit-event' | 'list-events';
  company_id?: string;
  user_id?: string; // Colaborador (profile id)
  payslip_id?: string; // Holerite id para S-1200
  event_id?: string; // ID do evento registrado em esocial_events
  xml?: string; // Para validação avulsa
  event_type?: ESocialEventType;
  environment?: 'PRODUCAO' | 'PRODUCAO_RESTRITA'; // 1 ou 2
}

export interface ValidationIssue {
  field: string;
  message: string;
  severity: 'ERROR' | 'WARNING';
}

export interface XsdValidationResult {
  valid: boolean;
  schemaNamespace: string;
  schemaVersion: string;
  issues: ValidationIssue[];
  validatedAt: string;
}

export interface DigitalCertificateConfig {
  certBase64?: string; // Arquivo .pfx / .p12 codificado em Base64
  passphrase?: string;
  alias?: string;
  source?: 'VAULT' | 'ENV' | 'UPLOAD';
}

export interface DigitalSignatureResult {
  signed: boolean;
  status: 'PENDING_CERTIFICATE' | 'SIGNED' | 'ERROR';
  signatureAlgorithm?: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256';
  canonicalizationAlgorithm?: 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315';
  message: string;
  signedXml?: string;
}

export interface ESocialEventResponse {
  success: boolean;
  event_id?: string;
  event_type?: ESocialEventType;
  company_id?: string;
  user_id?: string;
  reference_period?: string;
  xml?: string;
  validation: XsdValidationResult;
  digital_signature: DigitalSignatureResult;
  transmission?: {
    status: 'NOT_TRANSMITTED' | 'BLOCKED_PENDING_CERTIFICATE' | 'ACCEPTED' | 'REJECTED';
    protocol?: string;
    message: string;
  };
  error?: string;
}
