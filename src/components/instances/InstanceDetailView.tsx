import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';

import { 
  ArrowLeft, Play, Square, Loader2, Plus, Search, Trash2, 
  ToggleLeft, ToggleRight, Folder, Cpu, Layers, Terminal, 
  Globe, Box, Image as ImageIcon, FileJson, Settings2, 
  Sparkles, Download, X, ShieldAlert, Check
} from 'lucide-react';
import { InstanceSummary, ContentItem } from '../../types';
import { ModrinthSearchResponse, ModrinthProjectHit, ModrinthVersion, WorldInfo } from '../../types/modrinth';
import { useGameStore } from '../../stores/useGameStore';
import { useDownloadStore } from '../../stores/useDownloadStore';
import { LiveConsole } from '../console/LiveConsole';
import { InstanceSettingsModal } from './InstanceSettingsModal';
import logoImg from '../../assets/logo.png';
import { iconProps, iconClass } from '../../lib/icons';
import { fadeIn, fadeInUp } from '../../lib/motion';

const KNOWN_NAMES: Record<string, string> = {
  'fabric-api': 'Fabric API',
  'sodium': 'Sodium',
  'iris': 'Iris Shaders',
  'modmenu': 'Mod Menu',
  'lithium': 'Lithium',
  'ferritecore': 'FerriteCore',
  'modernfix': 'ModernFix',
  'immediatelyfast': 'ImmediatelyFast',
  'entityculling': 'Entity Culling',
  'dynamic-fps': 'Dynamic FPS',
  'reeses_sodium_options': "Reese's Sodium Options",
  'cloth-config': 'Cloth Config API',
  'architectury': 'Architectury API',
  'indium': 'Indium',
  'continuity': 'Continuity',
  'zoomify': 'Zoomify',
  'appleskin': 'AppleSkin',
  'optifine': 'OptiFine',
  'jei': 'Just Enough Items (JEI)',
  'rei': 'Roughly Enough Items (REI)',
  'entity_culling': 'Entity Culling',
};

function formatItemMeta(fileName: string) {
  let cleaned = fileName.replace(/\.disabled$/, '').replace(/\.(jar|zip|rar|tar\.gz)$/i, '');

  let version = '';
  const versionMatch = cleaned.match(/[-_]v?(\d+\.\d+(?:\.\d+)?(?:[+-][^\s]+)?)/i);
  if (versionMatch) {
    const rawV = versionMatch[1].split('+')[0].split('-')[0];
    if (rawV.length <= 12) {
      version = `v${rawV}`;
    }
  }

  let baseName = cleaned.split(/[-_]v?\d+\./)[0];
  baseName = baseName.replace(/[-_](fabric|forge|neoforge|mc\d+.*|minecraft.*)$/i, '');

  const lowerClean = baseName.toLowerCase().replace(/[^a-z0-9]/g, '');
  let title = '';

  for (const [key, val] of Object.entries(KNOWN_NAMES)) {
    if (lowerClean.includes(key.replace(/[^a-z0-9]/g, ''))) {
      title = val;
      break;
    }
  }

  if (!title) {
    title = baseName
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();
  }

  return { title, version, rawName: fileName };
}

interface InstanceDetailViewProps {
  instance: InstanceSummary;
  onBack: () => void;
}

