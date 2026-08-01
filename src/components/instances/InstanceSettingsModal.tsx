import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { X, Settings2, Cpu, Monitor, Terminal, Globe, Save, Folder, Check, Loader2 } from 'lucide-react';
import { InstanceSummary, InstanceConfig } from '../../types';
import { useInstanceStore } from '../../stores/useInstanceStore';
import { iconClass, iconProps } from '../../lib/icons';
import { fadeIn, fadeInUp } from '../../lib/motion';

interface InstanceSettingsModalProps {
  instance: InstanceSummary;
  onClose: () => void;
}

export const InstanceSettingsModal: React.FC<InstanceSettingsModalProps> = ({ instance, onClose }) => {
  const { t } = useTranslation();
  const { renameInstance, fetchInstances } = useInstanceStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState(instance.name);
  const [maxMemory, setMaxMemory] = useState<number>(4096);
  const [minMemory, setMinMemory] = useState<number>(512);
  const [width, setWidth] = useState<number>(1280);
  const [height, setHeight] = useState<number>(720);
  const [extraJvmArgs, setExtraJvmArgs] = useState<string>('-XX:+UseG1GC -XX:G1HeapRegionSize=32M');
  const [serverIp, setServerIp] = useState<string>('');

  const [fullConfig, setFullConfig] = useState<InstanceConfig | null>(null);

  // Cargar configuración completa de la instancia desde Rust
  useEffect(() => {
    const loadConfig = async () => {
      setLoading(true);
      try {
        const config = await invoke<InstanceConfig>('get_instance_config', { name: instance.name });
        setFullConfig(config);
        setName(config.name);
        setMaxMemory(config.java_args?.max_memory_mb || 4096);
        setMinMemory(config.java_args?.min_memory_mb || 512);
        setWidth(config.java_args?.resolution?.width || 1280);
        setHeight(config.java_args?.resolution?.height || 720);
        setExtraJvmArgs(config.java_args?.extra_jvm_args || '-XX:+UseG1GC -XX:G1HeapRegionSize=32M');
        setServerIp(config.game_args?.server || '');
      } catch (err) {
        console.error("Error al cargar configuración de la instancia:", err);
      } finally {
        setLoading(false);
      }
    };
    loadConfig();
  }, [instance.name]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullConfig) return;
    setSaving(true);
    setErrorMsg(null);
    setSaveSuccess(false);

    try {
      // Renombrar si cambió el nombre
      let currentName = instance.name;
      if (name.trim() && name.trim() !== instance.name) {
        await renameInstance(instance.name, name.trim());
        currentName = name.trim();
      }

      // Guardar configuración actualizada
      const updatedConfig: InstanceConfig = {
        ...fullConfig,
        name: currentName,
        java_args: {
          min_memory_mb: minMemory,
          max_memory_mb: maxMemory,
          resolution: {
            width,
            height,
          },
          extra_jvm_args: extraJvmArgs,
        },
        game_args: {
          server: serverIp.trim() || null,
        },
      };

      await invoke('update_instance_config', { config: updatedConfig });
      await fetchInstances();
      setSaveSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err: any) {
      console.error("Error al guardar configuración:", err);
      setErrorMsg(String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleOpenFolder = async () => {
    try {
      await invoke('open_instance_folder', { name: instance.name });
    } catch (e) {
      alert("Error abriendo carpeta: " + String(e));
    }
  };

  return (
    <motion.div
      className="overlay-backdrop select-none"
      variants={fadeIn}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      <motion.div
        className="modal-panel rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col relative overflow-hidden"
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        {/* Header */}
        <div className="p-6 border-b border-border-subtle flex items-center justify-between bg-surface-elevated">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary-subtle border border-primary-muted text-primary flex items-center justify-center shadow-sm">
              <Settings2 {...iconProps('md')} className={iconClass('md')} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-content-primary">
                Configuración de Instancia
              </h2>
              <p className="text-xs text-content-muted font-medium mt-0.5">
                {instance.name} ({instance.version} {instance.mod_loader ? `• ${instance.mod_loader}` : '• Vanilla'})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-content-muted hover:text-content-primary hover:bg-surface-hover transition-colors"
          >
            <X {...iconProps('md')} className={iconClass('md')} />
          </button>
        </div>

        {/* Content Body Form */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-surface-base">
          {loading ? (
            <div className="py-24 text-center text-xs font-mono text-content-muted flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>Cargando parámetros de la instancia...</span>
            </div>
          ) : (
            <>
              {errorMsg && (
                <div className="p-3.5 rounded-2xl bg-game-danger/10 border border-game-danger/30 text-game-danger text-xs font-mono font-bold">
                  ⚠️ {errorMsg}
                </div>
              )}

              {saveSuccess && (
                <div className="p-3.5 rounded-2xl bg-game-success/15 border border-game-success/30 text-game-success text-xs font-bold flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>Configuración guardada correctamente.</span>
                </div>
              )}

              {/* Nombre e Información de la Instancia */}
              <div className="card p-5 space-y-4">
                <h3 className="text-xs font-mono font-extrabold text-content-muted uppercase tracking-wider">
                  Información Básica
                </h3>
                <div>
                  <label className="text-xs font-bold text-content-secondary block mb-1.5">
                    Nombre de la Instancia
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-base w-full text-xs font-extrabold"
                    required
                  />
                </div>
              </div>

              {/* Recursos de Memoria RAM */}
              <div className="card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono font-extrabold text-content-muted uppercase tracking-wider flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-primary" />
                    Memoria RAM Asignada
                  </h3>
                  <span className="text-xs font-mono font-bold text-primary bg-primary-subtle px-2.5 py-1 rounded-lg border border-primary-muted">
                    {(maxMemory / 1024).toFixed(1)} GB ({maxMemory} MB)
                  </span>
                </div>

                <div className="space-y-2">
                  <input
                    type="range"
                    min="1024"
                    max="16384"
                    step="512"
                    value={maxMemory}
                    onChange={(e) => setMaxMemory(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer h-1.5 bg-surface-muted rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                  />
                  <div className="flex justify-between text-[10px] text-content-muted font-mono">
                    <span>1 GB (Mínimo)</span>
                    <span>4 GB (Recomendado)</span>
                    <span>16 GB</span>
                  </div>
                </div>
              </div>

              {/* Pantalla y Resolución */}
              <div className="card p-5 space-y-4">
                <h3 className="text-xs font-mono font-extrabold text-content-muted uppercase tracking-wider flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-primary" />
                  Resolución de la Ventana del Juego
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-content-muted block mb-1">
                      Ancho (Ancho px)
                    </label>
                    <input
                      type="number"
                      value={width}
                      onChange={(e) => setWidth(Number(e.target.value))}
                      className="input-base text-xs w-full"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-content-muted block mb-1">
                      Alto (Alto px)
                    </label>
                    <input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(Number(e.target.value))}
                      className="input-base text-xs w-full"
                    />
                  </div>
                </div>
              </div>

              {/* Argumentos JVM Extra */}
              <div className="card p-5 space-y-4">
                <h3 className="text-xs font-mono font-extrabold text-content-muted uppercase tracking-wider flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-primary" />
                  Argumentos JVM Extra
                </h3>
                <input
                  type="text"
                  value={extraJvmArgs}
                  onChange={(e) => setExtraJvmArgs(e.target.value)}
                  placeholder="-XX:+UseG1GC -XX:G1HeapRegionSize=32M"
                  className="input-base text-xs w-full font-mono"
                />
              </div>

              {/* Servidor Automático */}
              <div className="card p-5 space-y-4">
                <h3 className="text-xs font-mono font-extrabold text-content-muted uppercase tracking-wider flex items-center gap-2">
                  <Globe className="w-4 h-4 text-primary" />
                  Conexión Automática a Servidor (Opcional)
                </h3>
                <input
                  type="text"
                  value={serverIp}
                  onChange={(e) => setServerIp(e.target.value)}
                  placeholder="ej. play.myserver.com:25565"
                  className="input-base text-xs w-full font-mono"
                />
              </div>
            </>
          )}

          {/* Modal Actions Footer */}
          <div className="flex items-center justify-between border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={handleOpenFolder}
              className="btn-ghost text-xs border border-border-subtle px-3.5 py-2 flex items-center gap-2"
            >
              <Folder className="w-4 h-4 text-primary" />
              <span>{t('detail.open_folder')}</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="btn-ghost text-xs px-4 py-2"
              >
                {t('common.cancel')}
              </button>

              <button
                type="submit"
                disabled={saving || loading}
                className="btn-primary text-xs px-5 py-2 gap-2 shadow-glow"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{t('common.save')}</span>
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
