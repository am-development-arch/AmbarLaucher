import React, { useState, useEffect } from 'react';
import { X, ArrowRight, ArrowLeft, Check, Folder, Cpu } from 'lucide-react';
import { useDownloadStore } from '../../stores/useDownloadStore';
import { useInstanceStore } from '../../stores/useInstanceStore';

interface CreateInstanceWizardProps {
  onClose: () => void;
}

export const CreateInstanceWizard: React.FC<CreateInstanceWizardProps> = ({ onClose }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('Mi Instancia Vanilla');
  const [selectedVersion, setSelectedVersion] = useState<string>('1.20.1');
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

  const versionsList = manifest?.versions.filter((v) => {
    if (filterType === 'release') return v.type === 'release';
    if (filterType === 'snapshot') return v.type === 'snapshot';
    return true;
  }) || [];

  const sanitizedFolderName = name.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'Instancia';

  const handleCreate = async () => {
    try {
      await instanceStoreCreate({
        name,
        version: selectedVersion,
        max_memory_mb: maxMemory,
        width,
        height,
        extra_jvm_args: extraJvmArgs,
      });

      useDownloadStore.getState().startDownloadVersion(selectedVersion);
      onClose();
    } catch (err) {
      console.error('Error al crear instancia:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in select-none">
      <div className="w-full max-w-xl bg-[#1c1916] border border-[#2e2820] rounded-3xl p-6 shadow-2xl relative flex flex-col max-h-[90vh]">
        {/* Header matching Stitch */}
        <div className="flex items-center justify-between border-b border-[#26211c] pb-4 mb-5">
          <div>
            <h2 className="text-xl font-extrabold text-white">Crear Nueva Instancia</h2>
            <p className="text-xs text-[#8c8375] font-medium mt-0.5">
              Paso {step} de 3 • Configura tu instalación aislada de Minecraft
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#8c8375] hover:text-white hover:bg-[#26211a] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Header Bar matching Stitch */}
        <div className="flex items-center justify-between mb-6 px-4">
          <div className={`flex items-center gap-2 text-xs font-extrabold ${step >= 1 ? 'text-amber-400' : 'text-[#61574a]'}`}>
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center font-mono ${step >= 1 ? 'bg-amber-400/20 border-amber-400 text-amber-400' : 'border-[#383127] bg-[#12100e]'}`}>
              1
            </span>
            <span>Nombre</span>
          </div>

          <div className={`flex-1 h-0.5 mx-3 ${step >= 2 ? 'bg-amber-400' : 'bg-[#2b251d]'}`} />

          <div className={`flex items-center gap-2 text-xs font-extrabold ${step >= 2 ? 'text-amber-400' : 'text-[#61574a]'}`}>
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center font-mono ${step >= 2 ? 'bg-amber-400/20 border-amber-400 text-amber-400' : 'border-[#383127] bg-[#12100e]'}`}>
              2
            </span>
            <span>Versión</span>
          </div>

          <div className={`flex-1 h-0.5 mx-3 ${step >= 3 ? 'bg-amber-400' : 'bg-[#2b251d]'}`} />

          <div className={`flex items-center gap-2 text-xs font-extrabold ${step >= 3 ? 'text-amber-400' : 'text-[#61574a]'}`}>
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center font-mono ${step >= 3 ? 'bg-amber-400/20 border-amber-400 text-amber-400' : 'border-[#383127] bg-[#12100e]'}`}>
              3
            </span>
            <span>Hardware</span>
          </div>
        </div>

        {/* Step Content Body */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-5">
          {/* STEP 1: NOMBRE */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-mono font-extrabold text-[#8c8375] uppercase tracking-wider block mb-2">
                  NOMBRE DE LA INSTANCIA
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mi Instancia Vanilla"
                  className="w-full px-4 py-3.5 rounded-2xl bg-[#12100e] border border-[#2b251d] text-base font-extrabold text-white focus:border-amber-400 focus:outline-none transition shadow-inner"
                  autoFocus
                />
              </div>

              {/* Folder Info Box */}
              <div className="p-4 rounded-2xl bg-[#12100e] border border-[#26211c] space-y-2">
                <div className="flex items-center gap-2 text-xs text-[#8c8375] font-semibold">
                  <Folder className="w-4 h-4 text-amber-400" />
                  <span>Se creará una carpeta dedicada en:</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#1a1714] border border-[#2b251d] font-mono text-xs text-amber-400 truncate">
                  C:\Users\Admin\Instances\<span className="font-extrabold">{sanitizedFolderName}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: VERSIÓN */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-extrabold text-[#8c8375] uppercase tracking-wider">
                  SELECCIONAR VERSIÓN DE MINECRAFT
                </span>
                <div className="flex gap-1 bg-[#12100e] p-1 rounded-xl border border-[#26211c]">
                  <button
                    onClick={() => setFilterType('release')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                      filterType === 'release' ? 'bg-amber-400 text-black' : 'text-[#8c8375] hover:text-white'
                    }`}
                  >
                    Releases
                  </button>
                  <button
                    onClick={() => setFilterType('snapshot')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                      filterType === 'snapshot' ? 'bg-amber-400 text-black' : 'text-[#8c8375] hover:text-white'
                    }`}
                  >
                    Snapshots
                  </button>
                </div>
              </div>

              {isLoadingManifest ? (
                <div className="py-16 text-center text-xs text-[#8c8375] font-mono">
                  Cargando catálogo de versiones oficiales de Mojang...
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 max-h-64 overflow-y-auto p-1">
                  {versionsList.slice(0, 60).map((v) => {
                    const isSelected = selectedVersion === v.id;
                    return (
                      <button
                        key={v.id}
                        onClick={() => setSelectedVersion(v.id)}
                        className={`p-3 rounded-xl border text-center transition font-mono text-xs font-extrabold ${
                          isSelected
                            ? 'bg-amber-400/10 border-amber-400 text-amber-400 shadow-md'
                            : 'bg-[#12100e] border-[#26211c] text-white hover:border-amber-400/50'
                        }`}
                      >
                        {v.id}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: HARDWARE */}
          {step === 3 && (
            <div className="space-y-5">
              {/* RAM Slider */}
              <div className="p-4 rounded-2xl bg-[#12100e] border border-[#26211c] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-extrabold text-[#8c8375] uppercase tracking-wider flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-amber-400" />
                    ASIGNACIÓN DE MEMORIA RAM
                  </span>
                  <span className="text-sm font-mono font-extrabold text-amber-400">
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
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#8c8375] font-mono">
                  <span>1 GB (Mínimo)</span>
                  <span>4 GB (Recomendado)</span>
                  <span>16 GB</span>
                </div>
              </div>

              {/* Resolution inputs */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-mono font-extrabold text-[#8c8375] uppercase block mb-1">
                    ANCHO (PX)
                  </label>
                  <input
                    type="number"
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#12100e] border border-[#26211c] text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono font-extrabold text-[#8c8375] uppercase block mb-1">
                    ALTO (PX)
                  </label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#12100e] border border-[#26211c] text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Extra JVM Args */}
              <div>
                <label className="text-[11px] font-mono font-extrabold text-[#8c8375] uppercase block mb-1">
                  ARGUMENTOS JVM EXTRA (OPCIONAL)
                </label>
                <input
                  type="text"
                  value={extraJvmArgs}
                  onChange={(e) => setExtraJvmArgs(e.target.value)}
                  placeholder="-XX:+UseG1GC -XX:G1HeapRegionSize=32M"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#12100e] border border-[#26211c] text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation matching Stitch */}
        <div className="flex items-center justify-between border-t border-[#26211c] pt-4 mt-6">
          {step > 1 ? (
            <button
              onClick={() => setStep((step - 1) as 1 | 2)}
              className="px-4 py-2.5 bg-[#26211a] hover:bg-[#332c23] text-white font-bold rounded-xl text-xs flex items-center gap-2 transition"
            >
              <ArrowLeft className="w-4 h-4 text-[#8c8375]" />
              <span>Anterior</span>
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2.5 text-[#8c8375] hover:text-white font-bold text-xs transition"
            >
              Cancelar
            </button>
          )}

          {step < 3 ? (
            <button
              onClick={() => setStep((step + 1) as 2 | 3)}
              className="px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-black font-extrabold rounded-xl text-xs flex items-center gap-2 shadow-md transition"
            >
              <span>Siguiente</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleCreate}
              className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold rounded-xl text-xs flex items-center gap-2 shadow-lg transition"
            >
              <Check className="w-4 h-4" />
              <span>Crear Instancia</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
