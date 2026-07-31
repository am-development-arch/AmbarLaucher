import React from 'react';
import { motion } from 'framer-motion';
import { Play, Square, Loader2, MoreVertical, Copy, Trash2, Edit2, Download } from 'lucide-react';
import { InstanceSummary, DownloadProgressEvent } from '../../types';
import logoImg from '../../assets/logo.png';

interface InstanceCardProps {
  instance: InstanceSummary;
  isSelected: boolean;
  onSelect: () => void;
  onPlay: () => void;
  onStop: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  isGameRunning: boolean;
  isLaunching: boolean;
  isDownloading: boolean;
  activeDownload: DownloadProgressEvent | null;
}

export const InstanceCard: React.FC<InstanceCardProps> = ({
  instance,
  isSelected,
  onSelect,
  onPlay,
  onStop,
  onRename,
  onDuplicate,
  onDelete,
  isGameRunning,
  isLaunching,
  isDownloading,
  activeDownload,
}) => {
  const [showMenu, setShowMenu] = React.useState(false);

  const formatTimePlayed = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = (seconds / 3600).toFixed(1);
    return `${hours}h`;
  };

  const formatDate = (isoStr: string | null) => {
    if (!isoStr) return 'Nunca';
    try {
      const date = new Date(isoStr);
      return date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Fecha desconocida';
    }
  };

  const formatBytes = (bytes: number): string => {
    if (!bytes || bytes <= 0) return '0 MB';
    const mb = bytes / (1024 * 1024);
    if (mb < 1) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${mb.toFixed(1)} MB`;
  };

  const isCurrentCardDownloading =
    isDownloading &&
    activeDownload &&
    (activeDownload.version_id === instance.version || activeDownload.version_id === instance.name);

  const isCurrentCardLaunching = isLaunching;

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      onClick={onSelect}
      className={`relative p-5 rounded-2xl bg-[#1c1a17] border transition-all cursor-pointer select-none group shadow-lg ${
        isSelected
          ? 'border-amber-400 ring-2 ring-amber-400/20'
          : 'border-[#2e2a24] hover:border-amber-400/50'
      }`}
    >
      {/* Menu Options Button */}
      <div className="absolute top-4 right-4 z-10">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowMenu(!showMenu);
          }}
          className="p-1.5 rounded-lg text-[#8c8375] hover:bg-[#28231c] hover:text-white transition"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {showMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 mt-1 w-40 bg-[#221e1a] border border-[#383128] rounded-xl shadow-2xl py-1 z-20"
          >
            <button
              onClick={() => {
                setShowMenu(false);
                onRename();
              }}
              className="w-full px-3 py-2 text-xs font-medium text-left hover:bg-[#2b251e] flex items-center gap-2 text-white transition"
            >
              <Edit2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Renombrar</span>
            </button>
            <button
              onClick={() => {
                setShowMenu(false);
                onDuplicate();
              }}
              className="w-full px-3 py-2 text-xs font-medium text-left hover:bg-[#2b251e] flex items-center gap-2 text-white transition"
            >
              <Copy className="w-3.5 h-3.5 text-blue-400" />
              <span>Duplicar</span>
            </button>
            <button
              onClick={() => {
                setShowMenu(false);
                onDelete();
              }}
              className="w-full px-3 py-2 text-xs font-medium text-left hover:bg-red-500/10 text-red-400 flex items-center gap-2 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar</span>
            </button>
          </div>
        )}
      </div>

      {/* Instance Header */}
      <div className="flex items-center gap-3.5 mb-4">
        <div className="w-12 h-12 rounded-xl bg-[#28231c] border border-[#3b342a] p-2 flex items-center justify-center shrink-0 shadow-inner">
          <img src={logoImg} alt="Minecraft Icon" className="w-full h-full object-contain" />
        </div>
        <div className="overflow-hidden pr-6">
          <h3 className="font-extrabold text-base tracking-tight text-white truncate group-hover:text-amber-400 transition">
            {instance.name}
          </h3>
          <span className="inline-block px-2.5 py-0.5 text-[11px] font-mono font-extrabold rounded-md bg-[#292318] text-amber-400 border border-[#453a26] mt-1">
            {instance.version}
          </span>
        </div>
      </div>

      {/* Meta Stats Layout */}
      <div className="space-y-1.5 text-xs text-[#8c8375] mb-5 pt-1">
        <div className="flex items-center justify-between">
          <span>Tiempo jugado</span>
          <span className="font-bold text-white font-mono">{formatTimePlayed(instance.total_time_played_seconds)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Última vez</span>
          <span className="font-bold text-white font-mono">{formatDate(instance.last_played)}</span>
        </div>
      </div>

      {/* Action Button Section */}
      {isCurrentCardDownloading ? (
        <div className="p-3 bg-[#262017] border border-amber-400/40 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold text-amber-400">
            <div className="flex items-center gap-1.5 truncate pr-2">
              <Download className="w-3.5 h-3.5 animate-bounce shrink-0 text-amber-400" />
              <span className="truncate">DESCARGANDO</span>
            </div>
            <span className="font-mono text-xs font-extrabold shrink-0">
              {activeDownload.percentage.toFixed(0)}%
            </span>
          </div>

          <div className="w-full bg-[#171411] h-2 rounded-full overflow-hidden">
            <div
              className="bg-amber-400 h-full rounded-full transition-all duration-200"
              style={{ width: `${Math.min(100, Math.max(0, activeDownload.percentage))}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-[#8c8375] truncate pt-0.5">
            <span className="truncate pr-2">{activeDownload.file_name}</span>
            <span className="shrink-0 font-bold text-amber-400">
              {activeDownload.total > 0
                ? `${formatBytes(activeDownload.current)} / ${formatBytes(activeDownload.total)}`
                : formatBytes(activeDownload.current)}
            </span>
          </div>
        </div>
      ) : instance.is_running ? (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onStop();
          }}
          className="w-full py-3 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-white shadow-lg transition active:scale-[0.98]"
        >
          <Square className="w-4 h-4 fill-current animate-pulse" />
          <span>DETENER JUEGO</span>
        </button>
      ) : isCurrentCardLaunching ? (
        <button
          disabled
          className="w-full py-3 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 bg-amber-500/20 text-amber-400 border border-amber-400/40 cursor-wait"
        >
          <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
          <span>INICIALIZANDO...</span>
        </button>
      ) : (
        <button
          disabled={isGameRunning}
          onClick={(e) => {
            e.stopPropagation();
            onPlay();
          }}
          className={`w-full py-3 rounded-xl font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-md ${
            isGameRunning
              ? 'bg-[#292520] text-[#6b6255] cursor-not-allowed border border-[#38322a]'
              : 'bg-amber-400 hover:bg-amber-300 text-black shadow-amber-400/10 active:scale-[0.98]'
          }`}
        >
          <Play className="w-4 h-4 fill-current" />
          <span>JUGAR</span>
        </button>
      )}
    </motion.div>
  );
};
