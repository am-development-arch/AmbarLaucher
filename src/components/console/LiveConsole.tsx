import React, { useState, useRef, useEffect } from 'react';
import { Trash2, Copy, Search, Check, Bell, HelpCircle } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';

export const LiveConsole: React.FC = () => {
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
    <div className="h-full flex flex-col max-w-6xl mx-auto space-y-5">
      {/* Top Bar Header matching Stitch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#26211c] pb-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            Consola en vivo
          </h2>
          <p className="text-xs text-[#8c8375] mt-0.5 font-medium">
            Monitoring active server instance
          </p>
        </div>

        <div className="flex items-center gap-2 text-[#8c8375]">
          <button className="p-2 rounded-xl hover:bg-[#1f1c18] hover:text-white transition">
            <Bell className="w-4 h-4" />
          </button>
          <button className="p-2 rounded-xl hover:bg-[#1f1c18] hover:text-white transition">
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Toolbar Filters matching Stitch */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#181614] border border-[#26211c] p-3 rounded-2xl">
        {/* Level Filters */}
        <div className="flex items-center gap-1.5 bg-[#12100e] border border-[#26211c] p-1 rounded-xl">
          {(['ALL', 'INFO', 'WARN', 'ERROR'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setFilterLevel(lvl)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                filterLevel === lvl
                  ? 'bg-amber-400 text-black shadow'
                  : 'text-[#8c8375] hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        {/* Right Tools: Search + Copy + Clear */}
        <div className="flex items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#8c8375]" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Search logs..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[#12100e] border border-[#26211c] text-xs text-white placeholder-[#8c8375] w-48 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {/* Copy Button */}
          <button
            onClick={handleCopyLogs}
            className="px-3.5 py-1.5 bg-[#1f1c19] border border-[#2e2a24] hover:border-amber-400 text-xs font-semibold rounded-xl flex items-center gap-1.5 text-white transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {/* Clear Button */}
          <button
            onClick={clearLogs}
            className="px-3.5 py-1.5 bg-[#1f1c19] border border-[#2e2a24] hover:border-red-500 hover:text-red-400 text-xs font-semibold rounded-xl flex items-center gap-1.5 text-red-400 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Mac-Style Code Terminal Display Area */}
      <div className="flex-1 bg-[#0a0a09] border border-[#26211c] rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Terminal Window Top Bar */}
        <div className="bg-[#141210] border-b border-[#231f1a] px-4 py-2.5 flex items-center justify-between select-none">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block" />
            <span className="w-3 h-3 rounded-full bg-yellow-500/80 inline-block" />
            <span className="w-3 h-3 rounded-full bg-green-500/80 inline-block" />
            <span className="text-xs font-mono text-[#8c8375] ml-3">server-instance-main.log</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Live</span>
          </div>
        </div>

        {/* Console Content Window */}
        <div
          ref={scrollRef}
          className="flex-1 p-4 font-mono text-xs overflow-y-auto leading-relaxed select-text space-y-1"
        >
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log, index) => {
              const isError = log.level === 'ERROR';
              const isWarn = log.level === 'WARN';
              return (
                <div
                  key={index}
                  className={`flex items-start gap-2.5 px-2 py-1 rounded transition ${
                    isError
                      ? 'bg-red-950/40 text-red-400 border-l-2 border-red-500 font-semibold'
                      : isWarn
                      ? 'text-amber-400'
                      : 'text-emerald-400 hover:bg-[#161412]'
                  }`}
                >
                  <span className="text-[#8c8375] shrink-0">[{log.timestamp}]</span>
                  <span
                    className={`shrink-0 uppercase font-bold text-[11px] ${
                      isError ? 'text-red-400' : isWarn ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    [{log.level}]
                  </span>
                  <span className="break-all">{log.message}</span>
                </div>
              );
            })
          ) : (
            <div className="py-24 text-center text-[#8c8375] font-mono text-xs">
              [SYSTEM] No hay logs capturados. Inicia una instancia de Minecraft para ver la salida en tiempo real.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
