import React from 'react';
import { Layers, Terminal, Settings as SettingsIcon, User } from 'lucide-react';
import logoImg from '../../assets/logo.png';

interface SidebarProps {
  activeTab: 'instances' | 'console' | 'settings';
  setActiveTab: (tab: 'instances' | 'console' | 'settings') => void;
  activeAccountName?: string;
  onOpenAuth: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  activeAccountName,
  onOpenAuth,
}) => {
  return (
    <aside className="w-64 h-full bg-[#161412] border-r border-[#26211c] flex flex-col justify-between p-4 select-none">
      <div>
        {/* Brand Header with Logo */}
        <div className="flex items-center gap-3 px-2 py-4 mb-6 border-b border-[#26211c]">
          <img src={logoImg} alt="Ámbar Logo" className="w-10 h-10 object-contain drop-shadow-md" />
          <div>
            <h1 className="font-extrabold text-xl tracking-tight text-amber-400 leading-none">
              Ámbar
            </h1>
            <p className="text-[11px] text-[#8c8375] font-medium tracking-wide mt-1">
              Utility Launcher
            </p>
          </div>
        </div>

        {/* Main Navigation */}
        <nav className="space-y-1.5">
          <button
            onClick={() => setActiveTab('instances')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 text-left ${
              activeTab === 'instances'
                ? 'bg-[#28221a] text-white border-l-4 border-amber-400 shadow-md'
                : 'text-[#9c9285] hover:bg-[#1f1c18] hover:text-white'
            }`}
          >
            <Layers className={`w-5 h-5 ${activeTab === 'instances' ? 'text-amber-400' : 'text-[#8c8375]'}`} />
            <span>Instancias</span>
          </button>

          <button
            onClick={() => setActiveTab('console')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 text-left ${
              activeTab === 'console'
                ? 'bg-[#28221a] text-white border-l-4 border-amber-400 shadow-md'
                : 'text-[#9c9285] hover:bg-[#1f1c18] hover:text-white'
            }`}
          >
            <Terminal className={`w-5 h-5 ${activeTab === 'console' ? 'text-amber-400' : 'text-[#8c8375]'}`} />
            <span>Consola en vivo</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 text-left ${
              activeTab === 'settings'
                ? 'bg-[#28221a] text-white border-l-4 border-amber-400 shadow-md'
                : 'text-[#9c9285] hover:bg-[#1f1c18] hover:text-white'
            }`}
          >
            <SettingsIcon className={`w-5 h-5 ${activeTab === 'settings' ? 'text-amber-400' : 'text-[#8c8375]'}`} />
            <span>Ajustes</span>
          </button>
        </nav>
      </div>

      {/* User Account Button */}
      <div className="pt-4 border-t border-[#26211c]">
        <button
          onClick={onOpenAuth}
          className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#1c1916] hover:bg-[#24201c] border border-[#2b2620] transition-all text-left group"
        >
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="truncate">
            <p className="text-[10px] uppercase font-bold tracking-wider text-[#8c8375]">Cuenta Activa</p>
            <p className="text-xs font-extrabold truncate text-white group-hover:text-amber-400 transition">
              {activeAccountName || 'Iniciar sesión'}
            </p>
          </div>
        </button>
      </div>
    </aside>
  );
};
