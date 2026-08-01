import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { X, ExternalLink, Copy, Check, Loader2, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { openUrl } from '@tauri-apps/plugin-opener';
import { iconClass, iconProps } from '../../lib/icons';
import { fadeIn, fadeInUp } from '../../lib/motion';

interface DeviceCodeModalProps {
  onClose: () => void;
}

export const DeviceCodeModal: React.FC<DeviceCodeModalProps> = ({ onClose }) => {
  const { deviceCode, error, startDeviceCodeFlow, pollDeviceCodeFlow, resetAuthError } = useAuthStore();
  const [copied, setCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(900);

  useEffect(() => {
    startDeviceCodeFlow();
  }, [startDeviceCodeFlow]);

  useEffect(() => {
    if (deviceCode) {
      setTimeLeft(deviceCode.expires_in || 900);
      navigator.clipboard.writeText(deviceCode.user_code);
      pollDeviceCodeFlow(deviceCode.device_code, deviceCode.interval);
    }
  }, [deviceCode, pollDeviceCodeFlow]);

  const handleCopyAndOpenBrowser = async () => {
    if (deviceCode) {
      await navigator.clipboard.writeText(deviceCode.user_code);
      setCopied(true);
      await openUrl(deviceCode.verification_uri);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  useEffect(() => {
    if (!deviceCode) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [deviceCode]);

  const handleCopyCode = () => {
    if (deviceCode?.user_code) {
      navigator.clipboard.writeText(deviceCode.user_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <AnimatePresence>
      <motion.div
        className="overlay-backdrop"
        variants={fadeIn}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <motion.div
          className="modal-panel w-full max-w-md rounded-3xl p-6"
          variants={fadeInUp}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          <button
            onClick={() => {
              resetAuthError();
              onClose();
            }}
            className="absolute top-4 right-4 p-2 rounded-xl text-content-muted hover:bg-surface-hover hover:text-content-primary transition-colors duration-fast"
          >
            <X {...iconProps('md')} className={iconClass('md')} />
          </button>

          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-content-primary">Iniciar sesión con Microsoft</h2>
            <p className="text-xs text-content-secondary mt-1">
              Escanea el código QR o visita la URL e ingresa el código en pantalla
            </p>
          </div>

          {error ? (
            <div className="p-4 mb-4 rounded-2xl bg-game-danger/10 border border-game-danger/20 text-game-danger flex items-start gap-3 text-sm">
              <AlertCircle {...iconProps('md')} className={`${iconClass('md')} shrink-0 mt-0.5`} />
              <div>
                <p className="font-semibold">Error de autenticación</p>
                <p className="text-xs mt-1 opacity-90">{error}</p>
              </div>
            </div>
          ) : null}

          {deviceCode ? (
            <div className="space-y-5">
              <div className="flex justify-center p-4 bg-white rounded-2xl border border-border-subtle shadow-inner w-48 h-48 mx-auto">
                <QRCodeSVG
                  value={deviceCode.verification_uri}
                  size={160}
                  bgColor="#FFFFFF"
                  fgColor="#0F0F0F"
                  level="M"
                />
              </div>

              <div className="p-4 rounded-2xl bg-surface-elevated border border-border-subtle flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] text-content-muted uppercase tracking-wider block">
                    Código de vinculación
                  </span>
                  <span className="text-2xl font-mono font-extrabold text-primary tracking-widest">
                    {deviceCode.user_code}
                  </span>
                </div>
                <button onClick={handleCopyCode} className="btn-primary text-xs px-3 py-2 shrink-0">
                  {copied ? (
                    <Check {...iconProps('sm')} className={iconClass('sm')} />
                  ) : (
                    <Copy {...iconProps('sm')} className={iconClass('sm')} />
                  )}
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>

              <button onClick={handleCopyAndOpenBrowser} className="btn-primary w-full py-3 shadow-glow">
                <ExternalLink {...iconProps('sm')} className={iconClass('sm')} />
                <span>Abrir navegador para iniciar sesión</span>
              </button>

              <button
                onClick={async () => {
                  if (deviceCode) {
                    await navigator.clipboard.writeText(deviceCode.user_code);
                    setCopied(true);
                    await openUrl(
                      'https://login.live.com/logout.srf?ru=' +
                        encodeURIComponent(deviceCode.verification_uri)
                    );
                    setTimeout(() => setCopied(false), 3000);
                  }
                }}
                className="btn-ghost w-full py-2.5 text-xs border border-border-subtle"
              >
                Usar otra cuenta de Microsoft
              </button>

              <div className="flex items-center justify-between text-xs text-content-secondary pt-2 border-t border-border-subtle">
                <div className="flex items-center gap-2">
                  <Loader2 {...iconProps('sm')} className={`${iconClass('sm')} animate-spin text-primary`} />
                  <span>Esperando aprobación...</span>
                </div>
                <span className="font-mono text-primary">
                  {minutes}:{seconds < 10 ? `0${seconds}` : seconds}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 {...iconProps('lg')} className={`${iconClass('lg')} animate-spin text-primary mb-4`} />
              <p className="text-sm text-content-secondary">Generando código de autenticación...</p>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
