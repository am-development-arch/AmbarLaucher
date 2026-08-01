import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, ArrowRight, ArrowLeft, Check, Folder, Cpu, Sparkles, Flame, Zap } from 'lucide-react';
import { iconClass, iconProps } from '../../lib/icons';
import { fadeIn, fadeInUp } from '../../lib/motion';
import { useDownloadStore } from '../../stores/useDownloadStore';
import { useInstanceStore } from '../../stores/useInstanceStore';
import { invokeCommand } from '../../hooks/useTauriCommand';
import { FabricLoaderVersion, FabricGameVersion, ForgeVersionEntry, NeoForgeVersionEntry } from '../../types';

interface CreateInstanceWizardProps {
  onClose: () => void;
}

export const CreateInstanceWizard: React.FC<CreateInstanceWizardProps> = ({ onClose }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [modLoader, setModLoader] = useState<'vanilla' | 'fabric' | 'forge' | 'neoforge'>('vanilla');
  const [selectedVersion, setSelectedVersion] = useState<string>('1.20.1');

  // Fabric States
  const [fabricSupportedGames, setFabricSupportedGames] = useState<Set<string>>(new Set());
  const [fabricVersions, setFabricVersions] = useState<FabricLoaderVersion[]>([]);
  const [selectedFabricVersion, setSelectedFabricVersion] = useState<string>('0.15.11');

  // Forge States
  const [forgeVersions, setForgeVersions] = useState<ForgeVersionEntry[]>([]);
  const [selectedForgeVersion, setSelectedForgeVersion] = useState<string>('');

  // NeoForge States
  const [neoforgeVersions, setNeoforgeVersions] = useState<NeoForgeVersionEntry[]>([]);
  const [selectedNeoforgeVersion, setSelectedNeoforgeVersion] = useState<string>('');

  const [isLoadingLoader, setIsLoadingLoader] = useState<boolean>(false);
  const [maxMemory, setMaxMemory] = useState<number>(4096);
  const [width, setWidth] = useState<number>(1280);
  const [height, setHeight] = useState<number>(720);
  const [extraJvmArgs, setExtraJvmArgs] = useState<string>('-XX:+UseG1GC -XX:G1HeapRegionSize=32M');
  const [filterType, setFilterType] = useState<'release' | 'snapshot'>('release');

  const { manifest, fetchManifest, isLoadingManifest } = useDownloadStore();
  const { createInstance: instanceStoreCreate } = useInstanceStore();

  useEffect(() => {
    if (!manifest) {
      fetchManifest();
    }
  }, [manifest, fetchManifest]);

  // Cargar Fabric supported games
  useEffect(() => {
    if (modLoader === 'fabric') {
      invokeCommand<FabricGameVersion[]>('get_fabric_game_versions')
        .then((list) => {
          const supported = new Set(list.map((item) => item.version));
          setFabricSupportedGames(supported);
          if (manifest && manifest.versions.length > 0) {
            const firstValid = manifest.versions.find((v) => supported.has(v.id));
            if (firstValid && !supported.has(selectedVersion)) {
              setSelectedVersion(firstValid.id);
            }
          }
        })
        .catch((err) => console.error('Error obteniendo Fabric games:', err));
    }
  }, [modLoader, manifest, selectedVersion]);

  // Cargar Loader versions según el Loader activo y versión de Minecraft
  useEffect(() => {
    if (!selectedVersion) return;

    if (modLoader === 'fabric') {
      setIsLoadingLoader(true);
      invokeCommand<FabricLoaderVersion[]>('get_fabric_versions', { gameVersion: selectedVersion })
        .then((list) => {
          setFabricVersions(list);
          if (list.length > 0) {
            const mostStable = list.find((item) => item.stable) || list[0];
            setSelectedFabricVersion(mostStable.version);
          }
        })
        .catch((err) => console.error(err))
        .finally(() => setIsLoadingLoader(false));
    } else if (modLoader === 'forge') {
      setIsLoadingLoader(true);
      invokeCommand<ForgeVersionEntry[]>('get_forge_versions', { gameVersion: selectedVersion })
        .then((list) => {
          setForgeVersions(list);
          if (list.length > 0) {
            const recommended = list.find((item) => item.is_recommended) || list[0];
            setSelectedForgeVersion(recommended.version);
          }
        })
        .catch((err) => console.error(err))
        .finally(() => setIsLoadingLoader(false));
    } else if (modLoader === 'neoforge') {
      setIsLoadingLoader(true);
      invokeCommand<NeoForgeVersionEntry[]>('get_neoforge_versions', { gameVersion: selectedVersion })
        .then((list) => {
          setNeoforgeVersions(list);
          if (list.length > 0) {
            setSelectedNeoforgeVersion(list[0].version);
          }
        })
        .catch((err) => console.error(err))
        .finally(() => setIsLoadingLoader(false));
    }
  }, [modLoader, selectedVersion]);

  // Filtrar versiones de Minecraft mostradas en el Grid según el Mod Loader seleccionado
  const versionsList = (manifest?.versions || []).filter((v) => {
    if (filterType === 'release' && v.type !== 'release') return false;
    if (filterType === 'snapshot' && v.type !== 'snapshot') return false;

    if (modLoader === 'fabric') {
      if (fabricSupportedGames.size > 0 && !fabricSupportedGames.has(v.id)) {
        return false;
      }
    } else if (modLoader === 'neoforge') {
      // NeoForge soporta dinámicamente cualquier versión de MC >= 1.20.2 (incluyendo 1.21+, 26.x, etc.)
      const match = v.id.match(/^1\.(\d+)(?:\.(\d+))?$/);
      if (!match) return false;
      const major = parseInt(match[1], 10);
      const minor = parseInt(match[2] || '0', 10);
      if (major < 20) return false;
      if (major === 20 && minor < 2) return false;
    }

    return true;
  });

  const defaultInstanceName = `${selectedVersion}${modLoader !== 'vanilla' ? ` ${modLoader.charAt(0).toUpperCase() + modLoader.slice(1)}` : ''}`;
  const finalName = name.trim() || defaultInstanceName;
  const sanitizedFolderName = finalName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'Instancia';

  const getActiveLoaderVersion = () => {
    if (modLoader === 'fabric') return selectedFabricVersion;
    if (modLoader === 'forge') return selectedForgeVersion;
    if (modLoader === 'neoforge') return selectedNeoforgeVersion;
    return undefined;
  };

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreate = async () => {
    setErrorMsg(null);
    try {
      await instanceStoreCreate({
        name: finalName,
        version: selectedVersion,
        mod_loader: modLoader !== 'vanilla' ? modLoader : undefined,
        loader_version: getActiveLoaderVersion(),
        max_memory_mb: maxMemory,
        width,
        height,
        extra_jvm_args: extraJvmArgs,
      });

      useDownloadStore.getState().startDownloadVersion(
        selectedVersion,
        modLoader !== 'vanilla' ? modLoader : undefined,
        getActiveLoaderVersion()
      );
      onClose();
    } catch (err) {
      console.error('Error al crear instancia:', err);
      setErrorMsg(String(err));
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
        className="modal-panel w-full max-w-xl rounded-3xl p-6 relative flex flex-col max-h-[90vh]"
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <div className="flex items-center justify-between border-b border-border-subtle pb-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-content-primary">Crear nueva instancia</h2>
            <p className="text-xs text-content-muted font-medium mt-0.5">
              Paso {step} de 3 · Configura tu instalación aislada de Minecraft
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-content-muted hover:text-content-primary hover:bg-surface-hover transition-colors duration-fast"
          >
            <X {...iconProps('md')} className={iconClass('md')} />
          </button>
        </div>

        {/* Stepper Header Bar */}
        <div className="flex items-center justify-between mb-6 px-4">
          <div className={`flex items-center gap-2 text-xs font-extrabold ${step >= 1 ? 'text-primary' : 'text-content-muted'}`}>
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center font-mono ${step >= 1 ? 'bg-primary/20 border-primary text-primary' : 'border-border-default bg-surface-base'}`}>
              1
            </span>
            <span>Nombre</span>
          </div>

          <div className={`flex-1 h-0.5 mx-3 ${step >= 2 ? 'bg-primary' : 'bg-border-subtle'}`} />

          <div className={`flex items-center gap-2 text-xs font-extrabold ${step >= 2 ? 'text-primary' : 'text-content-muted'}`}>
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center font-mono ${step >= 2 ? 'bg-primary/20 border-primary text-primary' : 'border-border-default bg-surface-base'}`}>
              2
            </span>
            <span>Versión</span>
          </div>

          <div className={`flex-1 h-0.5 mx-3 ${step >= 3 ? 'bg-primary' : 'bg-border-subtle'}`} />

          <div className={`flex items-center gap-2 text-xs font-extrabold ${step >= 3 ? 'text-primary' : 'text-content-muted'}`}>
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center font-mono ${step >= 3 ? 'bg-primary/20 border-primary text-primary' : 'border-border-default bg-surface-base'}`}>
              3
            </span>
            <span>Hardware</span>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-game-danger/10 border border-game-danger/30 text-game-danger text-xs font-mono font-bold">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Step Content Body */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-5">
          {/* STEP 1: NOMBRE */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-mono font-extrabold text-content-muted uppercase tracking-wider block mb-2">
                  NOMBRE DE LA INSTANCIA
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={`Ej: ${defaultInstanceName}`}
                  className="input-base w-full px-4 py-3.5 text-base font-extrabold shadow-inner"
                  autoFocus
                />
              </div>

              {/* Folder Info Box */}
              <div className="p-4 rounded-2xl bg-surface-base border border-border-subtle space-y-2">
                <div className="flex items-center gap-2 text-xs text-content-muted font-semibold">
                  <Folder className="w-4 h-4 text-primary" />
                  <span>Se creará una carpeta dedicada en:</span>
                </div>
                <div className="p-2.5 rounded-xl bg-surface border border-border-subtle font-mono text-xs text-primary truncate">
                  C:\Users\Admin\Instances\<span className="font-extrabold">{sanitizedFolderName}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: VERSIÓN Y MOD LOADER (Fabric, Forge, NeoForge) */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Mod Loader Selector Pills */}
              <div>
                <span className="text-xs font-mono font-extrabold text-content-muted uppercase tracking-wider block mb-2">
                  MOTOR DE MODS (MOD LOADER)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setModLoader('vanilla')}
                    className={`p-2.5 rounded-2xl border text-center transition font-extrabold text-xs flex items-center justify-center gap-1.5 ${
                      modLoader === 'vanilla'
                        ? 'bg-primary/10 border-primary text-primary shadow-md'
                        : 'bg-surface-base border-border-subtle text-content-muted hover:text-content-primary'
                    }`}
                  >
                    <span>Vanilla</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModLoader('fabric')}
                    className={`p-2.5 rounded-2xl border text-center transition font-extrabold text-xs flex items-center justify-center gap-1.5 ${
                      modLoader === 'fabric'
                        ? 'bg-primary/10 border-primary text-primary shadow-md'
                        : 'bg-surface-base border-border-subtle text-content-muted hover:text-content-primary'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    <span>Fabric</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModLoader('forge')}
                    className={`p-2.5 rounded-2xl border text-center transition font-extrabold text-xs flex items-center justify-center gap-1.5 ${
                      modLoader === 'forge'
                        ? 'bg-primary/10 border-primary text-primary shadow-md'
                        : 'bg-surface-base border-border-subtle text-content-muted hover:text-content-primary'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-500" />
                    <span>Forge</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModLoader('neoforge')}
                    className={`p-2.5 rounded-2xl border text-center transition font-extrabold text-xs flex items-center justify-center gap-1.5 ${
                      modLoader === 'neoforge'
                        ? 'bg-primary/10 border-primary text-primary shadow-md'
                        : 'bg-surface-base border-border-subtle text-content-muted hover:text-content-primary'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 text-yellow-400" />
                    <span>NeoForge</span>
                  </button>
                </div>
              </div>

              {/* Fabric Loader Selector */}
              {modLoader === 'fabric' && (
                <div className="p-4 rounded-2xl bg-surface-base border border-border-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-extrabold text-primary uppercase tracking-wider block">
                      VERSIÓN MÁS ESTABLE DE FABRIC LOADER
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 font-extrabold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Auto-Seleccionada ⭐
                    </span>
                  </div>
                  {isLoadingLoader ? (
                    <p className="text-xs font-mono text-content-muted">Obteniendo versión de Fabric...</p>
                  ) : (
                    <select
                      value={selectedFabricVersion}
                      onChange={(e) => setSelectedFabricVersion(e.target.value)}
                      className="input-base w-full"
                    >
                      {fabricVersions.map((fv) => (
                        <option key={fv.version} value={fv.version}>
                          Fabric {fv.version} {fv.stable ? '⭐ (Estable)' : '(Preview)'}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Forge Loader Selector */}
              {modLoader === 'forge' && (
                <div className="p-4 rounded-2xl bg-surface-base border border-border-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-extrabold text-orange-400 uppercase tracking-wider block">
                      VERSIÓN DE FORGE RECOMENDADA
                    </span>
                    <span className="text-[10px] font-mono text-orange-400 font-extrabold bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20">
                      Recomendada 🔥
                    </span>
                  </div>
                  {isLoadingLoader ? (
                    <p className="text-xs font-mono text-content-muted">Obteniendo versión de Forge...</p>
                  ) : (
                    <select
                      value={selectedForgeVersion}
                      onChange={(e) => setSelectedForgeVersion(e.target.value)}
                      className="input-base w-full"
                    >
                      {forgeVersions.map((fv) => (
                        <option key={fv.version} value={fv.version}>
                          Forge {fv.version} {fv.is_recommended ? '🔥 (Recomendada)' : '(Latest)'}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* NeoForge Loader Selector */}
              {modLoader === 'neoforge' && (
                <div className="p-4 rounded-2xl bg-surface-base border border-border-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-extrabold text-yellow-400 uppercase tracking-wider block">
                      VERSIÓN DE NEOFORGE
                    </span>
                    <span className="text-[10px] font-mono text-yellow-400 font-extrabold bg-yellow-500/10 px-2 py-0.5 rounded border border-yellow-500/20">
                      Latest ⚡
                    </span>
                  </div>
                  {isLoadingLoader ? (
                    <p className="text-xs font-mono text-content-muted">Obteniendo versión de NeoForge...</p>
                  ) : (
                    <select
                      value={selectedNeoforgeVersion}
                      onChange={(e) => setSelectedNeoforgeVersion(e.target.value)}
                      className="input-base w-full"
                    >
                      {neoforgeVersions.map((nf) => (
                        <option key={nf.version} value={nf.version}>
                          NeoForge {nf.version}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Game Version Catalog */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-extrabold text-content-muted uppercase tracking-wider">
                    {modLoader !== 'vanilla'
                      ? `VERSIÓNES COMPATIBLES CON ${modLoader.toUpperCase()}`
                      : 'SELECCIONAR VERSIÓN DE MINECRAFT'}
                  </span>
                  <div className="flex gap-1 bg-surface-base p-1 rounded-xl border border-border-subtle">
                    <button
                      onClick={() => setFilterType('release')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                        filterType === 'release' ? 'bg-primary text-black' : 'text-content-muted hover:text-content-primary'
                      }`}
                    >
                      Releases
                    </button>
                    <button
                      onClick={() => setFilterType('snapshot')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                        filterType === 'snapshot' ? 'bg-primary text-black' : 'text-content-muted hover:text-content-primary'
                      }`}
                    >
                      Snapshots
                    </button>
                  </div>
                </div>

                {isLoadingManifest ? (
                  <div className="py-16 text-center text-xs text-content-muted font-mono">
                    Cargando catálogo de versiones oficiales de Mojang...
                  </div>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 max-h-48 overflow-y-auto p-1">
                    {versionsList.slice(0, 60).map((v) => {
                      const isSelected = selectedVersion === v.id;
                      return (
                        <button
                          key={v.id}
                          onClick={() => setSelectedVersion(v.id)}
                          className={`p-3 rounded-xl border text-center transition font-mono text-xs font-extrabold ${
                            isSelected
                              ? 'bg-primary/10 border-primary text-primary shadow-md'
                              : 'bg-surface-base border-border-subtle text-content-primary hover:border-primary/50'
                          }`}
                        >
                          {v.id}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: HARDWARE */}
          {step === 3 && (
            <div className="space-y-5">
              {/* RAM Slider */}
              <div className="p-4 rounded-2xl bg-surface-base border border-border-subtle space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-extrabold text-content-muted uppercase tracking-wider flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-primary" />
                    ASIGNACIÓN DE MEMORIA RAM
                  </span>
                  <span className="text-sm font-mono font-extrabold text-primary">
                    {(maxMemory / 1024).toFixed(1)} GB ({maxMemory} MB)
                  </span>
                </div>
                <input
                  type="range"
                  min="1024"
                  max="16384"
                  step="512"
                  value={maxMemory}
                  onChange={(e) => setMaxMemory(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-content-muted font-mono">
                  <span>1 GB (Mínimo)</span>
                  <span>4 GB (Recomendado)</span>
                  <span>16 GB</span>
                </div>
              </div>

              {/* Resolution inputs */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-mono font-extrabold text-content-muted uppercase block mb-1">
                    ANCHO (PX)
                  </label>
                  <input
                    type="number"
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="input-base w-full"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono font-extrabold text-content-muted uppercase block mb-1">
                    ALTO (PX)
                  </label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="input-base w-full"
                  />
                </div>
              </div>

              {/* Extra JVM Args */}
              <div>
                <label className="text-[11px] font-mono font-extrabold text-content-muted uppercase block mb-1">
                  ARGUMENTOS JVM EXTRA (OPCIONAL)
                </label>
                <input
                  type="text"
                  value={extraJvmArgs}
                  onChange={(e) => setExtraJvmArgs(e.target.value)}
                  placeholder="-XX:+UseG1GC -XX:G1HeapRegionSize=32M"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-base border border-border-subtle text-xs font-mono text-content-primary focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation matching Stitch */}
        <div className="flex items-center justify-between border-t border-border-subtle pt-4 mt-6">
          {step > 1 ? (
            <button
              onClick={() => setStep((step - 1) as 1 | 2)}
              className="px-4 py-2.5 btn-ghost flex items-center gap-2 transition"
            >
              <ArrowLeft className="w-4 h-4 text-content-muted" />
              <span>Anterior</span>
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2.5 text-content-muted hover:text-content-primary font-bold text-xs transition"
            >
              Cancelar
            </button>
          )}

          {step < 3 ? (
            <button
              onClick={() => setStep((step + 1) as 2 | 3)}
              className="btn-primary px-6 py-2.5 h-auto shadow-md"
            >
              <span>Siguiente</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleCreate}
              className="px-6 py-2.5 bg-game-success hover:bg-game-success/90 text-white font-extrabold rounded-xl text-xs flex items-center gap-2 shadow-card transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>Crear Instancia</span>
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
