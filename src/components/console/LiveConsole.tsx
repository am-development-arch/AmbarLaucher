import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Trash2, Copy, Search, Check, Bell, HelpCircle } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { iconClass, iconProps } from '../../lib/icons';
import { fadeIn } from '../../lib/motion';

export const LiveConsole: React.FC = () => {
  const { t } = useTranslation();
  const { logs, clearLogs } = useGameStore();
  const [filterText, setFilterText] = useState('');
  const [filterLevel, setFilterLevel] = useState<'ALL' | 'INFO' | 'WARN' | 'ERROR'>('ALL');
  const [autoScroll] = useState(true);
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const filteredLogs = logs.filter((log) => {
    const matchesText = log.message.toLowerCase().includes(filterText.toLowerCase());
    const matchesLevel = filterLevel === 'ALL' || log.level === filterLevel;
    return matchesText && matchesLevel;
  });

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [filteredLogs, autoScroll]);

  const handleCopyLogs = () => {
    const text = filteredLogs.map((l) => `[${l.timestamp}] [${l.level}] ${l.message}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      className="h-full flex flex-col max-w-6xl mx-auto space-y-5"
      variants={fadeIn}
      initial="hidden"
      animate="visible"
    >
      <div className="page-header">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-content-primary">{t('console.title')}</h2>
          <p className="text-xs text-content-muted mt-0.5 font-medium">
            {t('console.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-1 text-content-muted">
          <button className="btn-ghost p-2">
            <Bell {...iconProps('sm')} className={iconClass('sm')} />
          </button>
          <button className="btn-ghost p-2">
            <HelpCircle {...iconProps('sm')} className={iconClass('sm')} />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-border-subtle p-3 rounded-2xl">
        <div className="pill-toggle">
          {(['ALL', 'INFO', 'WARN', 'ERROR'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setFilterLevel(lvl)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors duration-fast ${
                filterLevel === lvl ? 'pill-toggle-active shadow-card' : 'pill-toggle-inactive'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search
              {...iconProps('xs')}
              className={`${iconClass('xs')} absolute left-3 top-2.5 text-content-muted pointer-events-none`}
            />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={t('common.search')}
              className="input-base pl-8 py-1.5 text-xs w-48"
            />
          </div>

          <button onClick={handleCopyLogs} className="btn-ghost text-xs border border-border-subtle px-3.5 py-1.5">
            {copied ? (
              <Check {...iconProps('xs')} className={`${iconClass('xs')} text-game-success`} />
            ) : (
              <Copy {...iconProps('xs')} className={iconClass('xs')} />
            )}
            <span>{copied ? 'Copied' : t('console.copy')}</span>
          </button>

          <button
            onClick={clearLogs}
            className="btn-ghost text-xs border border-border-subtle px-3.5 py-1.5 text-game-danger hover:bg-game-danger/10 hover:border-game-danger/30"
          >
            <Trash2 {...iconProps('xs')} className={iconClass('xs')} />
            <span>{t('console.clear')}</span>
          </button>
        </div>
      </div>

      <div className="flex-1 bg-surface-base border border-border-subtle rounded-2xl overflow-hidden flex flex-col shadow-elevated min-h-[400px]">
        <div className="bg-surface-elevated border-b border-border-subtle px-4 py-2.5 flex items-center justify-between select-none">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-game-danger/80 inline-block" />
            <span className="w-3 h-3 rounded-full bg-primary/80 inline-block" />
            <span className="w-3 h-3 rounded-full bg-game-success/80 inline-block" />
            <span className="text-xs font-mono text-content-muted ml-3">server-instance-main.log</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono text-primary">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span>Live</span>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 p-4 font-mono text-xs overflow-y-auto leading-relaxed select-text space-y-0.5 bg-surface-base"
        >
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log, index) => {
              const isError = log.level === 'ERROR';
              const isWarn = log.level === 'WARN';
              return (
                <div
                  key={index}
                  className={`flex items-start gap-2.5 px-2 py-1 rounded transition-colors duration-fast ${
                    isError
                      ? 'bg-game-danger/10 text-game-danger border-l-2 border-game-danger font-semibold'
                      : isWarn
                        ? 'text-primary'
                        : 'text-game-success hover:bg-surface-hover'
                  }`}
                >
                  <span className="text-content-muted shrink-0">[{log.timestamp}]</span>
                  <span
                    className={`shrink-0 uppercase font-bold text-[11px] ${
                      isError ? 'text-game-danger' : isWarn ? 'text-primary' : 'text-game-success'
                    }`}
                  >
                    [{log.level}]
                  </span>
                  <span className="break-all text-content-secondary">{log.message}</span>
                </div>
              );
            })
          ) : (
            <div className="py-24 text-center text-content-muted font-mono text-xs">
              [SYSTEM] No logs captured yet. Launch a Minecraft instance to view output in real time.
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