export const InstanceDetailView: React.FC<InstanceDetailViewProps> = ({ instance, onBack }) => {
  const { t } = useTranslation();
  const { launchInstance, stopInstance, isGameRunning, isLaunching, launchingInstanceName } = useGameStore();
  const { isDownloading, activeDownload } = useDownloadStore();

  const [activeTab, setActiveTab] = useState<'content' | 'console' | 'worlds' | 'info'>('content');
  const [contentType, setContentType] = useState<'mod' | 'shader' | 'resourcepack' | 'datapack'>('mod');
  
  const [contentList, setContentList] = useState<ContentItem[]>([]);
  const [contentSearch, setContentSearch] = useState('');
  const [loadingContent, setLoadingContent] = useState(false);

  const [installedItemMeta, setInstalledItemMeta] = useState<Record<string, { iconUrl?: string; title?: string; projectId?: string }>>({});

  const [worlds, setWorlds] = useState<WorldInfo[]>([]);
  const [selectedWorldForDatapack, setSelectedWorldForDatapack] = useState<string>('');
  
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showInlineModrinth, setShowInlineModrinth] = useState(false);

  // Inline Modrinth Search state
  const [modrinthQuery, setModrinthQuery] = useState('');
  const [modrinthResults, setModrinthResults] = useState<ModrinthProjectHit[]>([]);
  const [searchingModrinth, setSearchingModrinth] = useState(false);
  const [installingVersionId, setInstallingVersionId] = useState<string | null>(null);

  // Version Picker Modal state
  const [showVersionPickerModal, setShowVersionPickerModal] = useState(false);
  const [selectedChangeModItem, setSelectedChangeModItem] = useState<ContentItem | null>(null);
  const [changeModVersions, setChangeModVersions] = useState<ModrinthVersion[]>([]);
  const [loadingVersionPicker, setLoadingVersionPicker] = useState(false);
  const [changingVersionId, setChangingVersionId] = useState<string | null>(null);

  const isCurrentLaunching = isLaunching && launchingInstanceName === instance.name;
  const isCurrentDownloading = Boolean(isDownloading && activeDownload && (activeDownload.version_id === instance.version || activeDownload.version_id === instance.name));

  // Cargar contenido instalado de la instancia
  const fetchContent = async () => {
    setLoadingContent(true);
    try {
      const items = await invoke<ContentItem[]>('get_instance_content', {
        instanceName: instance.name,
        contentType,
        worldName: contentType === 'datapack' ? selectedWorldForDatapack || null : null,
      });
      setContentList(items);
    } catch (err) {
      console.error("Error al cargar contenido de la instancia:", err);
      setContentList([]);
    } finally {
      setLoadingContent(false);
    }
  };

  // Cargar mundos de la instancia
  const fetchWorlds = async () => {
    try {
      const wList = await invoke<WorldInfo[]>('get_instance_worlds', { instanceName: instance.name });
      setWorlds(wList);
      if (wList.length > 0 && !selectedWorldForDatapack) {
        setSelectedWorldForDatapack(wList[0].name);
      }
    } catch (err) {
      console.error("Error al obtener mundos:", err);
    }
  };

  useEffect(() => {
    fetchContent();
  }, [instance.name, contentType, selectedWorldForDatapack]);

  useEffect(() => {
    fetchWorlds();
  }, [instance.name]);

  // Cargar metadatos e iconos oficiales desde Modrinth para los elementos instalados
  useEffect(() => {
    if (contentList.length === 0) return;

    contentList.forEach(async (item) => {
      if (installedItemMeta[item.name]?.iconUrl) return;

      const { title } = formatItemMeta(item.name);
      try {
        const res = await invoke<ModrinthSearchResponse>('modrinth_search', {
          query: title,
          projectType: contentType,
          gameVersion: contentType === 'shader' ? null : instance.version,
          loader: contentType === 'shader' ? null : (instance.mod_loader || null),
          limit: 1,
          offset: 0,
          index: 'relevance',
        });

        if (res.hits.length > 0) {
          setInstalledItemMeta((prev) => ({
            ...prev,
            [item.name]: {
              iconUrl: res.hits[0].icon_url,
              title: res.hits[0].title,
              projectId: res.hits[0].project_id,
            },
          }));
        }
      } catch (e) {
        // Ignorar errores de red en segundo plano
      }
    });
  }, [contentList, contentType, instance.version, instance.mod_loader]);

  // Alternar habilitado/deshabilitado de contenido
  const handleToggleContent = async (item: ContentItem) => {
    try {
      await invoke('toggle_instance_content', {
        instanceName: instance.name,
        contentType,
        fileName: item.name,
        enable: !item.enabled,
        worldName: contentType === 'datapack' ? selectedWorldForDatapack || null : null,
      });
      fetchContent();
    } catch (err) {
      alert("Error al cambiar estado del archivo: " + String(err));
    }
  };

  // Eliminar contenido
  const handleDeleteContent = async (item: ContentItem) => {
    if (!confirm(`¿Eliminar ${item.name} de esta instancia?`)) return;
    try {
      await invoke('delete_instance_content', {
        instanceName: instance.name,
        contentType,
        fileName: item.name,
        worldName: contentType === 'datapack' ? selectedWorldForDatapack || null : null,
      });
      fetchContent();
    } catch (err) {
      alert("Error al eliminar archivo: " + String(err));
    }
  };

  // Abrir carpeta de la instancia
  const handleOpenFolder = async () => {
    try {
      await invoke('open_instance_folder', { name: instance.name });
    } catch (e) {
      console.error(e);
      alert("Error al abrir la carpeta: " + String(e));
    }
  };

  // Búsqueda inline de Modrinth para esta instancia específica
  const handleSearchModrinthInline = async () => {
    if (!modrinthQuery.trim()) return;
    setSearchingModrinth(true);
    try {
      const res = await invoke<ModrinthSearchResponse>('modrinth_search', {
        query: modrinthQuery,
        projectType: contentType,
        gameVersion: contentType === 'shader' ? null : instance.version,
        loader: contentType === 'shader' ? null : (instance.mod_loader || null),
        limit: 12,
        offset: 0,
        index: 'relevance',
      });
      setModrinthResults(res.hits);
    } catch (e) {
      console.error(e);
      setModrinthResults([]);
    } finally {
      setSearchingModrinth(false);
    }
  };

  const handleInstallModrinthProject = async (hit: ModrinthProjectHit) => {
    setInstallingVersionId(hit.project_id);
    try {
      const versions = await invoke<ModrinthVersion[]>('modrinth_get_versions', {
        projectId: hit.project_id,
        gameVersion: contentType === 'shader' ? null : instance.version,
        loader: contentType === 'shader' ? null : (instance.mod_loader || null),
      });

      if (versions.length > 0) {
        await invoke('modrinth_install_version', {
          versionId: versions[0].id,
          instanceName: instance.name,
          projectType: contentType,
          worldName: contentType === 'datapack' ? selectedWorldForDatapack || null : null,
        });
        alert(`¡${hit.title} instalado correctamente!`);
        fetchContent();
      } else {
        alert(`No hay versiones compatibles para ${instance.version}`);
      }
    } catch (err: any) {
      alert("Error instalando: " + String(err));
    } finally {
      setInstallingVersionId(null);
    }
  };

  // Abrir selector de versiones para cambiar la versión de un mod ya instalado
  const handleOpenVersionPicker = async (item: ContentItem) => {
    const meta = installedItemMeta[item.name];
    const formatted = formatItemMeta(item.name);
    const searchTitle = meta?.title || formatted.title;

    setSelectedChangeModItem(item);
    setLoadingVersionPicker(true);
    setShowVersionPickerModal(true);

    try {
      let projectId = meta?.projectId;
      if (!projectId) {
        const res = await invoke<ModrinthSearchResponse>('modrinth_search', {
          query: searchTitle,
          projectType: contentType,
          gameVersion: contentType === 'shader' ? null : instance.version,
          loader: contentType === 'shader' ? null : (instance.mod_loader || null),
          limit: 1,
          offset: 0,
          index: 'relevance',
        });
        if (res.hits.length > 0) {
          projectId = res.hits[0].project_id;
        }
      }

      if (projectId) {
        const versions = await invoke<ModrinthVersion[]>('modrinth_get_versions', {
          projectId,
          gameVersion: contentType === 'shader' ? null : instance.version,
          loader: contentType === 'shader' ? null : (instance.mod_loader || null),
        });
        setChangeModVersions(versions);
      } else {
        setChangeModVersions([]);
      }
    } catch (err) {
      console.error("Error al buscar versiones:", err);
      setChangeModVersions([]);
    } finally {
      setLoadingVersionPicker(false);
    }
  };

  const handleChangeToVersion = async (targetVersion: ModrinthVersion) => {
    if (!selectedChangeModItem) return;
    setChangingVersionId(targetVersion.id);

    try {
      // 1. Eliminar archivo de la versión anterior para no duplicar
      await invoke('delete_instance_content', {
        instanceName: instance.name,
        contentType,
        fileName: selectedChangeModItem.name,
        worldName: contentType === 'datapack' ? selectedWorldForDatapack || null : null,
      });

      // 2. Instalar la nueva versión seleccionada
      await invoke('modrinth_install_version', {
        versionId: targetVersion.id,
        instanceName: instance.name,
        projectType: contentType,
        worldName: contentType === 'datapack' ? selectedWorldForDatapack || null : null,
      });

      setShowVersionPickerModal(false);
      setSelectedChangeModItem(null);
      fetchContent();
    } catch (err) {
      alert("Error al cambiar versión: " + String(err));
    } finally {
      setChangingVersionId(null);
    }
  };

  const filteredContent = contentList.filter(c => 
    c.name.toLowerCase().includes(contentSearch.toLowerCase())
  );

  const formatSize = (bytes: number) => {
    if (!bytes) return '0 KB';
    const mb = bytes / (1024 * 1024);
    if (mb < 1) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${mb.toFixed(1)} MB`;
  };

  const formatTimePlayed = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = (seconds / 3600).toFixed(1);
    return `${hours}h`;
  };

  const isVanilla = !instance.mod_loader;
  const isInvalidVanillaType = isVanilla && (contentType === 'mod' || contentType === 'shader');
  const instanceAny = instance as any;

  return (
    <motion.div 
      className="space-y-6 max-w-6xl mx-auto pb-12"
      variants={fadeIn}
      initial="hidden"
      animate="visible"
    >
      {/* Header with Back button & Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border-subtle">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={onBack}
            className="p-2.5 rounded-2xl bg-surface-elevated hover:bg-surface-hover border border-border-subtle text-content-muted hover:text-content-primary transition-colors duration-fast shrink-0 shadow-card"
            title={t('detail.back')}
          >
            <ArrowLeft {...iconProps('md')} className={iconClass('md')} />
          </button>

          <div className="flex items-center gap-3.5 min-w-0">
            <img 
              src={logoImg} 
              alt={instance.name} 
              className="w-12 h-12 rounded-2xl object-contain bg-surface border border-border-subtle p-1.5 shrink-0 shadow-glow" 
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-extrabold text-content-primary truncate tracking-tight">
                  {instance.name}
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-primary-subtle text-primary border border-primary-muted uppercase tracking-wider">
                  {instance.version} {instance.mod_loader ? `• ${instance.mod_loader}` : '• Vanilla'}
                </span>
              </div>
              <p className="text-xs text-content-muted font-medium mt-0.5 truncate">
                {t('detail.time_played')}: <span className="font-mono text-content-secondary font-bold">{formatTimePlayed(instance.total_time_played_seconds || 0)}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleOpenFolder}
            className="btn-ghost p-2.5 border border-border-subtle rounded-xl"
            title={t('detail.open_folder')}
          >
            <Folder {...iconProps('sm')} className={iconClass('sm')} />
          </button>

          {/* Play / Stop Button */}
          {isGameRunning ? (
            <button
              onClick={() => stopInstance(instance.name)}
              className="px-5 py-2.5 bg-game-danger hover:bg-game-danger/90 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-card transition-colors duration-fast"
            >
              <Square {...iconProps('sm')} className={iconClass('sm')} />
              <span>{t('common.stop')}</span>
            </button>
          ) : (
            <button
              onClick={() => launchInstance(instance.name)}
              disabled={isCurrentLaunching || isCurrentDownloading}
              className="btn-primary px-6 py-2.5 text-xs shadow-glow disabled:opacity-50"
            >
              {isCurrentLaunching ? (
                <>
                  <Loader2 {...iconProps('sm')} className={`${iconClass('sm')} animate-spin`} />
                  <span>{t('common.launching')}</span>
                </>
              ) : (
                <>
                  <Play {...iconProps('sm')} className={iconClass('sm')} />
                  <span>{t('common.play')}</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={() => setShowSettingsModal(true)}
            className="btn-ghost p-2.5 border border-border-subtle rounded-xl"
            title="Configuración de la instancia"
          >
            <Settings2 {...iconProps('sm')} className={iconClass('sm')} />
          </button>
        </div>
      </div>

      {/* Instance Sub-Navigation Tabs */}
      <div className="flex gap-6 border-b border-border-subtle pb-2 overflow-x-auto custom-scrollbar">
        {(
          [
            { id: 'content', label: 'Contenido Descargado', icon: Box },
            { id: 'console', label: 'Consola en Vivo', icon: Terminal },
            { id: 'worlds', label: 'Mundos (Saves)', icon: Globe },
            { id: 'info', label: 'Información & Hardware', icon: Cpu },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`pb-2.5 text-xs font-bold transition-colors duration-fast relative flex items-center gap-2 ${
                isActive ? 'text-content-primary' : 'text-content-muted hover:text-content-primary'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {isActive && (
                <motion.span
                  layoutId="activeTabInstanceDetail"
                  className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Installed Content Management */}
      {activeTab === 'content' && (
        <div className="space-y-5">
          {/* Header Controls for Content */}
          <div className="flex flex-wrap items-center justify-between gap-4 card p-4">
            <div className="pill-toggle">
              {[
                { id: 'mod', label: 'Mods', icon: Box },
                { id: 'shader', label: 'Shaders', icon: ImageIcon },
                { id: 'resourcepack', label: 'Recursos', icon: Layers },
                { id: 'datapack', label: 'Datapacks', icon: FileJson },
              ].map((pt) => {
                const Icon = pt.icon;
                const isActive = contentType === pt.id;
                return (
                  <button
                    key={pt.id}
                    onClick={() => setContentType(pt.id as any)}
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

            {/* Datapack World Selector if active */}
            {contentType === 'datapack' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-content-muted">Mundo:</span>
                <select
                  value={selectedWorldForDatapack}
                  onChange={(e) => setSelectedWorldForDatapack(e.target.value)}
                  className="input-base text-xs py-1 h-8 w-40"
                >
                  <option value="">Selecciona mundo...</option>
                  {worlds.map((w) => (
                    <option key={w.name} value={w.name}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-3 ml-auto">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-content-muted pointer-events-none" />
                <input
                  type="text"
                  placeholder={`Buscar en ${contentType}s...`}
                  value={contentSearch}
                  onChange={(e) => setContentSearch(e.target.value)}
                  className="input-base pl-8 py-1 text-xs w-48"
                />
              </div>

              <button
                onClick={() => setShowInlineModrinth(true)}
                className="btn-primary text-xs px-3.5 py-1.5 gap-1.5 shadow-glow"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Instalar de Modrinth</span>
              </button>
            </div>
          </div>

          {/* Vanilla Warning Banner */}
          {isInvalidVanillaType && (
            <div className="card p-6 border-game-danger/30 bg-game-danger/5 flex items-start gap-4">
              <ShieldAlert className="w-6 h-6 text-game-danger shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-content-primary">Instancia Vanilla</h4>
                <p className="text-xs text-content-muted mt-1 leading-relaxed">
                  Las instancias Vanilla no tienen un Mod Loader (Fabric/Forge). No pueden cargar {contentType}s. Cambia de pestaña a Recursos o Datapacks para instalar contenido en esta instancia.
                </p>
              </div>
            </div>
          )}

          {/* Content List Table */}
          {!isInvalidVanillaType && (
            <div className="card p-2 space-y-1">
              {loadingContent ? (
                <div className="py-16 text-center text-xs font-mono text-content-muted flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>Cargando archivos instalados...</span>
                </div>
              ) : filteredContent.length > 0 ? (
                filteredContent.map((item) => {
                  const formatted = formatItemMeta(item.name);
                  const meta = installedItemMeta[item.name];
                  const displayTitle = meta?.title || formatted.title;

                  return (
                    <div
                      key={item.name}
                      onClick={() => handleOpenVersionPicker(item)}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-surface border border-border-subtle hover:border-primary/40 transition-all duration-fast group cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {meta?.iconUrl ? (
                          <img
                            src={meta.iconUrl}
                            alt={displayTitle}
                            className="w-10 h-10 rounded-xl object-cover bg-surface-base border border-border-subtle shrink-0 shadow-sm group-hover:scale-105 transition-transform duration-fast"
                          />
                        ) : (
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-border-subtle shadow-sm ${
                            item.enabled ? 'bg-primary-subtle border-primary-muted text-primary' : 'bg-surface-base text-content-muted'
                          }`}>
                            <Box className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className={`text-xs font-bold truncate group-hover:text-primary transition-colors ${item.enabled ? 'text-content-primary' : 'text-content-muted line-through'}`}>
                              {displayTitle}
                            </p>
                            {formatted.version && (
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-surface-elevated text-primary border border-border-subtle shrink-0">
                                {formatted.version}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-content-muted font-mono">
                            <span className="text-content-secondary font-bold">{formatSize(item.size_bytes)}</span>
                            <span>•</span>
                            <span className="text-primary font-sans font-bold hover:underline">
                              Cambiar versión
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 ml-4" onClick={(e) => e.stopPropagation()}>
                      {/* Toggle Button */}
                      <button
                        onClick={() => handleToggleContent(item)}
                        className="flex items-center gap-1.5 text-xs font-bold transition-colors"
                        title={item.enabled ? 'Deshabilitar este mod' : 'Habilitar este mod'}
                      >
                        {item.enabled ? (
                          <>
                            <ToggleRight className="w-6 h-6 text-primary" />
                            <span className="text-primary text-[11px]">Activo</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-6 h-6 text-content-muted" />
                            <span className="text-content-muted text-[11px]">Deshabilitado</span>
                          </>
                        )}
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={() => handleDeleteContent(item)}
                        className="p-1.5 rounded-lg text-content-muted hover:text-game-danger hover:bg-game-danger/10 transition-colors"
                        title="Eliminar archivo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
              ) : (
                <div className="py-16 text-center text-xs font-mono text-content-muted border border-dashed border-border-subtle rounded-xl">
                  No hay {contentType}s instalados en esta instancia. ¡Haz clic en "+ Instalar de Modrinth" para añadir algunos!
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Live Console */}
      {activeTab === 'console' && (
        <div className="h-[500px]">
          <LiveConsole />
        </div>
      )}

      {/* Tab 3: Worlds (Saves) */}
      {activeTab === 'worlds' && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h3 className="font-bold text-sm text-content-primary">Mundos Generados ({worlds.length})</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {worlds.map((w) => (
              <div key={w.name} className="card p-4 flex items-center justify-between bg-surface border border-border-subtle">
                <div className="flex items-center gap-3 min-w-0">
                  <Globe className="w-8 h-8 p-1.5 rounded-xl bg-primary-subtle text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-content-primary truncate">{w.name}</p>
                    <p className="text-[10px] font-mono text-content-muted truncate mt-0.5">{w.path}</p>
                  </div>
                </div>
              </div>
            ))}

            {worlds.length === 0 && (
              <div className="col-span-full py-12 text-center text-xs font-mono text-content-muted border border-dashed border-border-subtle rounded-xl">
                Aún no hay mundos creados en esta instancia. Entra al juego para generar tu primer mundo.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Info & Hardware Summary */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card p-6 space-y-4">
            <h3 className="font-bold text-sm text-content-primary border-b border-border-subtle pb-3">
              Detalles de Ejecución
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-border-subtle">
                <span className="text-content-muted">Versión Minecraft:</span>
                <span className="font-mono font-bold text-content-primary">{instance.version}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border-subtle">
                <span className="text-content-muted">Mod Loader:</span>
                <span className="font-mono font-bold text-primary">{instance.mod_loader || 'Vanilla'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border-subtle">
                <span className="text-content-muted">Memoria RAM Asignada:</span>
                <span className="font-mono font-bold text-content-primary">{instanceAny.max_memory_mb || 4096} MB</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-content-muted">Resolución Pantalla:</span>
                <span className="font-mono font-bold text-content-primary">{instanceAny.width || 1280} x {instanceAny.height || 720}</span>
              </div>
            </div>
          </div>

          <div className="card p-6 space-y-4">
            <h3 className="font-bold text-sm text-content-primary border-b border-border-subtle pb-3">
              Argumentos JVM Extra
            </h3>
            <div className="p-3 rounded-xl bg-surface border border-border-subtle font-mono text-xs text-content-secondary break-all">
              {instanceAny.extra_jvm_args || '-XX:+UseG1GC -XX:G1HeapRegionSize=32M'}
            </div>
          </div>
        </div>
      )}

      {/* Inline Modrinth Search Drawer Modal */}
      <AnimatePresence>
        {showInlineModrinth && (
          <motion.div
            className="overlay-backdrop select-none"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <motion.div
              className="modal-panel w-full max-w-2xl max-h-[85vh] rounded-3xl p-6 relative flex flex-col"
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <div className="flex items-center justify-between border-b border-border-subtle pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <h3 className="text-base font-bold text-content-primary">
                    Instalar {contentType.toUpperCase()} en {instance.name}
                  </h3>
                </div>
                <button
                  onClick={() => setShowInlineModrinth(false)}
                  className="p-1.5 rounded-xl text-content-muted hover:text-content-primary hover:bg-surface-hover transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Inline Search Bar */}
              <div className="flex items-center gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-content-muted" />
                  <input
                    type="text"
                    placeholder={`Buscar ${contentType}s compatibles...`}
                    value={modrinthQuery}
                    onChange={(e) => setModrinthQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearchModrinthInline()}
                    className="input-base pl-9 text-xs py-2 w-full"
                    autoFocus
                  />
                </div>
                <button
                  onClick={handleSearchModrinthInline}
                  className="btn-primary text-xs px-4 py-2"
                >
                  Buscar
                </button>
              </div>

              {/* Results List */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar min-h-[300px]">
                {searchingModrinth ? (
                  <div className="py-16 text-center text-xs font-mono text-content-muted flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span>Buscando en Modrinth...</span>
                  </div>
                ) : modrinthResults.length > 0 ? (
                  modrinthResults.map((hit) => (
                    <div
                      key={hit.project_id}
                      className="flex items-center justify-between p-3 rounded-xl bg-surface border border-border-subtle hover:border-primary/40 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {hit.icon_url ? (
                          <img src={hit.icon_url} alt={hit.title} className="w-10 h-10 rounded-xl object-cover bg-surface-base shrink-0" />
                        ) : (
                          <Box className="w-10 h-10 p-2 text-content-muted bg-surface-base rounded-xl shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-content-primary truncate">{hit.title}</p>
                          <p className="text-[11px] text-content-muted truncate mt-0.5">{hit.description}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleInstallModrinthProject(hit)}
                        disabled={installingVersionId === hit.project_id}
                        className="btn-primary px-3 py-1.5 text-xs h-auto shrink-0 ml-3"
                      >
                        {installingVersionId === hit.project_id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" />
                            <span>Instalar</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="py-16 text-center text-xs font-mono text-content-muted border border-dashed border-border-subtle rounded-xl">
                    Escribe el nombre de un mod o paquete y presiona Buscar.
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Change Version Modal */}
      <AnimatePresence>
        {showVersionPickerModal && selectedChangeModItem && (
          <motion.div
            className="overlay-backdrop select-none"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <motion.div
              className="modal-panel w-full max-w-xl max-h-[85vh] rounded-3xl p-6 relative flex flex-col"
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border-subtle pb-4 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  {installedItemMeta[selectedChangeModItem.name]?.iconUrl ? (
                    <img
                      src={installedItemMeta[selectedChangeModItem.name].iconUrl}
                      alt="icon"
                      className="w-10 h-10 rounded-xl object-cover bg-surface border border-border-subtle shadow-sm shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary border border-primary-muted flex items-center justify-center shrink-0 shadow-sm">
                      <Box className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-content-primary truncate">
                      Cambiar versión de {installedItemMeta[selectedChangeModItem.name]?.title || formatItemMeta(selectedChangeModItem.name).title}
                    </h3>
                    <p className="text-xs text-content-muted font-medium mt-0.5">
                      Minecraft <span className="font-mono text-content-secondary font-bold">{instance.version}</span> {instance.mod_loader ? `• ${instance.mod_loader}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowVersionPickerModal(false)}
                  className="p-1.5 rounded-xl text-content-muted hover:text-content-primary hover:bg-surface-hover transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Versions List */}
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar min-h-[250px]">
                {loadingVersionPicker ? (
                  <div className="py-16 text-center text-xs font-mono text-content-muted flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    <span>Buscando versiones disponibles en Modrinth...</span>
                  </div>
                ) : changeModVersions.length > 0 ? (
                  changeModVersions.map((v, idx) => {
                    const primaryFile = v.files.find((f) => f.primary) || v.files[0];
                    const isCurrentFile = primaryFile && selectedChangeModItem.name.includes(primaryFile.filename.replace(/\.disabled$/, ''));

                    return (
                      <div
                        key={v.id}
                        className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                          isCurrentFile
                            ? 'bg-primary-subtle/40 border-primary-muted'
                            : 'bg-surface border-border-subtle hover:border-primary/40'
                        }`}
                      >
                        <div className="min-w-0 mr-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-content-primary truncate">{v.name}</span>
                            <span className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded border ${
                              v.version_type === 'release' 
                                ? 'bg-game-success/10 text-game-success border-game-success/20' 
                                : 'bg-primary-subtle text-primary border-primary-muted'
                            }`}>
                              {v.version_type}
                            </span>
                            {idx === 0 && (
                              <span className="text-[9px] font-bold bg-primary text-black px-1.5 rounded">
                                Latest
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-content-muted font-mono">
                            <span>Versión: {v.version_number}</span>
                            {primaryFile && (
                              <>
                                <span>•</span>
                                <span>{formatSize(primaryFile.size)}</span>
                              </>
                            )}
                          </div>
                        </div>

                        {isCurrentFile ? (
                          <span className="text-[10px] font-bold text-game-success bg-game-success/15 border border-game-success/30 px-3 py-1.5 rounded-lg flex items-center gap-1 uppercase tracking-wider shrink-0">
                            <Check className="w-3.5 h-3.5" /> Instalada
                          </span>
                        ) : (
                          <button
                            onClick={() => handleChangeToVersion(v)}
                            disabled={changingVersionId === v.id}
                            className="btn-primary text-xs px-3.5 py-1.5 h-auto shrink-0 gap-1.5 shadow-glow"
                          >
                            {changingVersionId === v.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" />
                                <span>Cambiar a esta</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="py-16 text-center text-xs font-mono text-content-muted border border-dashed border-border-subtle rounded-xl">
                    No se encontraron otras versiones compatibles para {instance.version}.
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instance Settings Modal */}
      {showSettingsModal && (
        <InstanceSettingsModal
          instance={instance}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </motion.div>
  );
};
