import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Power, Layers, Folder, UserCheck, Trash2, Check, Shield, Bell, HelpCircle, ToggleLeft, ToggleRight, Globe } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { DeviceCodeModal } from '../auth/DeviceCodeModal';
import { OnboardingModal } from '../layout/OnboardingModal';
import logoImg from '../../assets/logo.png';
import { iconProps, iconClass } from '../../lib/icons';
import { fadeIn, staggerContainer, staggerItem } from '../../lib/motion';

export const SettingsPanel: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<'general' | 'java' | 'accounts' | 'appearance' | 'advanced'>('general');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [startMinimized, setStartMinimized] = useState(false);
  const [showOldVersions, setShowOldVersions] = useState(false);

  const { settings, updateSettings, clearCache, isLoading } = useSettingsStore();
  const { accounts } = useAuthStore();

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('ambar_language', lang);
    updateSettings({ language: lang });
  };

  return (
    <motion.div
      className="max-w-6xl mx-auto space-y-6"
      variants={fadeIn}
      initial="hidden"
      animate="visible"
    >
      {/* Top Bar Header */}
      <div className="page-header">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-content-primary">{t('settings.title')}</h2>
          <p className="text-xs text-content-muted mt-0.5 font-medium">
            {t('settings.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-1 text-content-muted">
          <button className="btn-ghost p-2">
            <Bell {...iconProps('sm')} className={iconClass('sm')} />
          </button>
          <button className="btn-ghost p-2" onClick={() => setShowOnboarding(true)}>
            <HelpCircle {...iconProps('sm')} className={iconClass('sm')} />
          </button>
        </div>
      </div>

      {/* Tabs Sub-Navigation Bar */}
      <div className="flex items-center gap-2 border-b border-border-subtle pb-px">
        {[
          { id: 'general', label: t('settings.tab_general') },
          { id: 'java', label: t('settings.tab_java') },
          { id: 'accounts', label: t('settings.tab_accounts') },
          { id: 'appearance', label: t('settings.tab_appearance') },
          { id: 'advanced', label: t('settings.tab_advanced') },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 text-xs font-bold transition-all relative ${
              activeTab === tab.id
                ? 'text-primary'
                : 'text-content-muted hover:text-content-primary'
            }`}
          >
            <span>{tab.label}</span>
            {activeTab === tab.id && (
              <motion.div 
                layoutId="settingsTabPill" 
                className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-full" 
              />
            )}
          </button>
        ))}
      </div>

      {/* Settings Tab Content Panes */}
      <motion.div
        key={activeTab}
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        {activeTab === 'general' && (
          <div className="space-y-6">
            {/* Version Info Banner Card */}
            <motion.div variants={staggerItem} className="card p-5 flex items-center justify-between bg-surface border border-border-subtle shadow-card">
              <div className="flex items-center gap-4">
                <img src={logoImg} alt="Logo" className="w-12 h-12 rounded-2xl bg-surface-elevated p-1.5 border border-border-subtle shadow-glow shrink-0 object-contain" />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-sm text-content-primary">Ámbar Launcher</h3>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-primary-subtle text-primary border border-primary-muted uppercase tracking-wider">
                      v2.0
                    </span>
                  </div>
                  <p className="text-xs text-content-muted mt-0.5">
                    Motor Tauri 2.0 (Rust Core) • React + TypeScript
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[10px] font-bold text-game-success bg-game-success/15 border border-game-success/30 px-3 py-1 rounded-lg uppercase tracking-wider">
                  {t('settings.updated_version')}
                </span>
              </div>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Comportamiento */}
              <motion.div variants={staggerItem} className="card p-6 space-y-5">
                <div className="flex items-center gap-3 border-b border-border-subtle pb-3">
                  <Power {...iconProps('md')} className={`${iconClass('md')} text-primary`} />
                  <div>
                    <h3 className="font-bold text-sm text-content-primary">{t('settings.behavior')}</h3>
                    <p className="text-xs text-content-muted mt-0.5">{t('settings.behavior_desc')}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-content-primary block">{t('settings.close_on_launch')}</span>
                      <span className="text-[11px] text-content-muted mt-0.5 block">{t('settings.close_on_launch_desc')}</span>
                    </div>
                    <button
                      onClick={() => updateSettings({ close_on_game_launch: !settings.close_on_game_launch })}
                      className="transition-colors duration-fast"
                    >
                      {settings.close_on_game_launch ? (
                        <ToggleRight {...iconProps('xl')} className={`${iconClass('xl')} text-primary`} />
                      ) : (
                        <ToggleLeft {...iconProps('xl')} className={`${iconClass('xl')} text-content-muted`} />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-t border-border-subtle pt-4">
                    <div>
                      <span className="text-xs font-bold text-content-primary block">{t('settings.start_minimized')}</span>
                      <span className="text-[11px] text-content-muted mt-0.5 block">{t('settings.start_minimized_desc')}</span>
                    </div>
                    <button
                      onClick={() => setStartMinimized(!startMinimized)}
                      className="transition-colors duration-fast"
                    >
                      {startMinimized ? (
                        <ToggleRight {...iconProps('xl')} className={`${iconClass('xl')} text-primary`} />
                      ) : (
                        <ToggleLeft {...iconProps('xl')} className={`${iconClass('xl')} text-content-muted`} />
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>

              {/* Card 2: Versiones */}
              <motion.div variants={staggerItem} className="card p-6 space-y-5">
                <div className="flex items-center gap-3 border-b border-border-subtle pb-3">
                  <Layers {...iconProps('md')} className={`${iconClass('md')} text-primary`} />
                  <div>
                    <h3 className="font-bold text-sm text-content-primary">{t('settings.versions')}</h3>
                    <p className="text-xs text-content-muted mt-0.5">{t('settings.versions_desc')}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-content-primary block">{t('settings.show_snapshots')}</span>
                      <span className="text-[11px] text-content-muted mt-0.5 block">{t('settings.show_snapshots_desc')}</span>
                    </div>
                    <button
                      onClick={() => updateSettings({ show_snapshot_versions: !settings.show_snapshot_versions })}
                      className="transition-colors duration-fast"
                    >
                      {settings.show_snapshot_versions ? (
                        <ToggleRight {...iconProps('xl')} className={`${iconClass('xl')} text-primary`} />
                      ) : (
                        <ToggleLeft {...iconProps('xl')} className={`${iconClass('xl')} text-content-muted`} />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-t border-border-subtle pt-4">
                    <div>
                      <span className="text-xs font-bold text-content-primary block">{t('settings.show_historical')}</span>
                      <span className="text-[11px] text-content-muted mt-0.5 block">{t('settings.show_historical_desc')}</span>
                    </div>
                    <button
                      onClick={() => setShowOldVersions(!showOldVersions)}
                      className="transition-colors duration-fast"
                    >
                      {showOldVersions ? (
                        <ToggleRight {...iconProps('xl')} className={`${iconClass('xl')} text-primary`} />
                      ) : (
                        <ToggleLeft {...iconProps('xl')} className={`${iconClass('xl')} text-content-muted`} />
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>

              {/* Card 3: Idioma */}
              <motion.div variants={staggerItem} className="card p-6 space-y-5">
                <div className="flex items-center gap-3 border-b border-border-subtle pb-3">
                  <Globe {...iconProps('md')} className={`${iconClass('md')} text-primary`} />
                  <div>
                    <h3 className="font-bold text-sm text-content-primary">{t('settings.language')}</h3>
                    <p className="text-xs text-content-muted mt-0.5">{t('settings.language_desc')}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: 'es', label: 'Español (ES)', flag: '🇪🇸' },
                    { id: 'en', label: 'English (EN)', flag: '🇺🇸' },
                  ].map((l) => (
                    <button
                      key={l.id}
                      onClick={() => handleLanguageChange(l.id)}
                      className={`p-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all duration-fast ${
                        i18n.language.startsWith(l.id)
                          ? 'bg-primary-subtle border-primary text-primary shadow-glow'
                          : 'bg-surface border-border-subtle text-content-muted hover:text-content-primary hover:bg-surface-hover'
                      }`}
                    >
                      <span className="text-base">{l.flag}</span>
                      <span>{l.label}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Card 3: Directorios de Trabajo */}
            <motion.div variants={staggerItem} className="card p-6 space-y-5">
              <div className="flex items-center gap-3 border-b border-border-subtle pb-3">
                <Folder {...iconProps('md')} className={`${iconClass('md')} text-primary`} />
                <div>
                  <h3 className="font-bold text-sm text-content-primary">{t('settings.working_dirs')}</h3>
                  <p className="text-xs text-content-muted mt-0.5">{t('settings.working_dirs_desc')}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-bold text-content-muted block mb-2 font-mono uppercase tracking-wider">
                    {t('settings.main_dir')}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value="C:\Users\Admin\AppData\Roaming\.minecraft"
                      className="input-base font-mono text-xs"
                    />
                    <button className="btn-ghost shrink-0 border border-border-default">
                      {t('common.browse')}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-content-muted block mb-2 font-mono uppercase tracking-wider">
                    {t('settings.instances_dir')}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value="D:\Games\Ambar\Instances"
                      className="input-base font-mono text-xs"
                    />
                    <button className="btn-ghost shrink-0 border border-border-default">
                      {t('common.browse')}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {activeTab === 'java' && (
          <motion.div variants={staggerItem} className="card p-6 space-y-6">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-primary-subtle border border-primary-muted text-primary">
              <Shield {...iconProps('md')} className={`${iconClass('md')} shrink-0`} />
              <div className="text-xs">
                <p className="font-bold text-content-primary">Gestión Automática de Java</p>
                <p className="mt-1 text-content-secondary">
                  Ámbar Launcher gestiona y descarga automáticamente el runtime exacto (Adoptium JDK 8, 16, 17 o 21) según la versión de Minecraft.
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl bg-surface border border-border-default space-y-2">
                <p className="font-bold text-sm text-content-primary">Runtimes Instalados:</p>
                <ul className="space-y-1.5 font-mono text-content-muted mt-2">
                  <li>• Minecraft &lt; 1.17 ➔ Java 8 (jdk-8)</li>
                  <li>• Minecraft 1.17 ➔ Java 16 (jdk-16)</li>
                  <li>• Minecraft 1.18 - 1.20.4 ➔ Java 17 (jdk-17)</li>
                  <li>• Minecraft &gt;= 1.20.5 ➔ Java 21 (jdk-21)</li>
                </ul>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'accounts' && (
          <motion.div variants={staggerItem} className="card p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-content-primary">Cuentas Microsoft Vinculadas</h3>
              <button
                onClick={() => setShowAuthModal(true)}
                className="btn-primary"
              >
                + Vincular Cuenta
              </button>
            </div>

            <div className="space-y-3">
              {accounts.map((acc) => (
                <div
                  key={acc.uuid}
                  className="flex items-center justify-between p-4 rounded-xl bg-surface border border-border-default transition-colors hover:border-border-strong"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary flex items-center justify-center font-bold shadow-sm">
                      <UserCheck {...iconProps('md')} className={iconClass('md')} />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-content-primary">{acc.username}</p>
                      <p className="text-xs text-content-muted font-mono mt-0.5">{acc.uuid}</p>
                    </div>
                  </div>
                  {acc.is_active && (
                    <span className="px-3 py-1 bg-primary-subtle text-primary border border-primary-muted font-bold text-[11px] uppercase tracking-wider rounded-lg flex items-center gap-1">
                      <Check {...iconProps('xs')} className={iconClass('xs')} />
                      <span>Principal</span>
                    </span>
                  )}
                </div>
              ))}
              {accounts.length === 0 && (
                <div className="text-center py-8 text-content-muted text-sm border border-dashed border-border-default rounded-xl">
                  No hay cuentas vinculadas. Añade una para jugar a servidores premium.
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'appearance' && (
          <motion.div variants={staggerItem} className="card p-6 space-y-6">
            <h3 className="text-base font-bold text-content-primary">Tema y Apariencia Visual</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(['dark', 'light', 'system'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => updateSettings({ theme: t })}
                  className={`p-5 rounded-2xl border transition-all duration-fast font-bold text-xs uppercase tracking-wider flex items-center justify-center ${
                    settings.theme === t
                      ? 'bg-primary-subtle border-primary text-primary shadow-glow'
                      : 'bg-surface border-border-default text-content-muted hover:border-border-strong hover:text-content-primary hover:bg-surface-hover'
                  }`}
                >
                  {t === 'dark' ? 'Modo Oscuro' : t === 'light' ? 'Modo Claro' : 'Sistema'}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'advanced' && (
          <motion.div variants={staggerItem} className="card p-6 space-y-6">
            <h3 className="text-base font-bold text-content-primary">Opciones Avanzadas</h3>
            <div className="space-y-8">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-content-muted uppercase tracking-wider">
                    Conexiones Máximas Simultáneas
                  </span>
                  <span className="text-sm font-bold text-primary font-mono bg-primary-subtle px-2 py-0.5 rounded-md border border-primary-muted">
                    {settings.max_concurrent_downloads} hilos
                  </span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="32"
                  step="2"
                  value={settings.max_concurrent_downloads}
                  onChange={(e) => updateSettings({ max_concurrent_downloads: Number(e.target.value) })}
                  className="w-full accent-primary cursor-pointer h-1.5 bg-surface-muted rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                />
              </div>

              <div className="p-5 rounded-xl bg-game-danger/5 border border-game-danger/20 flex items-center justify-between gap-4">
                <div>
                  <span className="text-sm font-bold text-game-danger block">Limpiar Caché de Assets y Librerías</span>
                  <span className="text-xs text-content-muted mt-1 block">
                    Elimina archivos temporales descargados para liberar espacio en disco. Se volverán a descargar cuando se necesiten.
                  </span>
                </div>
                <button
                  onClick={clearCache}
                  disabled={isLoading}
                  className="px-4 py-2.5 bg-game-danger hover:bg-game-danger/90 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors duration-fast disabled:opacity-50 shadow-card shrink-0"
                >
                  <Trash2 {...iconProps('sm')} className={iconClass('sm')} />
                  <span>Limpiar Caché</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>

      {showAuthModal && <DeviceCodeModal onClose={() => setShowAuthModal(false)} />}
      {showOnboarding && <OnboardingModal onClose={() => setShowOnboarding(false)} />}
    </motion.div>
  );
};
