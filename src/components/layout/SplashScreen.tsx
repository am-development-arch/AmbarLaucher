import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import logoImg from '../../assets/logo.png';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useInstanceStore } from '../../stores/useInstanceStore';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Initializing Ámbar Launcher...');
  const [isDone, setIsDone] = useState(false);

  const { fetchSettings } = useSettingsStore();
  const { fetchAccounts } = useAuthStore();
  const { fetchInstances } = useInstanceStore();

  useEffect(() => {
    // Fire backend calls in background (fire-and-forget, don't block splash)
    fetchSettings().catch(() => {});
    fetchAccounts().catch(() => {});
    fetchInstances().catch(() => {});

    // Pure visual animation — always completes in ~1.2s regardless of backend
    let frame: number;
    const start = performance.now();
    const totalMs = 1200;

    const tick = () => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      setProgress(pct);

      if (elapsed < totalMs * 0.3) setStatusMessage('Initializing core...');
      else if (elapsed < totalMs * 0.6) setStatusMessage('Loading accounts...');
      else if (elapsed < totalMs * 0.85) setStatusMessage('Syncing instances...');
      else setStatusMessage('Ready!');

      if (pct < 100) {
        frame = requestAnimationFrame(tick);
      } else {
        setIsDone(true);
        setTimeout(onFinish, 80);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {!isDone && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5, ease: 'easeInOut' } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface-base select-none px-6"
        >
          {/* Subtle Ambient Glow Background */}
          <div className="absolute w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse pointer-events-none" />

          {/* Centered Logo Card with Glow */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, type: 'spring', stiffness: 200 }}
            className="relative flex flex-col items-center mb-8"
          >
            <div className="relative mb-4">
              <div className="absolute inset-0 bg-primary/30 rounded-3xl blur-xl animate-pulse" />
              <img
                src={logoImg}
                alt="Ámbar Launcher"
                className="w-24 h-24 object-contain relative z-10 drop-shadow-glow"
              />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-content-primary flex items-center gap-2">
              <span>Ámbar Launcher</span>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-primary-subtle text-primary border border-primary-muted uppercase tracking-wider">
                v3.0
              </span>
            </h1>
            <p className="text-xs text-content-muted mt-1 font-medium">
              Minecraft Vanilla & Modded Launcher
            </p>
          </motion.div>

          {/* Progress Bar & Status Text */}
          <div className="w-full max-w-xs space-y-3">
            <div className="progress-track h-2.5 rounded-full overflow-hidden bg-surface-elevated border border-border-subtle p-0.5">
              <motion.div
                className="progress-fill h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 shadow-glow"
                style={{ width: `${progress}%` }}
                transition={{ ease: 'easeOut' }}
              />
            </div>

            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-content-muted truncate pr-2 text-[11px]">
                {statusMessage}
              </span>
              <span className="font-bold text-primary shrink-0">
                {progress}%
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
