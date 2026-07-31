import React, { useState } from 'react';
import { Power, Layers, Folder, UserCheck, Trash2, Check, Shield, Bell, HelpCircle, ToggleLeft, ToggleRight } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { DeviceCodeModal } from '../auth/DeviceCodeModal';

export const SettingsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'general' | 'java' | 'accounts' | 'appearance' | 'advanced'>('general');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [startMinimized, setStartMinimized] = useState(false);
  const [showOldVersions, setShowOldVersions] = useState(false);

  const { settings, updateSettings, clearCache, isLoading } = useSettingsStore();
  const { accounts } = useAuthStore();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Bar Header matching Stitch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#26211c] pb-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            Ajustes
          </h2>
          <p className="text-xs text-[#8c8375] mt-0.5 font-medium">
            Personaliza el comportamiento, apariencia y recursos de Ámbar Launcher.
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

      {/* Settings Navigation Tabs matching Stitch */}
      <div className="flex gap-6 border-b border-[#26211c] pb-2 overflow-x-auto">
        {(
          [
            { id: 'general', label: 'General' },
            { id: 'java', label: 'Java & Runtime' },
            { id: 'accounts', label: 'Cuentas' },
            { id: 'appearance', label: 'Apariencia' },
            { id: 'advanced', label: 'Avanzado' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-2.5 text-sm font-extrabold transition relative ${
              activeTab === tab.id
                ? 'text-white'
                : 'text-[#8c8375] hover:text-white'
            }`}
          >
            <span>{tab.label}</span>
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 w-full h-0.5 bg-amber-400 rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* General Tab matching Stitch Cards Grid */}
      {activeTab === 'general' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Comportamiento */}
            <div className="p-6 rounded-2xl bg-[#1c1a17] border border-[#2e2a24] space-y-5 shadow-lg">
              <div className="flex items-center gap-3 border-b border-[#29241f] pb-3">
                <Power className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-extrabold text-sm text-white">Comportamiento</h3>
                  <p className="text-xs text-[#8c8375]">Ajustes relacionados con el inicio y cierre de Ámbar.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-extrabold text-white block">Cerrar launcher al iniciar el juego</span>
                    <span className="text-[11px] text-[#8c8375]">Libera recursos de memoria mientras juegas.</span>
                  </div>
                  <button
                    onClick={() => updateSettings({ close_on_game_launch: !settings.close_on_game_launch })}
                    className="text-amber-400 transition"
                  >
                    {settings.close_on_game_launch ? (
                      <ToggleRight className="w-7 h-7 text-amber-400" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-[#5c5448]" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between border-t border-[#26211c] pt-4">
                  <div>
                    <span className="text-xs font-extrabold text-white block">Iniciar minimizado</span>
                    <span className="text-[11px] text-[#8c8375]">Ámbar se iniciará en la bandeja del sistema.</span>
                  </div>
                  <button
                    onClick={() => setStartMinimized(!startMinimized)}
                    className="text-amber-400 transition"
                  >
                    {startMinimized ? (
                      <ToggleRight className="w-7 h-7 text-amber-400" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-[#5c5448]" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Card 2: Versiones */}
            <div className="p-6 rounded-2xl bg-[#1c1a17] border border-[#2e2a24] space-y-5 shadow-lg">
              <div className="flex items-center gap-3 border-b border-[#29241f] pb-3">
                <Layers className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-extrabold text-sm text-white">Versiones</h3>
                  <p className="text-xs text-[#8c8375]">Controla qué versiones están disponibles para descargar.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-extrabold text-white block">Mostrar versiones Snapshot</span>
                    <span className="text-[11px] text-[#8c8375]">Versiones de prueba inestables.</span>
                  </div>
                  <button
                    onClick={() => updateSettings({ show_snapshot_versions: !settings.show_snapshot_versions })}
                    className="text-amber-400 transition"
                  >
                    {settings.show_snapshot_versions ? (
                      <ToggleRight className="w-7 h-7 text-amber-400" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-[#5c5448]" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between border-t border-[#26211c] pt-4">
                  <div>
                    <span className="text-xs font-extrabold text-white block">Mostrar versiones Beta/Alpha (Antiguas)</span>
                    <span className="text-[11px] text-[#8c8375]">Versiones históricas del juego.</span>
                  </div>
                  <button
                    onClick={() => setShowOldVersions(!showOldVersions)}
                    className="text-amber-400 transition"
                  >
                    {showOldVersions ? (
                      <ToggleRight className="w-7 h-7 text-amber-400" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-[#5c5448]" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Directorios de Trabajo */}
          <div className="p-6 rounded-2xl bg-[#1c1a17] border border-[#2e2a24] space-y-5 shadow-lg">
            <div className="flex items-center gap-3 border-b border-[#29241f] pb-3">
              <Folder className="w-5 h-5 text-amber-400" />
              <div>
                <h3 className="font-extrabold text-sm text-white">Directorios de Trabajo</h3>
                <p className="text-xs text-[#8c8375]">Ubicaciones predeterminadas para instancias y recursos compartidos.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-xs font-extrabold text-[#8c8375] block mb-2 font-mono">
                  Directorio Principal (.minecraft)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value="C:\Users\Admin\AppData\Roaming\.minecraft"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#12100e] border border-[#26211c] text-xs font-mono text-white"
                  />
                  <button className="px-3.5 py-2.5 bg-[#28231c] hover:bg-[#332c23] border border-[#3b3429] text-xs font-bold text-white rounded-xl transition shrink-0">
                    Explorar
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-extrabold text-[#8c8375] block mb-2 font-mono">
                  Directorio de Instancias (Ámbar)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value="D:\Games\Ambar\Instances"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#12100e] border border-[#26211c] text-xs font-mono text-white"
                  />
                  <button className="px-3.5 py-2.5 bg-[#28231c] hover:bg-[#332c23] border border-[#3b3429] text-xs font-bold text-white rounded-xl transition shrink-0">
                    Explorar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'java' && (
        <div className="p-6 rounded-2xl bg-[#1c1a17] border border-[#2e2a24] space-y-6 shadow-lg">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Shield className="w-5 h-5 shrink-0" />
            <div className="text-xs">
              <p className="font-extrabold text-white">Gestión Automática de Java</p>
              <p className="mt-0.5 opacity-90 text-[#8c8375]">
                Ámbar Launcher gestiona y descarga automáticamente el runtime exacto (Adoptium JDK 8, 16, 17 o 21) según la versión de Minecraft.
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-xl bg-[#12100e] border border-[#26211c] space-y-2">
              <p className="font-bold text-sm text-white">Runtimes Instalados:</p>
              <ul className="space-y-1 font-mono text-[#8c8375]">
                <li>• Minecraft &lt; 1.17 ➔ Java 8 (jdk-8)</li>
                <li>• Minecraft 1.17 ➔ Java 16 (jdk-16)</li>
                <li>• Minecraft 1.18 - 1.20.4 ➔ Java 17 (jdk-17)</li>
                <li>• Minecraft &gt;= 1.20.5 ➔ Java 21 (jdk-21)</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'accounts' && (
        <div className="p-6 rounded-2xl bg-[#1c1a17] border border-[#2e2a24] space-y-6 shadow-lg">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-white">Cuentas Microsoft Vinculadas</h3>
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-black font-extrabold rounded-xl text-xs transition"
            >
              + Vincular Cuenta Microsoft
            </button>
          </div>

          <div className="space-y-3">
            {accounts.map((acc) => (
              <div
                key={acc.uuid}
                className="flex items-center justify-between p-4 rounded-xl bg-[#12100e] border border-[#26211c]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-bold">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-extrabold text-sm text-white">{acc.username}</p>
                    <p className="text-xs text-[#8c8375] font-mono">{acc.uuid}</p>
                  </div>
                </div>
                {acc.is_active && (
                  <span className="px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/30 font-bold text-xs rounded-lg flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Principal</span>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'appearance' && (
        <div className="p-6 rounded-2xl bg-[#1c1a17] border border-[#2e2a24] space-y-6 shadow-lg">
          <h3 className="text-base font-extrabold text-white">Tema y Apariencia Visual</h3>
          <div className="grid grid-cols-3 gap-4">
            {(['dark', 'light', 'system'] as const).map((t) => (
              <button
                key={t}
                onClick={() => updateSettings({ theme: t })}
                className={`p-5 rounded-2xl border text-center transition font-extrabold text-xs uppercase tracking-wider ${
                  settings.theme === t
                    ? 'bg-amber-500/10 border-amber-400 text-amber-400'
                    : 'bg-[#12100e] border-[#26211c] text-[#8c8375] hover:text-white'
                }`}
              >
                {t === 'dark' ? 'Modo Oscuro' : t === 'light' ? 'Modo Claro' : 'Sistema'}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'advanced' && (
        <div className="p-6 rounded-2xl bg-[#1c1a17] border border-[#2e2a24] space-y-6 shadow-lg">
          <h3 className="text-base font-extrabold text-white">Opciones Avanzadas</h3>
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-[#8c8375] uppercase tracking-wider">
                  Conexiones Máximas de Descarga Simultáneas
                </span>
                <span className="text-sm font-extrabold text-amber-400 font-mono">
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
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-red-400 block">Limpiar Caché de Assets y Librerías</span>
                <span className="text-xs text-[#8c8375]">
                  Elimina archivos temporales acumulados para liberar espacio en disco
                </span>
              </div>
              <button
                onClick={clearCache}
                disabled={isLoading}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>Limpiar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showAuthModal && <DeviceCodeModal onClose={() => setShowAuthModal(false)} />}
    </div>
  );
};
