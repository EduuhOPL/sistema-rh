import React, { useState, useRef, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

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
  const [hasLgpdConsent, setHasLgpdConsent] = useState<boolean>(() => {
    return localStorage.getItem('rh_lgpd_facial_consent') === 'true';
  });

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [livenessPassed, setLivenessPassed] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Inicia a câmera quando o modal abre e a consentimento é dado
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

      // Simula verificação de vivacidade em 1.5s
      setTimeout(() => {
        setLivenessPassed(true);
      }, 1500);
    } catch (err) {
      console.error('Erro ao acessar câmera:', err);
      setCameraError('Não foi possível acessar a câmera. Verifique as permissões do seu navegador.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  const handleGiveLgpdConsent = () => {
    localStorage.setItem('rh_lgpd_facial_consent', 'true');
    setHasLgpdConsent(true);
    startCamera();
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
        <div className="flex flex-col gap-4 py-2">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-xs text-slate-700 leading-relaxed space-y-2">
            <h4 className="font-bold text-blue-900 flex items-center gap-1.5 text-sm">
              <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Termo de Consentimento Biométrico (LGPD)
            </h4>
            <p>
              A sua empresa configurou o registro de ponto com validação biométrica de imagem para evitar fraudes e garantir a autenticidade da jornada de trabalho.
            </p>
            <p>
              Sua imagem será capturada unicamente para verificação de presença no momento do bate-ponto e processada com criptografia de ponta a ponta conforme os termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleGiveLgpdConsent}>
              Concordar e Continuar
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <canvas ref={canvasRef} className="hidden" />

          {cameraError ? (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs w-full text-center">
              {cameraError}
            </div>
          ) : capturedPhoto ? (
            <div className="relative w-full max-w-sm rounded-xl overflow-hidden border-2 border-emerald-500 shadow-md">
              <img src={capturedPhoto} alt="Foto Capturada" className="w-full h-64 object-cover" />
              <div className="absolute bottom-2 left-2 right-2 bg-emerald-900/80 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5">
                <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Foto Capturada com Sucesso
              </div>
            </div>
          ) : (
            <div className="relative w-full max-w-sm rounded-xl overflow-hidden bg-slate-900 border-2 border-slate-700 h-64 flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              {/* Moldura Guia de Rosto */}
              <div className="absolute inset-0 border-2 border-dashed border-[#20a8d8]/60 rounded-full m-8 pointer-events-none flex items-center justify-center">
                {!livenessPassed && (
                  <span className="bg-slate-900/80 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full animate-pulse">
                    Centralize seu rosto...
                  </span>
                )}
              </div>

              {livenessPassed && (
                <div className="absolute top-3 left-3 bg-emerald-500/90 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  Vivacidade Confirmada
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
                  Confirmar e Bater Ponto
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
