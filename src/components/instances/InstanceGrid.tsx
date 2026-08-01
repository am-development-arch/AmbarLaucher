import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Plus, Search, AlertCircle, LogIn, Bell, HelpCircle } from 'lucide-react';
import { InstanceCard } from './InstanceCard';
import { CreateInstanceWizard } from './CreateInstanceWizard';
import { InstanceSettingsModal } from './InstanceSettingsModal';
import { InstanceDetailView } from './InstanceDetailView';
import { useInstanceStore } from '../../stores/useInstanceStore';
import { useGameStore } from '../../stores/useGameStore';
import { useDownloadStore } from '../../stores/useDownloadStore';
import { iconClass, iconProps } from '../../lib/icons';
import { fadeIn, staggerContainer, staggerItem } from '../../lib/motion';
import { InstanceSummary } from '../../types';

interface InstanceGridProps {
  onOpenAuthModal?: () => void;
}

export const InstanceGrid: React.FC<InstanceGridProps> = ({ onOpenAuthModal }) => {
  const { t } = useTranslation();
  const {
    instances,
    selectedInstance,
    setSelectedInstance,
    renameInstance,
    duplicateInstance,
    deleteInstance,
  } = useInstanceStore();

  const { launchInstance, stopInstance, isGameRunning, isLaunching, launchingInstanceName, launchError } =
    useGameStore();
  const { isDownloading, activeDownload } = useDownloadStore();

  const [showWizard, setShowWizard] = useState(false);
  const [settingsInstance, setSettingsInstance] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [renamingInstance, setRenamingInstance] = useState<string | null>(null);
  const [newRenameValue, setNewRenameValue] = useState('');
  const [viewingDetailInstance, setViewingDetailInstance] = useState<InstanceSummary | null>(null);

  const filteredInstances = instances.filter(
    (inst) =>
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

  if (viewingDetailInstance) {
    return (
      <InstanceDetailView
        instance={viewingDetailInstance}
        onBack={() => setViewingDetailInstance(null)}
      />
    );
  }

  return (
    <motion.div
      className="space-y-6 max-w-6xl mx-auto"
      variants={fadeIn}
      initial="hidden"
      animate="visible"
    >
      <div className="page-header">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-content-primary">
            {t('instances.title')}
          </h2>
          <p className="text-xs text-content-muted mt-0.5 font-medium">
            {t('instances.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search
              {...iconProps('sm')}
              className={`${iconClass('sm')} absolute left-3 top-2.5 text-content-muted pointer-events-none`}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('instances.search_placeholder')}
              className="input-base pl-9 w-48 text-xs"
            />
          </div>

          <button onClick={() => setShowWizard(true)} className="btn-primary text-xs shrink-0 shadow-glow">
            <Plus {...iconProps('sm')} className={iconClass('sm')} />
            <span>{t('instances.create_instance')}</span>
          </button>

          <div className="flex items-center gap-1 pl-2 border-l border-border-subtle text-content-muted">
            <button className="btn-ghost p-2">
              <Bell {...iconProps('sm')} className={iconClass('sm')} />
            </button>
            <button className="btn-ghost p-2">
              <HelpCircle {...iconProps('sm')} className={iconClass('sm')} />
            </button>
          </div>
        </div>
      </div>

      {launchError && (
        <div className="p-4 rounded-2xl bg-primary-subtle border border-primary/30 flex items-center justify-between shadow-card">
          <div className="flex items-center gap-3">
            <AlertCircle {...iconProps('md')} className={`${iconClass('md')} shrink-0 text-primary`} />
            <div>
              <p className="font-bold text-sm text-content-primary">{t('instances.could_not_launch')}</p>
              <p className="text-xs text-content-secondary mt-0.5">{launchError}</p>
            </div>
          </div>
          {isAuthError && onOpenAuthModal && (
            <button onClick={onOpenAuthModal} className="btn-primary text-xs shrink-0">
              <LogIn {...iconProps('sm')} className={iconClass('sm')} />
              <span>{t('common.sign_in')}</span>
            </button>
          )}
        </div>
      )}

      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        {filteredInstances.map((inst) => (
          <motion.div key={inst.name} variants={staggerItem}>
            <InstanceCard
              instance={inst}
              isSelected={selectedInstance?.name === inst.name}
              onSelect={() => {
                setSelectedInstance(inst);
                setViewingDetailInstance(inst);
              }}
              onPlay={() => launchInstance(inst.name)}
              onStop={() => stopInstance(inst.name)}
              onRename={() => {
                setRenamingInstance(inst.name);
                setNewRenameValue(inst.name);
              }}
              onSettings={() => setSettingsInstance(inst)}
              onDuplicate={() => duplicateInstance(inst.name, `${inst.name} (${t('common.copy')})`)}
              onDelete={() => deleteInstance(inst.name)}
              isGameRunning={isGameRunning}
              isLaunching={isLaunching && launchingInstanceName === inst.name}
              isDownloading={isDownloading}
              activeDownload={activeDownload}
            />
          </motion.div>
        ))}

        <motion.div variants={staggerItem}>
          <div
            onClick={() => setShowWizard(true)}
            className="border-2 border-dashed border-border-default hover:border-primary/50 bg-surface/50 hover:bg-surface-hover rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all duration-base ease-smooth min-h-[220px] text-center group"
          >
            <div className="w-12 h-12 rounded-2xl bg-surface-muted group-hover:bg-primary group-hover:text-primary-foreground text-primary flex items-center justify-center transition-colors duration-base mb-3">
              <Plus {...iconProps('lg')} className={iconClass('lg')} />
            </div>
            <span className="font-bold text-sm text-content-primary group-hover:text-primary transition-colors duration-fast">
              {t('instances.create_instance')}
            </span>
          </div>
        </motion.div>
      </motion.div>

      {renamingInstance && (
        <div className="overlay-backdrop">
          <div className="modal-panel w-full max-w-sm rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-sm text-content-primary">{t('instances.rename_instance')}</h3>
            <input
              type="text"
              value={newRenameValue}
              onChange={(e) => setNewRenameValue(e.target.value)}
              className="input-base text-xs"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRenamingInstance(null)} className="btn-ghost text-xs">
                {t('common.cancel')}
              </button>
              <button
                onClick={() => handleConfirmRename(renamingInstance)}
                className="btn-primary text-xs"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showWizard && <CreateInstanceWizard onClose={() => setShowWizard(false)} />}

      {settingsInstance && (
        <InstanceSettingsModal instance={settingsInstance} onClose={() => setSettingsInstance(null)} />
      )}
    </motion.div>
  );
};
