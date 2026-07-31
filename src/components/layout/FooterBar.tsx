import React from 'react';
import { ShieldCheck, Terminal } from 'lucide-react';

interface FooterBarProps {
  onOpenConsole?: () => void;
}

export const FooterBar: React.FC<FooterBarProps> = ({ onOpenConsole }) => {
  return (
    <footer className="h-10 bg-[var(--bg-surface)] border-t border-[var(--border-color)] px-4 flex items-center justify-between text-xs text-[var(--text-secondary)] select-none">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-ambar-500" />
        <span>Ambar Engine v1.0 • Minecraft Vanilla</span>
      </div>

      <div className="flex items-center gap-3">
        {onOpenConsole && (
          <button
            onClick={onOpenConsole}
            className="px-2.5 py-1 rounded-lg bg-[var(--bg-muted)] hover:bg-ambar-500/10 text-[var(--text-secondary)] hover:text-ambar-500 text-[11px] font-medium flex items-center gap-1.5 border border-[var(--border-color)] hover:border-ambar-500/30 transition"
            title="Abrir la consola de logs en vivo"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Consola en Vivo</span>
          </button>
        )}
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
          <span>Sistema Listo</span>
        </div>
      </div>
    </footer>
  );
};
