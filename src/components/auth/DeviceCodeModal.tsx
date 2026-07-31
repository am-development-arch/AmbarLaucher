import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, ExternalLink, Copy, Check, Loader2, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { openUrl } from '@tauri-apps/plugin-opener';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-3xl p-6 shadow-2xl relative">
        <button
          onClick={() => {
            resetAuthError();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">Iniciar sesión con Microsoft</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Escanea el código QR o visita la URL e ingresa el código en pantalla
          </p>
        </div>

        {error ? (
          <div className="p-4 mb-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-start gap-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Error de Autenticación</p>
              <p className="text-xs mt-1 opacity-90">{error}</p>
            </div>
          </div>
        ) : null}

        {deviceCode ? (
          <div className="space-y-6">
            {/* QR Code Container */}
            <div className="flex justify-center p-4 bg-white rounded-2xl border border-[var(--border-color)] shadow-inner w-48 h-48 mx-auto">
              <QRCodeSVG
                value={deviceCode.verification_uri}
                size={160}
                bgColor="#FFFFFF"
                fgColor="#0F0F0F"
                level="M"
              />
            </div>

            {/* Code Box */}
            <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider block">
                  Código de vinculación
                </span>
                <span className="text-2xl font-mono font-extrabold text-ambar-500 tracking-widest">
                  {deviceCode.user_code}
                </span>
              </div>
              <button
                onClick={handleCopyCode}
                className="px-3 py-2 rounded-xl bg-ambar-500 text-black font-semibold text-xs flex items-center gap-1.5 hover:bg-amber-400 transition"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>

            {/* Direct URL Button */}
            <button
              onClick={handleCopyAndOpenBrowser}
              className="w-full py-3 bg-ambar-500 hover:bg-amber-400 text-black font-extrabold rounded-xl text-sm flex items-center justify-center gap-2 transition shadow-md"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Abrir Navegador para Iniciar Sesión</span>
            </button>

            {/* Use different account */}
            <button
              onClick={async () => {
                if (deviceCode) {
                  await navigator.clipboard.writeText(deviceCode.user_code);
                  setCopied(true);
                  await openUrl('https://login.live.com/logout.srf?ru=' + encodeURIComponent(deviceCode.verification_uri));
                  setTimeout(() => setCopied(false), 3000);
                }
              }}
              className="w-full py-2.5 bg-[var(--bg-muted)] hover:bg-[var(--border-color)] text-[var(--text-primary)] font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition"
            >
              <span>Usar otra cuenta de Microsoft</span>
            </button>

            {/* Status and Countdown */}
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-color)]">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-ambar-500" />
                <span>Esperando aprobación...</span>
              </div>
              <span className="font-mono">
                {minutes}:{seconds < 10 ? `0${seconds}` : seconds}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-10 h-10 animate-spin text-ambar-500 mb-4" />
            <p className="text-sm text-[var(--text-secondary)]">Generando código de autenticación...</p>
          </div>
        )}
      </div>
    </div>
  );
};
