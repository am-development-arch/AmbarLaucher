import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Layers, Settings as SettingsIcon, User, Compass, Sparkles, WifiOff, LucideIcon } from 'lucide-react';
import logoImg from '../../assets/logo.png';
import { iconClass, iconProps } from '../../lib/icons';
import { hoverScale } from '../../lib/motion';

interface SidebarProps {
  activeTab: 'instances' | 'console' | 'settings' | 'discover' | 'modpacks';
  setActiveTab: (tab: 'instances' | 'console' | 'settings' | 'discover' | 'modpacks') => void;
  activeAccountName?: string;
  onOpenAuth: () => void;
}

interface NavItemData {
  id: 'instances' | 'console' | 'discover' | 'settings' | 'modpacks';
  labelKey: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItemData[] = [
  { id: 'instances', labelKey: 'sidebar.instances', icon: Layers },
  { id: 'modpacks', labelKey: 'sidebar.modpacks', icon: Sparkles },
  { id: 'discover', labelKey: 'sidebar.discover', icon: Compass },
  { id: 'settings', labelKey: 'sidebar.settings', icon: SettingsIcon },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  activeAccountName,
  onOpenAuth,
}) => {
  const { t } = useTranslation();
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <aside className="w-20 h-full bg-surface border-r border-border-subtle flex flex-col justify-between items-center py-4 px-3 select-none shrink-0 relative z-20">
      {/* Top Logo with Glow & Floating Animation */}
      <div className="flex flex-col items-center gap-6 w-full">
        <motion.div
          className="relative flex items-center justify-center cursor-pointer group"
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          title="Ámbar Launcher v3.0"
        >
          <div className="absolute inset-0 bg-primary/20 rounded-full blur-md animate-pulse" />
          <img
            src={logoImg}
            alt="Ambar"
            className="w-10 h-10 object-contain drop-shadow-glow relative z-10 group-hover:scale-110 transition-transform duration-fast"
          />
        </motion.div>

        {/* Icon-Only Square Navigation Buttons */}
        <nav className="flex flex-col items-center gap-3 w-full relative">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const label = t(item.labelKey);

            return (
              <div key={item.id} className="relative group flex items-center justify-center w-full">
                <button
                  onClick={() => setActiveTab(item.id)}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-fast relative z-10 ${
                    isActive
                      ? 'text-primary shadow-glow'
                      : 'text-content-muted hover:text-content-primary hover:bg-surface-hover/80'
                  }`}
                  title={label}
                >
                  {/* Active Sliding Background Pill */}
                  {isActive && (
                    <motion.div
                      layoutId="sidebarActivePillIcon"
                      className="absolute inset-0 bg-primary-subtle border border-primary-muted rounded-2xl z-0 shadow-card"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}

                  {/* Icon */}
                  <Icon
                    {...iconProps('md')}
                    className={`${iconClass('md')} relative z-10 transition-transform duration-fast group-hover:scale-110 ${
                      isActive ? 'text-primary' : 'text-content-muted group-hover:text-content-primary'
                    }`}
                  />
                </button>

                {/* Aesthetic Floating Tooltip */}
                <div className="absolute left-full ml-3 px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-subtle shadow-card text-xs font-bold text-content-primary whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-fast pointer-events-none z-50 flex items-center gap-1.5">
                  <span>{label}</span>
                  {isActive && <Sparkles className="w-3 h-3 text-primary animate-pulse" />}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Bottom Compact Account Button with Offline Status */}
      <div className="w-full flex flex-col items-center pt-3 border-t border-border-subtle relative group">
        <motion.button
          onClick={onOpenAuth}
          className="w-12 h-12 rounded-2xl bg-surface-elevated hover:bg-surface-hover border border-border-subtle hover:border-primary/40 transition-all duration-fast flex items-center justify-center relative shadow-card group"
          variants={hoverScale}
          initial="rest"
          whileHover="hover"
          whileTap="tap"
          title={isOnline ? (activeAccountName || t('common.sign_in')) : "Modo Offline"}
        >
          <div className="w-8 h-8 rounded-xl bg-primary-subtle border border-primary-muted text-primary flex items-center justify-center shrink-0">
            <User {...iconProps('sm')} className={iconClass('sm')} />
          </div>
          {isOnline ? (
            <span className="w-2.5 h-2.5 rounded-full bg-game-success border-2 border-surface absolute -top-0.5 -right-0.5 animate-pulse" title="En línea" />
          ) : (
            <span className="w-4 h-4 rounded-full bg-status-warning border-2 border-surface absolute -top-1 -right-1 flex items-center justify-center text-surface-base shadow-sm" title="Modo Offline">
              <WifiOff className="w-2.5 h-2.5 text-surface-base" />
            </span>
          )}
        </motion.button>

        {/* Account Tooltip */}
        <div className="absolute left-full ml-3 px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-subtle shadow-card text-xs font-bold text-content-primary whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-fast pointer-events-none z-50">
          <p className="text-[9px] uppercase font-bold text-content-muted tracking-wider">
            {isOnline ? t('common.active_account') : "Modo Offline"}
          </p>
          <p className="text-xs font-bold text-primary">
            {isOnline ? (activeAccountName || t('common.sign_in')) : (activeAccountName || "Jugador Offline")}
          </p>
        </div>
      </div>
    </aside>
  );
};
