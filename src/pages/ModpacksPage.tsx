import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { useTranslation } from 'react-i18next';
import { 
  Sparkles, FileArchive, Search, Download, Loader2, 
  ArrowUpDown, Layers, User, AlertCircle, X, Box 
} from 'lucide-react';
import { ModrinthSearchResponse, ModrinthProjectHit, ModrinthProject, ModrinthVersion } from '../types/modrinth';
import { invokeCommand } from '../hooks/useTauriCommand';
import { useInstanceStore } from '../stores/useInstanceStore';
import { fadeInUp, staggerContainer, fadeIn } from '../lib/motion';

const LIMIT = 18;

export const ModpacksPage: React.FC = () => {
  const { t } = useTranslation();
  const { fetchInstances } = useInstanceStore();

  const [query, setQuery] = useState('');
  const [indexParam, setIndexParam] = useState<string>('downloads');
  const [modpacks, setModpacks] = useState<ModrinthProjectHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isImportingLocal, setIsImportingLocal] = useState(false);

  // Detail Modal States
  const [activeModalPack, setActiveModalPack] = useState<ModrinthProjectHit | null>(null);
  const [projectDetails, setProjectDetails] = useState<ModrinthProject | null>(null);
  const [versions, setVersions] = useState<ModrinthVersion[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'description' | 'mods'>('description');
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    fetchInstances();
  }, [fetchInstances]);

  const searchModpacks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await invoke<ModrinthSearchResponse>('modrinth_search', {
        query,
        projectType: 'modpack',
        gameVersion: null,
        loader: null,
        limit: LIMIT,
        offset: 0,
        index: indexParam,
      });
      setModpacks(res.hits || []);
    } catch (err: unknown) {
      console.error(err);
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, [query, indexParam]);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchModpacks();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchModpacks]);

  const handleOpenDetail = async (hit: ModrinthProjectHit) => {
    setActiveModalPack(hit);
    setLoadingDetails(true);
    setProjectDetails(null);
    setVersions([]);
    setSelectedVersionId('');
    setActiveTab('description');

    try {
      const [details, vers] = await Promise.all([
        invoke<ModrinthProject>('modrinth_get_project', { projectId: hit.project_id }),
        invoke<ModrinthVersion[]>('modrinth_get_versions', {
          projectId: hit.project_id,
          gameVersion: null,
          loader: null,
        })
      ]);

      setProjectDetails(details);
      setVersions(vers);
      if (vers && vers.length > 0) {
        setSelectedVersionId(vers[0].id);
      }
    } catch (err) {
      console.error("Error loading modpack details:", err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const selectedVersionObj = versions.find(v => v.id === selectedVersionId) || versions[0];

  const handleInstallSelectedVersion = async () => {
    if (!selectedVersionObj || !activeModalPack) return;
    
    const primaryFile = selectedVersionObj.files.find(f => f.primary) || selectedVersionObj.files[0];
    if (!primaryFile || !primaryFile.url) {
      alert('No download file found for this version.');
      return;
    }

    setDownloadingId(activeModalPack.project_id);
    try {
      await invokeCommand('import_modpack', { path: primaryFile.url });
      await fetchInstances();
      alert(t('modpacks.install_success', { name: activeModalPack.title, version: selectedVersionObj.version_number }));
      setActiveModalPack(null);
    } catch (err: unknown) {
      alert(`Error installing modpack: ${String(err)}`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleImportLocal = async () => {
    try {
      const selectedPath = await open({
        multiple: false,
        filters: [{
          name: 'Modrinth Modpack',
          extensions: ['mrpack', 'zip']
        }]
      });

      if (!selectedPath || typeof selectedPath !== 'string') return;

      setIsImportingLocal(true);
      await invokeCommand('import_modpack', { path: selectedPath });
      await fetchInstances();
      alert(t('modpacks.import_success'));
    } catch (err: unknown) {
      alert(`Error importing: ${String(err)}`);
    } finally {
      setIsImportingLocal(false);
    }
  };

  return (
    <motion.div
      className="h-full flex flex-col gap-6 select-none relative"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-content-primary mb-1 tracking-tight flex items-center gap-2">
            {t('modpacks.title')} <Sparkles className="w-6 h-6 text-primary" />
          </h1>
          <p className="text-content-muted">{t('modpacks.subtitle')}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleImportLocal}
            disabled={isImportingLocal}
            className="btn-secondary h-10 px-4 rounded-xl flex items-center gap-2 font-bold text-sm"
            title={t('modpacks.import_mrpack')}
          >
            {isImportingLocal ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileArchive className="w-4 h-4" />}
            <span>{isImportingLocal ? t('modpacks.importing') : t('modpacks.import_mrpack')}</span>
          </button>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-surface-subtle p-3 rounded-2xl border border-border-subtle shadow-card">
        {/* Search input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-content-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('modpacks.search_placeholder')}
            className="w-full bg-surface-elevated text-content-primary pl-10 pr-4 py-2.5 rounded-xl border border-border-subtle focus:border-primary focus:outline-none text-sm transition-colors"
          />
        </div>

        {/* Sort option */}
        <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
          <ArrowUpDown className="w-4 h-4 text-content-muted" />
          <select
            value={indexParam}
            onChange={(e) => setIndexParam(e.target.value)}
            className="bg-surface-elevated text-content-primary text-sm font-medium px-3 py-2.5 rounded-xl border border-border-subtle focus:border-primary focus:outline-none cursor-pointer"
          >
            <option value="downloads">{t('modpacks.sort_downloads')}</option>
            <option value="relevance">{t('modpacks.sort_relevance')}</option>
            <option value="follows">{t('modpacks.sort_follows')}</option>
            <option value="updated">{t('modpacks.sort_updated')}</option>
            <option value="newest">{t('modpacks.sort_newest')}</option>
          </select>
        </div>
      </div>

      {/* Error Status */}
      {error && (
        <div className="p-4 bg-status-error/10 border border-status-error/30 rounded-xl text-status-error text-sm font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Modpacks Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center gap-3 text-content-muted">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-sm font-medium">{t('modpacks.searching')}</p>
          </div>
        ) : modpacks.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center gap-2 text-content-muted bg-surface-subtle/50 border border-dashed border-border-subtle rounded-2xl p-6">
            <Layers className="w-10 h-10 opacity-40" />
            <p className="font-bold text-content-primary">{t('modpacks.no_modpacks_found')}</p>
            <p className="text-xs text-content-muted">{t('modpacks.no_modpacks_desc')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
            {modpacks.map((hit) => {
              return (
                <motion.div
                  key={hit.project_id}
                  variants={fadeInUp}
                  onClick={() => handleOpenDetail(hit)}
                  className="bg-surface-elevated border border-border-subtle rounded-2xl p-4 flex flex-col justify-between hover:border-primary/40 transition-all duration-fast shadow-card group relative overflow-hidden cursor-pointer"
                >
                  <div className="flex gap-3 items-start mb-3">
                    {/* Icon */}
                    <div className="w-14 h-14 rounded-xl bg-surface-subtle border border-border-subtle flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                      {hit.icon_url ? (
                        <img src={hit.icon_url} alt={hit.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-fast" />
                      ) : (
                        <Sparkles className="w-6 h-6 text-primary opacity-60" />
                      )}
                    </div>

                    {/* Meta Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-base text-content-primary truncate group-hover:text-primary transition-colors">
                        {hit.title}
                      </h3>
                      <p className="text-xs text-content-muted flex items-center gap-1 mt-0.5">
                        <User className="w-3 h-3 shrink-0" />
                        <span className="truncate">{hit.author}</span>
                      </p>
                      
                      {/* Categories Badges */}
                      {hit.categories && hit.categories.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap mt-2">
                          {hit.categories.slice(0, 3).map(cat => (
                            <span key={cat} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-surface-subtle text-content-muted border border-border-subtle capitalize">
                              {cat}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-content-muted line-clamp-2 mb-4 leading-relaxed">
                    {hit.description}
                  </p>

                  {/* Footer / Action */}
                  <div className="flex items-center justify-between border-t border-border-subtle/60 pt-3 mt-auto">
                    <div className="flex items-center gap-1.5 text-xs text-content-muted font-medium">
                      <Download className="w-3.5 h-3.5 text-primary" />
                      <span>{hit.downloads.toLocaleString()}</span>
                    </div>

                    <span className="text-xs font-bold text-primary flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      {t('modpacks.view_details')}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* DETAIL MODAL */}
      <AnimatePresence>
        {activeModalPack && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              variants={fadeIn}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-surface-elevated border border-border-subtle rounded-3xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden relative"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-border-subtle flex items-start justify-between bg-surface-subtle/40">
                <div className="flex gap-4 items-center">
                  <div className="w-16 h-16 rounded-2xl bg-surface-base border border-border-subtle overflow-hidden shrink-0 shadow-md">
                    {activeModalPack.icon_url ? (
                      <img src={activeModalPack.icon_url} alt={activeModalPack.title} className="w-full h-full object-cover" />
                    ) : (
                      <Sparkles className="w-8 h-8 text-primary m-auto h-full" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-content-primary">{activeModalPack.title}</h2>
                    <p className="text-xs text-content-muted flex items-center gap-2 mt-1">
                      <span>{t('modpacks.by')} <strong className="text-content-primary">{activeModalPack.author}</strong></span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><Download className="w-3 h-3 text-primary" /> {activeModalPack.downloads.toLocaleString()} {t('modpacks.downloads')}</span>
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveModalPack(null)}
                  className="p-2 rounded-xl text-content-muted hover:text-content-primary hover:bg-surface-hover transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Version Selector & Tab Navigation Bar */}
              <div className="px-6 py-3 border-b border-border-subtle bg-surface-subtle/20 flex flex-wrap items-center justify-between gap-3">
                {/* Tabs */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab('description')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      activeTab === 'description'
                        ? 'bg-primary text-surface-base shadow-glow'
                        : 'text-content-muted hover:text-content-primary hover:bg-surface-hover'
                    }`}
                  >
                    {t('modpacks.tab_description')}
                  </button>
                  <button
                    onClick={() => setActiveTab('mods')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      activeTab === 'mods'
                        ? 'bg-primary text-surface-base shadow-glow'
                        : 'text-content-muted hover:text-content-primary hover:bg-surface-hover'
                    }`}
                  >
                    {t('modpacks.tab_mods')} ({selectedVersionObj?.dependencies?.length || 0})
                  </button>
                </div>

                {/* Game Version Selector */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-content-muted font-medium">{t('modpacks.modpack_version')}</span>
                  {loadingDetails ? (
                    <Loader2 className="w-4 h-4 text-primary animate-spin" />
                  ) : (
                    <select
                      value={selectedVersionId}
                      onChange={(e) => setSelectedVersionId(e.target.value)}
                      className="bg-surface-base text-content-primary text-xs font-bold px-3 py-1.5 rounded-xl border border-border-subtle focus:border-primary focus:outline-none cursor-pointer"
                    >
                      {versions.map((ver) => (
                        <option key={ver.id} value={ver.id}>
                          {ver.version_number} (MC {ver.game_versions.join(', ')} - {ver.loaders.join(', ')})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto flex-1 min-h-[250px]">
                {loadingDetails ? (
                  <div className="h-48 flex flex-col items-center justify-center gap-3 text-content-muted">
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                    <p className="text-sm">{t('modpacks.loading_details')}</p>
                  </div>
                ) : activeTab === 'description' ? (
                  <div className="prose prose-invert max-w-none text-sm text-content-muted leading-relaxed whitespace-pre-line">
                    {projectDetails?.body || activeModalPack.description}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-content-muted tracking-wider mb-3">
                      {t('modpacks.included_deps')} ({selectedVersionObj?.dependencies?.length || 0})
                    </h4>
                    {selectedVersionObj?.dependencies && selectedVersionObj.dependencies.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedVersionObj.dependencies.map((dep, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2 truncate">
                              <Box className="w-4 h-4 text-primary shrink-0" />
                              <span className="font-bold text-content-primary truncate">{dep.project_id || dep.file_name || 'Mod'}</span>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              dep.dependency_type === 'required'
                                ? 'bg-status-warning/20 text-status-warning'
                                : 'bg-surface-elevated text-content-muted'
                            }`}>
                              {dep.dependency_type}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-content-muted italic">{t('modpacks.no_deps_listed')}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer / Install Button */}
              <div className="p-4 border-t border-border-subtle bg-surface-subtle/40 flex items-center justify-between">
                <div className="text-xs text-content-muted">
                  {selectedVersionObj && (
                    <span>Minecraft <strong>{selectedVersionObj.game_versions.join(', ')}</strong> ({selectedVersionObj.loaders.join(', ')})</span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveModalPack(null)}
                    className="btn-secondary px-4 py-2 text-xs font-bold rounded-xl"
                  >
                    {t('modpacks.cancel')}
                  </button>
                  <button
                    onClick={handleInstallSelectedVersion}
                    disabled={downloadingId === activeModalPack.project_id || !selectedVersionObj}
                    className="bg-primary hover:bg-primary-hover text-surface-base px-6 py-2 text-xs font-bold rounded-xl flex items-center gap-2 transition-all shadow-glow disabled:opacity-50"
                  >
                    {downloadingId === activeModalPack.project_id ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{t('modpacks.installing_modpack')}</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>{t('modpacks.install_instance')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
