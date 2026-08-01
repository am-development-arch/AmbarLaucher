import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Play, Square, Loader2, MoreVertical, Copy, Trash2, Edit2, Download, Settings2 } from 'lucide-react';
import { InstanceSummary, DownloadProgressEvent } from '../../types';
import logoImg from '../../assets/logo.png';
import { iconClass, iconProps } from '../../lib/icons';
import { hoverScale } from '../../lib/motion';

interface InstanceCardProps {
  instance: InstanceSummary;
  isSelected: boolean;
  onSelect: () => void;
  onPlay: () => void;
  onStop: () => void;
  onRename: () => void;
  onSettings: () => void;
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
  onSettings,
  onDuplicate,
  onDelete,
  isGameRunning,
  isLaunching,
  isDownloading,
  activeDownload,
}) => {
  const { t } = useTranslation();
  const [showMenu, setShowMenu] = React.useState(false);

  const formatTimePlayed = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = (seconds / 3600).toFixed(1);
    return `${hours}h`;
  };

  const formatDate = (isoStr: string | null) => {
    if (!isoStr) return t('instances.never');
    try {
      const date = new Date(isoStr);
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return t('instances.never');
    }
  };

  const formatBytes = (bytes: number): string => {
    if (!bytes || bytes <= 0) return '0 MB';
    const mb = bytes / (1024 * 1024);
    if (mb < 1) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${mb.toFixed(1)} MB`;
  };

  const isCurrentCardDownloading =
    isDownloading &&
    activeDownload &&
    (activeDownload.version_id === instance.version || activeDownload.version_id === instance.name);

  const isCurrentCardLaunching = isLaunching;

  return (
    <motion.div
      variants={hoverScale}
      initial="rest"
      whileHover="hover"
      whileTap="tap"
      onClick={onSelect}
      className={`relative p-5 rounded-2xl bg-surface-elevated border transition-all duration-base ease-smooth cursor-pointer select-none group shadow-card ${
        isSelected
          ? 'border-primary ring-2 ring-primary/20 shadow-glow'
          : 'border-border-subtle hover:border-primary/40'
      }`}
    >
      <div className="absolute top-4 right-4 z-10">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowMenu(!showMenu);
          }}
          className="p-1.5 rounded-lg text-content-muted hover:bg-surface-hover hover:text-content-primary transition-colors duration-fast"
        >
          <MoreVertical {...iconProps('sm')} className={iconClass('sm')} />
        </button>

        {showMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 mt-1 w-40 bg-surface-overlay border border-border-default rounded-xl shadow-elevated py-1 z-20"
          >
            <button
              onClick={() => {
                setShowMenu(false);
                onRename();
              }}
              className="w-full px-3 py-2 text-xs font-medium text-left hover:bg-surface-hover flex items-center gap-2 text-content-primary transition-colors duration-fast"
            >
              <Edit2 {...iconProps('xs')} className={`${iconClass('xs')} text-primary`} />
              <span>{t('common.rename')}</span>
            </button>
            <button
              onClick={() => {
                setShowMenu(false);
                onSettings();
              }}
              className="w-full px-3 py-2 text-xs font-medium text-left hover:bg-surface-hover flex items-center gap-2 text-content-primary transition-colors duration-fast"
            >
              <Settings2 {...iconProps('xs')} className={`${iconClass('xs')} text-content-muted`} />
              <span>{t('sidebar.settings')}</span>
            </button>
            <button
              onClick={() => {
                setShowMenu(false);
                onDuplicate();
              }}
              className="w-full px-3 py-2 text-xs font-medium text-left hover:bg-surface-hover flex items-center gap-2 text-content-primary transition-colors duration-fast"
            >
              <Copy {...iconProps('xs')} className={`${iconClass('xs')} text-content-secondary`} />
              <span>{t('common.duplicate')}</span>
            </button>
            <button
              onClick={() => {
                setShowMenu(false);
                onDelete();
              }}
              className="w-full px-3 py-2 text-xs font-medium text-left hover:bg-game-danger/10 text-game-danger flex items-center gap-2 transition-colors duration-fast"
            >
              <Trash2 {...iconProps('xs')} className={iconClass('xs')} />
              <span>{t('common.delete')}</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3.5 mb-4">
        <div className="w-12 h-12 rounded-xl bg-surface-muted border border-border-default p-2 flex items-center justify-center shrink-0">
          <img src={logoImg} alt="Minecraft" className="w-full h-full object-contain" />
        </div>
        <div className="overflow-hidden pr-6">
          <h3 className="font-bold text-base tracking-tight text-content-primary truncate group-hover:text-primary transition-colors duration-fast">
            {instance.name}
          </h3>
          <span className="badge-version mt-1">
            {instance.version}
            {instance.mod_loader ? ` · ${instance.mod_loader.toUpperCase()}` : ''}
          </span>
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-content-muted mb-5">
        <div className="flex items-center justify-between">
          <span>{t('instances.time_played')}</span>
          <span className="font-bold text-content-primary font-mono">
            {formatTimePlayed(instance.total_time_played_seconds)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>{t('instances.last_played')}</span>
          <span className="font-bold text-content-primary font-mono">{formatDate(instance.last_played)}</span>
        </div>
      </div>

      {isCurrentCardDownloading ? (
        <div className="p-3 bg-primary-subtle border border-primary/30 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-primary">
            <div className="flex items-center gap-1.5 truncate pr-2">
              <Download {...iconProps('xs')} className={`${iconClass('xs')} animate-bounce shrink-0`} />
              <span className="truncate uppercase tracking-wide">{t('common.downloading')}</span>
            </div>
            <span className="font-mono shrink-0">{activeDownload.percentage.toFixed(0)}%</span>
          </div>
          <div className="progress-track h-2">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, activeDownload.percentage))}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-content-muted truncate pt-0.5">
            <span className="truncate pr-2">{activeDownload.file_name}</span>
            <span className="shrink-0 font-bold text-primary">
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
          className="w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 bg-game-danger hover:bg-game-danger/90 text-white shadow-card transition-colors duration-fast"
        >
          <Square {...iconProps('sm')} className={`${iconClass('sm')} fill-current animate-pulse`} />
          <span>{t('common.stop')}</span>
        </button>
      ) : isCurrentCardLaunching ? (
        <button
          disabled
          className="w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 bg-primary-muted text-primary border border-primary/40 cursor-wait"
        >
          <Loader2 {...iconProps('sm')} className={`${iconClass('sm')} animate-spin`} />
          <span>{t('common.launching')}</span>
        </button>
      ) : (
        <button
          disabled={isGameRunning}
          onClick={(e) => {
            e.stopPropagation();
            onPlay();
          }}
          className={`w-full py-3.5 rounded-xl font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-fast ${
            isGameRunning
              ? 'bg-surface-muted text-content-disabled cursor-not-allowed border border-border-subtle'
              : 'btn-primary shadow-glow py-3.5'
          }`}
        >
          <Play {...iconProps('sm')} className={`${iconClass('sm')} fill-current`} />
          <span>{t('common.play')}</span>
        </button>
      )}
    </motion.div>
  );
};
