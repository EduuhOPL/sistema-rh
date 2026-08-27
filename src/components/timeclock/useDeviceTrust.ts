import { useEffect, useState } from 'react';
import { DeviceFingerprintService, DeviceInfo } from '../../lib/security/deviceFingerprintService';

export function useDeviceTrust(profileId: string | undefined) {
  const [deviceInfo] = useState<DeviceInfo>(() => DeviceFingerprintService.generateFingerprint());
  const [isDeviceTrusted, setIsDeviceTrusted] = useState<boolean>(deviceInfo.isTrusted);

  // Confiabilidade do dispositivo é verificada de fato no servidor (tabela
  // `user_trusted_devices`), não apenas no cache local — o cache local só serve
  // de valor otimista imediato enquanto a checagem real está em andamento.
  useEffect(() => {
    if (!profileId) return;
    DeviceFingerprintService.isDeviceTrustedServer(profileId, deviceInfo.fingerprintHash).then(setIsDeviceTrusted);
  }, [profileId, deviceInfo.fingerprintHash]);

  const registerCurrentDeviceAsTrusted = () => {
    DeviceFingerprintService.registerTrustedDeviceServer(deviceInfo).then(() => setIsDeviceTrusted(true));
  };

  return { deviceInfo, isDeviceTrusted, registerCurrentDeviceAsTrusted };
}
