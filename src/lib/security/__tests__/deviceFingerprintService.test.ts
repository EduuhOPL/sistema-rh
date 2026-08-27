import { describe, it, expect, beforeEach } from 'vitest';
import { DeviceFingerprintService } from '../deviceFingerprintService';

describe('Serviço de Device Fingerprinting (DeviceFingerprintService)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('deve gerar fingerprint determinístico contendo prefixo DEV_', () => {
    const info = DeviceFingerprintService.generateFingerprint();

    expect(info.fingerprintHash).toBeDefined();
    expect(info.fingerprintHash).toContain('DEV_');
    expect(info.deviceName).toBeDefined();
    expect(info.screenResolution).toBeDefined();
  });

  it('deve inferir o nome correto do sistema operacional e navegador', () => {
    const uaWindowsChrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
    const name = DeviceFingerprintService.inferDeviceName(uaWindowsChrome);
    expect(name).toBe('Windows PC (Chrome)');

    const uaIPhoneSafari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
    const nameIPhone = DeviceFingerprintService.inferDeviceName(uaIPhoneSafari);
    expect(nameIPhone).toBe('Apple iPhone (Safari)');
  });

  it('não deve confiar automaticamente em dispositivos sem registro prévio', () => {
    expect(DeviceFingerprintService.isDeviceTrustedLocal('DEV_UNKNOWN')).toBe(false);
  });

  it('deve registrar e validar dispositivos confiáveis', async () => {
    const fp1 = 'DEV_1A2B3C4D';
    DeviceFingerprintService.trustCurrentDevice(fp1);

    expect(DeviceFingerprintService.isDeviceTrusted(fp1)).toBe(true);
    expect(DeviceFingerprintService.isDeviceTrusted('DEV_UNKNOWN')).toBe(false);

    const info = DeviceFingerprintService.generateFingerprint();
    const registered = await DeviceFingerprintService.registerTrustedDeviceServer(info);
    expect(registered).toBe(true);
    expect(DeviceFingerprintService.isDeviceTrusted(info.fingerprintHash)).toBe(true);
  });
});
