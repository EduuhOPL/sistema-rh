import React, { useState, useRef, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useConsent } from '../../lib/consent/consent';

export interface FacialRecognitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmPhoto: (photoBase64: string) => void;
}

export const FacialRecognitionModal: React.FC<FacialRecognitionModalProps> = ({
  isOpen,
  onClose,
  onConfirmPhoto,
}) => {
  // Consentimento gravado no servidor (com versao e data), nao no navegador.
  const facialConsent = useConsent('FACIAL', isOpen);
  const hasLgpdConsent = facialConsent.status === 'granted';

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [livenessPassed, setLivenessPassed] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const motionHitsRef = useRef<number>(0);
  const motionIntervalRef = useRef<number | null>(null);

  // Amostragem de baixa resolução (32x24) do quadro atual para detectar
  // movimento real entre quadros (pisco, oscilação natural da cabeça) — em
  // vez de liberar a captura após um tempo fixo, o que passaria igualmente
  // com uma foto estática parada na frente da câmera.
  const MOTION_SAMPLE_WIDTH = 32;
  const MOTION_SAMPLE_HEIGHT = 24;
  const MOTION_DIFF_THRESHOLD = 10; // diferença média de intensidade (0-255) por pixel amostrado
  const MOTION_HITS_REQUIRED = 3; // nº de amostras com movimento real antes de liberar a captura

  const checkMotion = () => {
    const video = videoRef.current;
    const sampleCanvas = sampleCanvasRef.current;
    if (!video || !sampleCanvas || video.readyState < 2) return;

    const ctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, MOTION_SAMPLE_WIDTH, MOTION_SAMPLE_HEIGHT);
    const frame = ctx.getImageData(0, 0, MOTION_SAMPLE_WIDTH, MOTION_SAMPLE_HEIGHT).data;

    if (prevFrameRef.current) {
      let diffSum = 0;
      let sampleCount = 0;
      for (let i = 0; i < frame.length; i += 4) {
        diffSum += Math.abs(frame[i] - prevFrameRef.current[i]);
        sampleCount++;
      }
      const avgDiff = diffSum / sampleCount;

      if (avgDiff > MOTION_DIFF_THRESHOLD) {
        motionHitsRef.current += 1;
        if (motionHitsRef.current >= MOTION_HITS_REQUIRED) {
          setLivenessPassed(true);
          if (motionIntervalRef.current) {
            window.clearInterval(motionIntervalRef.current);
            motionIntervalRef.current = null;
          }
        }
      }
    }

    prevFrameRef.current = frame;
  };

  useEffect(() => {
    if (isOpen && hasLgpdConsent && !stream) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, hasLgpdConsent]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      setStream(mediaStream);
      setIsCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      prevFrameRef.current = null;
      motionHitsRef.current = 0;
      motionIntervalRef.current = window.setInterval(checkMotion, 200);
    } catch (err) {
      console.error('Erro ao acessar câmera:', err);
      setCameraError('Não foi possível acessar a câmera. Verifique as permissões do seu navegador.');
    }
  };

  const stopCamera = () => {
    if (motionIntervalRef.current) {
      window.clearInterval(motionIntervalRef.current);
      motionIntervalRef.current = null;
    }
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  const handleGiveLgpdConsent = async () => {
    try {
      await facialConsent.grant();
    } catch {
      setCameraError('Não foi possível registrar o consentimento agora. Tente novamente.');
    }
  };

  const takeSnapshot = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setCapturedPhoto(dataUrl);
        stopCamera();
      }
    }
  };

  const handleConfirm = () => {
    if (capturedPhoto) {
      onConfirmPhoto(capturedPhoto);
      onClose();
    }
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
    setLivenessPassed(false);
    startCamera();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        stopCamera();
        onClose();
      }}
      title="Reconhecimento Facial (Validação Biométrica)"
      description="Confirmação de presença via foto em tempo real"
      size="md"
    >
      {!hasLgpdConsent ? (
        <div className="flex flex-col gap-4 py-2 font-sans text-ink">
          <div className="p-4 bg-accent-soft border border-accent/20 rounded-xl text-xs text-ink leading-relaxed space-y-2">
            <h4 className="font-bold text-accent flex items-center gap-1.5 text-xs uppercase tracking-wider">
              Termo de Consentimento Biométrico (LGPD)
            </h4>
            <p>
              A sua empresa configurou o registro de ponto com validação biométrica de imagem para garantir a autenticidade e segurança jurídica da jornada de trabalho.
            </p>
            <p>
              Sua imagem será capturada unicamente para verificação de presença no momento do registro e processada com criptografia conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary" size="sm" onClick={handleGiveLgpdConsent}>
              Concordar e Continuar
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 font-sans text-ink">
          <canvas ref={canvasRef} className="hidden" />
          <canvas ref={sampleCanvasRef} width={MOTION_SAMPLE_WIDTH} height={MOTION_SAMPLE_HEIGHT} className="hidden" />

          {cameraError ? (
            <div className="p-4 bg-crit-soft border border-crit/20 rounded-xl text-crit text-xs w-full text-center">
              {cameraError}
            </div>
          ) : capturedPhoto ? (
            <div className="relative w-full max-w-sm rounded-xl overflow-hidden border-2 border-ok shadow-sm">
              <img src={capturedPhoto} alt="Foto Capturada" className="w-full h-64 object-cover" />
              <div className="absolute bottom-2 left-2 right-2 bg-nav-bg/90 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-ok" />
                Foto Capturada com Sucesso
              </div>
            </div>
          ) : (
            <div className="relative w-full max-w-sm rounded-xl overflow-hidden bg-nav-bg border border-nav-line h-64 flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              {/* Moldura Guia de Rosto */}
              <div className="absolute inset-0 border-2 border-dashed border-accent/60 rounded-full m-8 pointer-events-none flex items-center justify-center">
                {!livenessPassed && (
                  <span className="bg-nav-bg/80 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full animate-pulse text-center">
                    Centralize o rosto e pisque ou incline levemente a cabeça...
                  </span>
                )}
              </div>

              {livenessPassed && (
                <div className="absolute top-3 left-3 bg-ok text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  Movimento Detectado
                </div>
              )}
            </div>
          )}

          {/* Botões de Ação */}
          <div className="flex items-center justify-between w-full pt-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancelar
            </Button>

            {capturedPhoto ? (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleRetake}>
                  Refazer Foto
                </Button>
                <Button variant="success" size="sm" onClick={handleConfirm}>
                  Confirmar e Gravar
                </Button>
              </div>
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={!isCameraActive || !livenessPassed}
                onClick={takeSnapshot}
              >
                Capturar Foto
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};
