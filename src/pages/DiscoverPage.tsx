import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
  Search, Download, Box, Image as ImageIcon, Layers, FileJson, 
  X, AlertTriangle, Info, ChevronLeft, ChevronRight, Check, 
  Loader2, Sparkles, ArrowUpDown, Tag, Cpu, ShieldAlert 
} from 'lucide-react';
import { ModrinthSearchResponse, ModrinthProjectHit, ModrinthProject, ModrinthVersion, WorldInfo } from '../types/modrinth';
import { ContentItem } from '../types';
import { useInstanceStore } from '../stores/useInstanceStore';
import { iconProps, iconClass } from '../lib/icons';
import { fadeIn, fadeInUp, staggerContainer, staggerItem } from '../lib/motion';

const LIMIT = 20;

export const DiscoverPage: React.FC = () => {
  const { t } = useTranslation();
  const { instances, fetchInstances } = useInstanceStore();

  const [query, setQuery] = useState('');
  const [projectType, setProjectType] = useState<'mod' | 'shader' | 'resourcepack' | 'datapack'>('mod');
  const [indexParam, setIndexParam] = useState<string>('relevance');
  const [selectedInstanceName, setSelectedInstanceName] = useState<string>('');
  
  const activeInstance = instances.find(i => i.name === selectedInstanceName);
  const isVanilla = activeInstance ? !activeInstance.mod_loader : false;

  const [results, setResults] = useState<ModrinthProjectHit[]>([]);
  const [totalHits, setTotalHits] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);

  const [selectedProject, setSelectedProject] = useState<ModrinthProjectHit | null>(null);
  const [projectDetails, setProjectDetails] = useState<ModrinthProject | null>(null);
  const [projectVersions, setProjectVersions] = useState<ModrinthVersion[]>([]);
  
  const [installing, setInstalling] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);

  const [selectedWorld, setSelectedWorld] = useState<string>('');
  const [worlds, setWorlds] = useState<WorldInfo[]>([]);

  const [installedContent, setInstalledContent] = useState<ContentItem[]>([]);
  const [sessionInstalled, setSessionInstalled] = useState<Set<string>>(new Set());
  const [downloadingProjects, setDownloadingProjects] = useState<Set<string>>(new Set());

  const [dependencyProjects, setDependencyProjects] = useState<Array<{ proj: ModrinthProject; type: 'required' | 'optional' }>>([]);
  const [loadingDependencies, setLoadingDependencies] = useState<boolean>(false);

  useEffect(() => {
    fetchInstances();
  }, [fetchInstances]);

  // Set default selected instance if available
  useEffect(() => {
    if (instances.length > 0 && !selectedInstanceName) {
      setSelectedInstanceName(instances[0].name);
    }
  }, [instances, selectedInstanceName]);

  // Fetch worlds when instance changes and project is datapack
  useEffect(() => {
    if (projectType === 'datapack' && selectedInstanceName) {
      invoke<WorldInfo[]>('get_instance_worlds', { instanceName: selectedInstanceName })
        .then(setWorlds)
        .catch(console.error);
    }
  }, [selectedInstanceName, projectType]);

  // Fetch installed content
  useEffect(() => {
    if (selectedInstanceName) {
      invoke<ContentItem[]>('get_instance_content', {
        instanceName: selectedInstanceName,
        contentType: projectType,
        worldName: null,
      }).then(setInstalledContent).catch(console.error);
    }
  }, [selectedInstanceName, projectType]);

  const getOldInstalledFiles = (projectTitle: string, projectSlug: string) => {
    return installedContent.filter(c => {
      const name = c.name.toLowerCase();
      const slug = projectSlug.toLowerCase();
      const titleDash = projectTitle.toLowerCase().replace(/ /g, '-');
      const titleConcat = projectTitle.toLowerCase().replace(/ /g, '');
      
      return name.startsWith(slug) || name.includes(`-${slug}-`) || name.includes(`_${slug}_`) ||
             name.startsWith(titleDash) || name.includes(`-${titleDash}-`) || name.includes(`_${titleDash}_`) ||
             name.startsWith(titleConcat);
    });
  };

  const isInstalled = (hit: ModrinthProjectHit) => {
    if (sessionInstalled.has(hit.project_id)) return true;
    return getOldInstalledFiles(hit.title, hit.slug).length > 0;
  };

  const quickInstall = async (e: React.MouseEvent, hit: ModrinthProjectHit) => {
    e.stopPropagation();
    if (!selectedInstanceName) return;
    if (projectType === 'datapack' && !selectedWorld) {
        alert("Selecciona un mundo primero (Abre el proyecto para instalar datapacks)");
        return;
    }
    setDownloadingProjects(prev => new Set(prev).add(hit.project_id));
    try {
      const versions = await invoke<ModrinthVersion[]>('modrinth_get_versions', {
        projectId: hit.project_id,
        gameVersion: projectType === 'shader' ? null : (activeInstance?.version || null),
        loader: projectType === 'shader' ? null : (activeInstance?.mod_loader || null),
      });
      if (versions.length > 0) {
        const v = versions[0];

        // Delete old versions of the same project to avoid duplicates
        const allPossibleFilenames = new Set(versions.flatMap(v => v.files.map(f => f.filename.toLowerCase())));
        const oldFiles = installedContent.filter(c => {
            const cleanedName = c.name.toLowerCase().replace(/\.disabled$/, '');
            return allPossibleFilenames.has(cleanedName) || getOldInstalledFiles(hit.title, hit.slug).some(old => old.name === c.name);
        });
        
        for (const oldFile of oldFiles) {
            try {
                await invoke('delete_instance_content', {
                    instanceName: selectedInstanceName,
                    contentType: projectType,
                    fileName: oldFile.name,
                    worldName: selectedWorld || null
                });
            } catch(e) {
                console.warn("Could not delete old version", oldFile.name, e);
            }
        }

        await invoke('modrinth_install_version', {
          versionId: v.id,
          instanceName: selectedInstanceName,
          projectType,
          worldName: selectedWorld || null,
        });
        setSessionInstalled(prev => new Set(prev).add(hit.project_id));
        
        const newContent = await invoke<ContentItem[]>('get_instance_content', {
            instanceName: selectedInstanceName,
            contentType: projectType,
            worldName: null,
        });
        setInstalledContent(newContent);
      } else {
        alert("No hay versiones compatibles para descargar rápidamente.");
      }
    } catch (err: any) {
      alert("Error instalando: " + err.toString());
    } finally {
      setDownloadingProjects(prev => {
        const next = new Set(prev);
        next.delete(hit.project_id);
        return next;
      });
    }
  };

  const searchModrinth = async (currentOffset: number) => {
    if (isVanilla && (projectType === 'mod' || projectType === 'shader')) {
      setResults([]);
      setTotalHits(0);
      return;
    }

    setLoading(true);
    try {
      const response = await invoke<ModrinthSearchResponse>('modrinth_search', {
        query,
        projectType,
        gameVersion: projectType === 'shader' ? null : (activeInstance?.version || null),
        loader: projectType === 'shader' ? null : (activeInstance?.mod_loader || null),
        limit: LIMIT,
        offset: currentOffset,
        index: indexParam
      });
      setResults(response.hits);
      setTotalHits(response.total_hits);
    } catch (e) {
      console.error(e);
      setResults([]);
      setTotalHits(0);
    } finally {
      setLoading(false);
    }
  };

  // When filters change, reset offset to 0 and search
  useEffect(() => {
    if (selectedInstanceName) {
      setOffset(0);
      searchModrinth(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectType, selectedInstanceName, indexParam]);

  const handleSearchSubmit = () => {
    setOffset(0);
    searchModrinth(0);
  };

  const openProject = async (hit: ModrinthProjectHit) => {
    setSelectedProject(hit);
    setInstallSuccess(false);
    setInstallError(null);
    try {
      const details = await invoke<ModrinthProject>('modrinth_get_project', { projectId: hit.project_id });
      setProjectDetails(details);

      // Fetch versions compatible with selected filter
      const versions = await invoke<ModrinthVersion[]>('modrinth_get_versions', {
        projectId: hit.project_id,
        gameVersion: projectType === 'shader' ? null : (activeInstance?.version || null),
        loader: projectType === 'shader' ? null : (activeInstance?.mod_loader || null),
      });
      setProjectVersions(versions);
    } catch (e) {
      console.error(e);
    }
  };

  const closeModal = () => {
    setSelectedProject(null);
    setProjectDetails(null);
    setProjectVersions([]);
    setDependencyProjects([]);
  };

  // Resolve required & optional dependency projects when projectVersions updates
  useEffect(() => {
    if (projectVersions.length === 0) {
      setDependencyProjects([]);
      return;
    }

    const latestVer = projectVersions[0];
    const reqDeps = (latestVer.dependencies || []).filter(
      (d) => (d.dependency_type === 'required' || d.dependency_type === 'optional') && (d.project_id || d.version_id)
    );

    if (reqDeps.length === 0) {
      setDependencyProjects([]);
      return;
    }

    setLoadingDependencies(true);
    
    Promise.all(
      reqDeps.map(async (dep) => {
        try {
          if (dep.project_id) {
            const proj = await invoke<ModrinthProject>('modrinth_get_project', { projectId: dep.project_id });
            return { proj, type: dep.dependency_type as 'required' | 'optional' };
          }
          return null;
        } catch (err) {
          console.warn('Could not load dependency project', dep.project_id, err);
          return null;
        }
      })
    )
      .then((res) => {
        const valid = res.filter((r): r is { proj: ModrinthProject; type: 'required' | 'optional' } => r !== null);
        setDependencyProjects(valid);
      })
      .catch(() => setDependencyProjects([]))
      .finally(() => setLoadingDependencies(false));
  }, [projectVersions]);

  const handleInstall = async (versionId: string) => {
    if (!selectedInstanceName) {
      setInstallError("Selecciona una instancia destino.");
      return;
    }
    if (projectType === 'datapack' && !selectedWorld) {
      setInstallError("Selecciona un mundo para instalar el datapack.");
      return;
    }

    setInstalling(true);
    setInstallError(null);
    setInstallSuccess(false);

    try {
      if (selectedProject) {
          let oldFiles = getOldInstalledFiles(selectedProject.title, selectedProject.slug);
          
          if (projectVersions && projectVersions.length > 0) {
              const allPossibleFilenames = new Set(projectVersions.flatMap(v => v.files.map(f => f.filename.toLowerCase())));
              const exactMatches = installedContent.filter(c => {
                  const cleanedName = c.name.toLowerCase().replace(/\.disabled$/, '');
                  return allPossibleFilenames.has(cleanedName);
              });
              oldFiles = [...exactMatches, ...oldFiles.filter(o => !exactMatches.some(e => e.name === o.name))];
          }

          for (const oldFile of oldFiles) {
              try {
                  await invoke('delete_instance_content', {
                      instanceName: selectedInstanceName,
                      contentType: projectType,
                      fileName: oldFile.name,
                      worldName: selectedWorld || null
                  });
              } catch(e) {
                  console.warn("Could not delete old version", oldFile.name, e);
              }
          }
      }

      await invoke('modrinth_install_version', {
        versionId,
        instanceName: selectedInstanceName,
        projectType,
        worldName: selectedWorld || null,
      });
      setSessionInstalled(prev => new Set(prev).add(versionId));
      
      const newContent = await invoke<ContentItem[]>('get_instance_content', {
          instanceName: selectedInstanceName,
          contentType: projectType,
          worldName: null,
      });
      setInstalledContent(newContent);

      setInstallSuccess(true);
    } catch (e: any) {
      setInstallError(e.toString());
    } finally {
      setInstalling(false);
    }
  };

  const isInvalidVanilla = isVanilla && (projectType === 'mod' || projectType === 'shader');
  const totalPages = Math.ceil(totalHits / LIMIT);
  const currentPage = Math.floor(offset / LIMIT) + 1;

  return (
    <motion.div 
      className="flex flex-col h-full text-content-primary relative max-w-6xl mx-auto space-y-6"
      variants={fadeIn}
      initial="hidden"
      animate="visible"
    >
      {/* Page Header */}
      <div className="page-header">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-content-primary">
              {t('discover.title')}
            </h2>
            <Sparkles {...iconProps('sm')} className={`${iconClass('sm')} text-primary animate-pulse`} />
          </div>
          <p className="text-xs text-content-muted mt-0.5 font-medium">
            {t('discover.subtitle')}
          </p>
        </div>

        {/* Active Target Instance Badge */}
        {activeInstance && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-subtle shadow-sm text-xs">
            <Cpu {...iconProps('xs')} className={`${iconClass('xs')} text-primary`} />
            <span className="text-content-muted font-medium">{t('discover.target_instance')}:</span>
            <span className="font-bold text-content-primary">{activeInstance.name}</span>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-primary-subtle text-primary border border-primary-muted uppercase">
              {activeInstance.version} {activeInstance.mod_loader ? `• ${activeInstance.mod_loader}` : '• Vanilla'}
            </span>
          </div>
        )}
      </div>

      {/* Floating Search & Controls Card */}
      <div className="card p-4 space-y-4 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          {/* Target Instance Selector */}
          <div className="flex flex-col gap-1 w-full sm:w-60">
            <label className="text-[11px] font-bold text-content-muted uppercase tracking-wider flex items-center gap-1">
              <span>{t('discover.target_instance')}</span>
            </label>
            <select
              value={selectedInstanceName}
              onChange={e => setSelectedInstanceName(e.target.value)}
              className="input-base text-xs font-semibold"
            >
              {instances.map(inst => (
                <option key={inst.name} value={inst.name}>
                  {inst.name} ({inst.version} {inst.mod_loader ? `- ${inst.mod_loader}` : '- Vanilla'})
                </option>
              ))}
              {instances.length === 0 && <option value="">{t('discover.no_instances')}</option>}
            </select>
          </div>

          {/* Main Search Input */}
          <div className="flex flex-col gap-1 flex-1 min-w-[220px]">
            <label className="text-[11px] font-bold text-content-muted uppercase tracking-wider">
              {t('discover.search_label')}
            </label>
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 w-4 h-4 text-content-muted pointer-events-none" />
              <input
                type="text"
                placeholder={t('discover.search_placeholder')}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearchSubmit()}
                className="input-base pl-10 pr-9 text-xs py-2.5 w-full"
                disabled={isInvalidVanilla}
              />
              {query && (
                <button
                  onClick={() => { setQuery(''); handleSearchSubmit(); }}
                  className="absolute right-3 p-1 rounded-md text-content-muted hover:text-content-primary hover:bg-surface-hover transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Search Button */}
          <div className="flex flex-col justify-end pt-5">
            <button
              onClick={handleSearchSubmit}
              disabled={isInvalidVanilla}
              className="btn-primary h-[38px] px-5 text-xs shadow-glow"
            >
              {t('common.search')}
            </button>
          </div>
        </div>

          {/* Filter Pills and Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle">
          <div className="pill-toggle">
            {[
              { id: 'mod', label: t('discover.mods'), icon: Box },
              { id: 'shader', label: t('discover.shaders'), icon: ImageIcon },
              { id: 'resourcepack', label: t('discover.resources'), icon: Layers },
              { id: 'datapack', label: t('discover.datapacks'), icon: FileJson },
            ].map(pt => {
              const Icon = pt.icon;
              const isActive = projectType === pt.id;
              return (
                <button
                  key={pt.id}
                  onClick={() => setProjectType(pt.id as any)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all duration-fast font-bold text-xs ${
                    isActive ? 'pill-toggle-active shadow-card' : 'pill-toggle-inactive'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{pt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-content-muted" />
            <span className="text-xs font-bold text-content-muted uppercase tracking-wider">{t('discover.sort_by')}:</span>
            <select
              value={indexParam}
              onChange={e => setIndexParam(e.target.value)}
              className="input-base text-xs py-1 h-8 w-44 font-medium"
            >
              <option value="relevance">{t('discover.sort_relevance')}</option>
              <option value="downloads">{t('discover.sort_downloads')}</option>
              <option value="newest">{t('discover.sort_newest')}</option>
              <option value="updated">{t('discover.sort_updated')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Results Container */}
      <div className="flex-1 overflow-y-auto pb-16 custom-scrollbar min-h-[420px]">
        {isInvalidVanilla ? (
          <div className="card p-10 flex flex-col items-center justify-center text-center space-y-4 max-w-lg mx-auto my-12 border-game-danger/30 bg-game-danger/5">
            <div className="w-16 h-16 rounded-2xl bg-game-danger/10 text-game-danger flex items-center justify-center shadow-card">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-content-primary">{t('discover.vanilla_instance_title')}</h3>
              <p className="text-xs text-content-muted mt-1 leading-relaxed">
                {t('discover.vanilla_instance_desc', { instanceName: activeInstance?.name })}
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button 
                onClick={() => setProjectType('resourcepack')}
                className="btn-ghost text-xs border border-border-subtle px-4 py-2"
              >
                {t('discover.view_resourcepacks')}
              </button>
              <button 
                onClick={() => setProjectType('datapack')}
                className="btn-primary text-xs px-4 py-2"
              >
                {t('discover.view_datapacks')}
              </button>
            </div>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs font-mono text-content-muted">{t('discover.searching')}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Results Grid with Stagger */}
            <motion.div 
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
            >
              {results.map(hit => (
                <motion.div
                  key={hit.project_id}
                  variants={staggerItem}
                  onClick={() => openProject(hit)}
                  className="card-interactive p-4 flex flex-col h-48 group relative overflow-hidden"
                >
                  <div className="flex items-start gap-3">
                    {hit.icon_url ? (
                      <img 
                        src={hit.icon_url} 
                        alt={hit.title} 
                        className="w-12 h-12 rounded-xl object-cover bg-surface border border-border-subtle shrink-0 group-hover:scale-105 transition-transform duration-fast shadow-sm" 
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 text-content-muted group-hover:text-primary transition-colors shadow-sm">
                        <Box className="w-6 h-6" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-content-primary text-sm truncate group-hover:text-primary transition-colors duration-fast">
                        {hit.title}
                      </h3>
                      <p className="text-[11px] text-content-muted truncate mt-0.5">
                        {t('common.by')} <span className="text-content-secondary font-medium">{hit.author}</span>
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-content-secondary mt-3 line-clamp-2 leading-relaxed flex-1">
                    {hit.description}
                  </p>

                  <div className="flex items-center gap-2 mt-auto pt-3 text-xs text-content-muted border-t border-border-subtle">
                    <Download className="w-3.5 h-3.5 text-content-muted" />
                    <span className="font-mono text-[11px]">{hit.downloads.toLocaleString()}</span>
                    
                    <div className="ml-auto flex gap-2 items-center">
                      {isInstalled(hit) ? (
                        <div 
                          onClick={e => e.stopPropagation()}
                          className="text-game-success bg-game-success/15 border border-game-success/30 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-default uppercase tracking-wider shadow-sm" 
                        >
                          <Check className="w-3 h-3" /> {t('common.installed')}
                        </div>
                      ) : downloadingProjects.has(hit.project_id) ? (
                        <div 
                          onClick={e => e.stopPropagation()}
                          className="text-primary bg-primary-subtle border border-primary-muted px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-default uppercase tracking-wider" 
                        >
                          <Loader2 className="w-3 h-3 animate-spin" /> {t('common.downloading')}
                        </div>
                      ) : (
                        <button 
                          onClick={(e) => quickInstall(e, hit)}
                          className="btn-primary px-3 py-1 text-[10px] uppercase tracking-wide gap-1 shadow-sm h-auto font-extrabold"
                        >
                          <Download className="w-3 h-3" /> {t('common.install')}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}

              {results.length === 0 && !loading && (
                <div className="col-span-full text-center py-16 text-content-muted text-xs font-mono border border-dashed border-border-subtle rounded-2xl bg-surface-base">
                  {t('discover.no_results')}
                </div>
              )}
            </motion.div>

            {/* Pagination Controls */}
            {results.length > 0 && totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 py-4 mt-2">
                <button
                  onClick={() => {
                    const newOffset = Math.max(0, offset - LIMIT);
                    setOffset(newOffset);
                    searchModrinth(newOffset);
                  }}
                  disabled={offset === 0}
                  className="btn-ghost border border-border-subtle px-4 py-2 text-xs"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
                <div className="text-content-muted text-xs font-medium">
                  Página <span className="text-content-primary font-bold">{currentPage}</span> de {totalPages}
                </div>
                <button
                  onClick={() => {
                    const newOffset = offset + LIMIT;
                    setOffset(newOffset);
                    searchModrinth(newOffset);
                  }}
                  disabled={offset + LIMIT >= totalHits}
                  className="btn-ghost border border-border-subtle px-4 py-2 text-xs"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Project Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div 
            className="overlay-backdrop select-none"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <motion.div 
              className="modal-panel w-full max-w-3xl max-h-[85vh] rounded-3xl flex flex-col relative overflow-hidden"
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-border-subtle flex items-start gap-4 relative bg-surface-elevated rounded-t-3xl">
                <button 
                  onClick={closeModal} 
                  className="absolute top-4 right-4 p-2 rounded-xl text-content-muted hover:bg-surface-hover hover:text-content-primary transition-colors duration-fast"
                >
                  <X className="w-5 h-5" />
                </button>
                {selectedProject.icon_url ? (
                  <img src={selectedProject.icon_url} alt={selectedProject.title} className="w-20 h-20 rounded-2xl object-cover bg-surface border border-border-subtle shadow-card" />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 shadow-card text-content-muted">
                    <Box className="w-10 h-10" />
                  </div>
                )}
                <div className="flex-1 mt-1 pr-8">
                  <h2 className="text-2xl font-extrabold text-content-primary tracking-tight">{selectedProject.title}</h2>
                  <p className="text-primary font-bold text-xs uppercase tracking-wider mt-0.5">por {selectedProject.author}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {selectedProject.display_categories?.map(c => (
                      <span key={c} className="bg-surface border border-border-subtle px-2.5 py-1 rounded-lg text-[10px] font-bold text-content-secondary capitalize tracking-wide flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5 text-primary" />
                        {c}
                      </span>
                    ))}
                    <span className="bg-surface border border-border-subtle px-2.5 py-1 rounded-lg text-[10px] font-bold text-content-secondary tracking-wide flex items-center gap-1 font-mono">
                      <Download className="w-3 h-3 text-content-muted" />
                      {selectedProject.downloads.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Modal Content Body */}
              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 custom-scrollbar bg-surface-base rounded-b-3xl">
                <p className="text-content-secondary leading-relaxed text-xs">
                  {selectedProject.description}
                </p>

                {/* Dynamic Dependencies Section */}
                {loadingDependencies ? (
                  <div className="p-4 bg-surface rounded-2xl border border-border-subtle flex items-center gap-3 text-xs text-content-muted">
                    <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                    <span>Verificando dependencias en Modrinth...</span>
                  </div>
                ) : dependencyProjects.length > 0 ? (
                  <div className="card p-4 space-y-3 bg-primary-subtle/30 border-primary-muted shadow-sm">
                    <div className="flex items-center gap-2 text-primary font-bold text-xs">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Dependencias detectadas para este mod ({dependencyProjects.length}):</span>
                    </div>
                    <div className="space-y-2">
                      {dependencyProjects.map(({ proj, type }) => {
                        const isDepInstalled = installedContent.some(c => 
                          c.name.toLowerCase().includes(proj.slug.toLowerCase()) || 
                          c.name.toLowerCase().includes(proj.title.toLowerCase().replace(/ /g, '-'))
                        ) || sessionInstalled.has(proj.id);

                        return (
                          <div key={proj.id} className="flex items-center justify-between bg-surface-elevated p-3 rounded-xl border border-border-subtle text-xs">
                            <div className="flex items-start gap-3 min-w-0">
                              {proj.icon_url ? (
                                <img src={proj.icon_url} alt={proj.title} className="w-8 h-8 rounded-lg object-cover bg-surface border border-border-subtle shrink-0 shadow-sm" />
                              ) : (
                                <div className="w-8 h-8 rounded-lg bg-surface border border-border-subtle flex items-center justify-center shrink-0 text-content-muted">
                                  <Box className="w-4 h-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <span className="font-bold text-content-primary truncate block text-xs">{proj.title}</span>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded border ${
                                    type === 'required' 
                                      ? 'bg-game-danger/10 text-game-danger border-game-danger/20' 
                                      : 'bg-surface text-content-muted border-border-subtle'
                                  }`}>
                                    {type === 'required' ? 'Requerido' : 'Opcional'}
                                  </span>
                                  <span className="text-[10px] text-content-muted truncate hidden sm:inline">{proj.description}</span>
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 ml-3">
                              {isDepInstalled ? (
                                <span className="text-[10px] font-bold text-game-success bg-game-success/15 border border-game-success/30 px-2.5 py-1 rounded-lg flex items-center gap-1 uppercase tracking-wider">
                                  <Check className="w-3 h-3" /> Instalado
                                </span>
                              ) : (
                                <button
                                  onClick={() => {
                                    openProject({
                                      project_id: proj.id,
                                      slug: proj.slug,
                                      title: proj.title,
                                      description: proj.description,
                                      client_side: proj.client_side,
                                      server_side: proj.server_side,
                                      project_type: proj.project_type,
                                      downloads: proj.downloads,
                                      icon_url: proj.icon_url,
                                      author: '',
                                      license: ''
                                    });
                                  }}
                                  className="btn-primary text-[10px] px-3 py-1 uppercase tracking-wider h-auto"
                                >
                                  Ver Mod
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 bg-game-success/10 border border-game-success/20 rounded-2xl flex items-center gap-2.5 text-xs text-game-success shadow-sm">
                    <Check className="w-4 h-4 shrink-0" />
                    <span className="font-bold">{t('discover.no_req_dependencies')}</span>
                  </div>
                )}

                {/* Installation Options */}
                <div className="card p-5 flex flex-col gap-5">
                  <div className="flex items-center justify-between border-b border-border-subtle pb-4">
                    <h3 className="font-bold text-content-primary text-sm tracking-tight">{t('discover.install_options')}</h3>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-primary bg-primary-subtle px-3 py-1.5 rounded-lg border border-primary-muted uppercase tracking-wider">
                       <Info className="w-3.5 h-3.5" />
                       {t('discover.target_instance')}: {selectedInstanceName}
                    </div>
                  </div>

                  {projectType === 'datapack' && selectedInstanceName && (
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-bold text-content-muted uppercase tracking-wider">Target World</label>
                      <select
                        value={selectedWorld}
                        onChange={e => setSelectedWorld(e.target.value)}
                        className="input-base text-xs"
                      >
                        <option value="">Select a world...</option>
                        {worlds.map(w => (
                          <option key={w.name} value={w.name}>{w.name}</option>
                        ))}
                      </select>
                      {worlds.length === 0 && <p className="text-xs text-game-danger font-medium mt-1">No worlds generated in this instance yet.</p>}
                    </div>
                  )}

                  {/* Versions Catalog */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-content-muted uppercase tracking-wider">{t('discover.version_to_install')}</label>
                    {!projectDetails ? (
                      <div className="h-12 bg-surface animate-pulse rounded-xl border border-border-subtle"></div>
                    ) : projectVersions.length === 0 ? (
                      <div className="px-4 py-3 bg-game-danger/10 text-game-danger border border-game-danger/20 rounded-xl text-xs font-medium">
                        {projectType === 'shader' 
                          ? 'No hay versiones disponibles para este shader.'
                          : `No hay versiones compatibles con ${selectedInstanceName} (${activeInstance?.version} - ${activeInstance?.mod_loader || 'Vanilla'}).`
                        }
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                        {projectVersions.map((v, i) => {
                          const primaryFile = v.files.find(f => f.primary) || v.files[0];
                          const isVersionInstalled = installedContent.some(c => c.name === primaryFile.filename) || sessionInstalled.has(v.id);

                          return (
                            <div key={v.id} className="flex items-center justify-between bg-surface border border-border-subtle rounded-xl p-3.5 group hover:border-primary/40 transition-all">
                              <div className="min-w-0 mr-4">
                                <p className="text-xs font-bold text-content-primary truncate group-hover:text-primary transition-colors">{v.name}</p>
                                <div className="flex gap-2 mt-1.5 text-[10px] uppercase font-bold text-content-muted tracking-wider">
                                  <span className="font-mono">{v.version_number}</span>
                                  {i === 0 && <span className="bg-primary text-primary-foreground px-1.5 rounded">Latest</span>}
                                </div>
                              </div>
                              {isVersionInstalled ? (
                                <div className="bg-game-success/15 text-game-success border border-game-success/30 px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-default uppercase tracking-wider shadow-sm">
                                  <Check className="w-3.5 h-3.5" /> Instalado
                                </div>
                              ) : (
                                <button
                                  onClick={() => handleInstall(v.id)}
                                  disabled={installing || !selectedInstanceName || (projectType === 'datapack' && !selectedWorld)}
                                  className="btn-primary px-4 py-1.5 text-xs h-auto min-w-[90px]"
                                >
                                  Instalar
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  
                  {installSuccess && (
                    <div className="px-4 py-3 bg-game-success/10 text-game-success border border-game-success/20 rounded-xl text-xs font-bold mt-2 flex items-center justify-between shadow-sm">
                      <span>¡Instalado correctamente!</span>
                      <button onClick={closeModal} className="text-game-success underline text-xs font-medium hover:text-content-primary transition-colors">Cerrar</button>
                    </div>
                  )}
                  
                  {installError && (
                    <div className="px-4 py-3 bg-game-danger/10 text-game-danger border border-game-danger/20 rounded-xl text-xs font-bold mt-2 shadow-sm flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Error: {installError}</span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
