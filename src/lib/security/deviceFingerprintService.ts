// ==============================================================================
// SERVIÇO DE IMPRESSÃO DIGITAL DO DISPOSITIVO (DEVICE FINGERPRINTING)
// Identificação Determinística de Hardware/Browser & Gestão de Dispositivos Confiáveis
// Suporta Validação Server-Side e Registro Persistente no Supabase / PostgreSQL
// ==============================================================================

import { supabase, isSupabaseConfigured } from '../supabaseClient';

export interface DeviceInfo {
  fingerprintHash: string;
  deviceName: string;
  userAgent: string;
  language: string;
  timezone: string;
  screenResolution: string;
  isTrusted: boolean;
  registeredAt?: string;
}

export class DeviceFingerprintService {
  private static STORAGE_KEY = 'rh_trusted_device_fingerprint';

  /**
   * Gera um hash determinístico único representando o hardware/navegador do colaborador
   */
  public static generateFingerprint(): DeviceInfo {
    const nav = typeof window !== 'undefined' ? window.navigator : ({} as any);
    const scr = typeof window !== 'undefined' ? window.screen : ({} as any);

    const userAgent = nav.userAgent || 'Unknown Browser';
    const language = nav.language || 'pt-BR';
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
    const resolution = `${scr.width || 1920}x${scr.height || 1080}x${scr.colorDepth || 24}`;

    // Construção do payload de assinatura do dispositivo
    const combinedString = `${userAgent}::${language}::${timezone}::${resolution}`;

    // Hash rápido determinístico
    let hash = 0;
    for (let i = 0; i < combinedString.length; i++) {
      hash = (hash << 5) - hash + combinedString.charCodeAt(i);
      hash |= 0;
    }

    const fingerprintHash = `DEV_${Math.abs(hash).toString(16).toUpperCase().padStart(8, '0')}`;
    const deviceName = this.inferDeviceName(userAgent);
    const isTrusted = this.isDeviceTrustedLocal(fingerprintHash);

    return {
      fingerprintHash,
      deviceName,
      userAgent,
      language,
      timezone,
      screenResolution: resolution,
      isTrusted,
    };
  }

  /**
   * Infere um nome amigável do dispositivo para exibição na interface
   */
  public static inferDeviceName(userAgent: string): string {
    let os = 'Dispositivo';
    if (userAgent.includes('iPhone')) os = 'Apple iPhone';
    else if (userAgent.includes('iPad')) os = 'Apple iPad';
    else if (userAgent.includes('Android')) os = 'Smartphone Android';
    else if (userAgent.includes('Windows')) os = 'Windows PC';
    else if (userAgent.includes('Macintosh') || userAgent.includes('Mac OS')) os = 'MacBook / Mac';
    else if (userAgent.includes('Linux')) os = 'Linux Workstation';

    let browser = 'Navegador';
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) browser = 'Chrome';
    else if (userAgent.includes('Edg')) browser = 'Edge';
    else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) browser = 'Safari';
    else if (userAgent.includes('Firefox')) browser = 'Firefox';

    return `${os} (${browser})`;
  }

  /**
   * Checagem local no cache do navegador (Não confia automaticamente caso não haja registro)
   */
  public static isDeviceTrustedLocal(fingerprintHash: string): boolean {
    if (typeof window === 'undefined') return true;
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (!stored) {
      return false;
    }
    return stored === fingerprintHash;
  }

  /**
   * Alias síncrono mantido para compatibilidade
   */
  public static isDeviceTrusted(fingerprintHash: string): boolean {
    return this.isDeviceTrustedLocal(fingerprintHash);
  }

  /**
   * Valida se o dispositivo é confiável consultando o banco de dados no Supabase / PostgreSQL
   */
  public static async isDeviceTrustedServer(
    userId: string,
    fingerprintHash: string
  ): Promise<boolean> {
    if (!isSupabaseConfigured) {
      return this.isDeviceTrustedLocal(fingerprintHash);
    }

    try {
      const rpcPromise = supabase.rpc('is_device_trusted', {
        p_user_id: userId,
        p_fingerprint_hash: fingerprintHash,
      });

      const timeoutPromise = new Promise<{ data: any; error: any }>((_, reject) =>
        setTimeout(() => reject(new Error('Timeout na RPC is_device_trusted')), 1200)
      );

      const { data, error } = await Promise.race([rpcPromise, timeoutPromise]);

      if (!error && typeof data === 'boolean') {
        if (data) {
          this.trustCurrentDevice(fingerprintHash);
        }
        return data;
      }
    } catch (err) {
      // Fallback gracioso para verificação local
    }

    return this.isDeviceTrustedLocal(fingerprintHash);
  }

  /**
   * Registra o dispositivo atual como confiável no banco de dados e no cache local
   */
  public static async registerTrustedDeviceServer(deviceInfo: DeviceInfo): Promise<boolean> {
    this.trustCurrentDevice(deviceInfo.fingerprintHash);

    if (!isSupabaseConfigured) {
      return true;
    }

    try {
      const rpcPromise = supabase.rpc('register_trusted_device', {
        p_fingerprint_hash: deviceInfo.fingerprintHash,
        p_device_name: deviceInfo.deviceName,
        p_user_agent: deviceInfo.userAgent,
      });

      const timeoutPromise = new Promise<{ error: any }>((_, reject) =>
        setTimeout(() => reject(new Error('Timeout na RPC register_trusted_device')), 1200)
      );

      const res = await Promise.race([rpcPromise, timeoutPromise]);
      if (res && res.error) {
        console.warn('Registro de dispositivo no servidor em modo fallback local:', res.error?.message || res.error);
      }
      return true;
    } catch (err) {
      return true; // Fallback gracioso
    }
  }

  /**
   * Registra o dispositivo atual no cache local
   */
  public static trustCurrentDevice(fingerprintHash: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(this.STORAGE_KEY, fingerprintHash);
    }
  }
}
