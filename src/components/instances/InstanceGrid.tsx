import React, { useState } from 'react';
import { Plus, Search, AlertCircle, LogIn, Bell, HelpCircle } from 'lucide-react';
import { InstanceCard } from './InstanceCard';
import { CreateInstanceWizard } from './CreateInstanceWizard';
import { useInstanceStore } from '../../stores/useInstanceStore';
import { useGameStore } from '../../stores/useGameStore';
import { useDownloadStore } from '../../stores/useDownloadStore';

interface InstanceGridProps {
  onOpenAuthModal?: () => void;
}

export const InstanceGrid: React.FC<InstanceGridProps> = ({ onOpenAuthModal }) => {
  const {
    instances,
    selectedInstance,
    setSelectedInstance,
    renameInstance,
    duplicateInstance,
    deleteInstance,
  } = useInstanceStore();

  const { launchInstance, stopInstance, isGameRunning, isLaunching, launchingInstanceName, launchError } = useGameStore();
  const { isDownloading, activeDownload } = useDownloadStore();

  const [showWizard, setShowWizard] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [renamingInstance, setRenamingInstance] = useState<string | null>(null);
  const [newRenameValue, setNewRenameValue] = useState('');

  const filteredInstances = instances.filter((inst) =>
    inst.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inst.version.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleConfirmRename = async (oldName: string) => {
    if (newRenameValue.trim() && newRenameValue !== oldName) {
      await renameInstance(oldName, newRenameValue.trim());
    }
    setRenamingInstance(null);
  };

  const isAuthError = launchError?.includes('cuenta Microsoft');

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Bar Header matching Stitch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#26211c] pb-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            Instancias de Minecraft
          </h2>
          <p className="text-xs text-[#8c8375] mt-0.5 font-medium">
            Gestiona y lanza tus instalaciones.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#8c8375]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar instancia..."
              className="pl-9 pr-4 py-2 rounded-xl bg-[#1c1916] border border-[#2b2620] text-xs text-white focus:border-amber-400 focus:outline-none w-48 transition"
            />
          </div>

          <button
            onClick={() => setShowWizard(true)}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 shadow-lg transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Instancia</span>
          </button>

          {/* Icons on top right */}
          <div className="flex items-center gap-2 pl-2 border-l border-[#26211c] text-[#8c8375]">
            <button className="p-2 rounded-xl hover:bg-[#1f1c18] hover:text-white transition">
              <Bell className="w-4 h-4" />
            </button>
            <button className="p-2 rounded-xl hover:bg-[#1f1c18] hover:text-white transition">
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Launch Error Alert Banner */}
      {launchError && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-between shadow-md animate-fade-in">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-400" />
            <div>
              <p className="font-bold text-sm text-white">No se pudo lanzar el juego</p>
              <p className="text-xs text-[#9c9285] mt-0.5">{launchError}</p>
            </div>
          </div>
          {isAuthError && onOpenAuthModal && (
            <button
              onClick={onOpenAuthModal}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow transition shrink-0"
            >
              <LogIn className="w-4 h-4" />
              <span>Iniciar Sesión con Microsoft</span>
            </button>
          )}
        </div>
      )}

      {/* Grid of Instance Cards + Dashed Create Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredInstances.map((inst) => (
          <InstanceCard
            key={inst.name}
            instance={inst}
            isSelected={selectedInstance?.name === inst.name}
            onSelect={() => setSelectedInstance(inst)}
            onPlay={() => launchInstance(inst.name)}
            onStop={() => stopInstance(inst.name)}
            onRename={() => {
              setRenamingInstance(inst.name);
              setNewRenameValue(inst.name);
            }}
            onDuplicate={() => duplicateInstance(inst.name, `${inst.name} (Copia)`)}
            onDelete={() => deleteInstance(inst.name)}
            isGameRunning={isGameRunning}
            isLaunching={isLaunching && launchingInstanceName === inst.name}
            isDownloading={isDownloading}
            activeDownload={activeDownload}
          />
        ))}

        {/* Dedicated Dashed Create Card matching Stitch */}
        <div
          onClick={() => setShowWizard(true)}
          className="border-2 border-dashed border-[#332c23] hover:border-amber-400/60 bg-[#161412]/50 hover:bg-[#1f1c19] rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition min-h-[220px] text-center group"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#26211a] group-hover:bg-amber-400 group-hover:text-black text-amber-400 flex items-center justify-center transition mb-3">
            <Plus className="w-6 h-6" />
          </div>
          <span className="font-extrabold text-sm text-white group-hover:text-amber-400 transition">
            Crear Instancia
          </span>
        </div>
      </div>

      {/* Rename Dialog Modal */}
      {renamingInstance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#1c1916] border border-[#2e2820] rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-sm text-white">Renombrar Instancia</h3>
            <input
              type="text"
              value={newRenameValue}
              onChange={(e) => setNewRenameValue(e.target.value)}
              className="w-full px-3 py-2 bg-[#12100e] border border-[#2b251d] rounded-xl text-xs text-white focus:border-amber-400 focus:outline-none"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRenamingInstance(null)}
                className="px-3.5 py-1.5 bg-[#26211a] text-xs font-semibold rounded-lg text-[#8c8375] hover:text-white"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleConfirmRename(renamingInstance)}
                className="px-3.5 py-1.5 bg-amber-400 text-black text-xs font-bold rounded-lg hover:bg-amber-300"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wizard Modal */}
      {showWizard && <CreateInstanceWizard onClose={() => setShowWizard(false)} />}
    </div>
  );
};
