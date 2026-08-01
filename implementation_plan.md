# Plan de Implementación - Ámbar Launcher v2.0

Ámbar Launcher evoluciona para integrar un **Administrador de Contenido Modrinth (Phase 3)** manteniendo aislamiento de instancias y soporte para Forge/Fabric/NeoForge/Vanilla.

---

## Estado Actual de las Fases

### ✅ Fase 1: Corrección de Aislamiento de Instancias y Estabilidad de Proceso
- **Status**: COMPLETADA
- Directorio de trabajo `.current_dir(&game_dir)` asignado en el proceso Java.
- Archivo `.taurignore` configurado para evitar reinicios por file watcher durante escritura de logs.

### ✅ Fase 2: Motor de Mod Loaders Fiel a las Especificaciones Oficiales de Mojang y Prism Launcher
- **Status**: COMPLETADA
- Eliminación total de heurísticas y reglas `if` por versión.
- Implementado sistema de **fusiones de perfiles `version.json` (herencia de perfiles `inheritsFrom`)** y resolución exacta de dependencias Maven (`group:artifact`).
- El orden del Classpath respeta el estándar oficial:
  1. JAR del Cliente Vanilla.
  2. Librerías del perfil hijo (Mod Loader: Forge, Fabric, NeoForge).
  3. Librerías del perfil padre (Vanilla Mojang), omitiendo únicamente sustituciones de artefactos exactas declaradas por el Loader.
- Integrado **Sistema de Diagnóstico**: Antes de cada lanzamiento se imprime el reporte completo del entorno:
  - Instancia, Versión de MC, Mod Loader, JDK Java, Main Class, Total de entradas del Classpath y lista ordenada de dependencias.

---

## 🔮 Fase 3: Gestor de Contenido Modrinth (Mods, Shaders, Texture Packs, Datapacks)

### Objetivos
1. Permitir buscar e instalar Mods, Shaders, Texture Packs y Datapacks directamente desde la app utilizando la API oficial de Modrinth (`https://api.modrinth.com/v2`).
2. Filtrar automáticamente por la versión de Minecraft de la instancia activa y por el Mod Loader (Forge, Fabric, NeoForge).
3. Permitir activar, desactivar o eliminar contenidos de cada instancia sin tocar las carpetas manualmente.

### Componentes a Crear/Modificar
- `src/components/modrinth/ContentExplorer.tsx` [NEW]: UI de exploración con pestañas (Mods, Shaders, Resource Packs, Datapacks), barra de búsqueda y filtros.
- `src/components/modrinth/InstalledContentManager.tsx` [NEW]: UI para gestionar archivos instalados en la instancia activa (`/mods`, `/shaderpacks`, `/resourcepacks`).
- `src-tauri/src/modrinth/mod.rs` [NEW]: Comandos Tauri para interactuar con Modrinth API v2 y descargar archivos verificando hashes SHA1/SHA512.

---

## Plan de Verificación de la Fase 3

### Pruebas Automatizadas
- `cargo check` para validar sintaxis de comandos Rust.
- `npm run build` para validar empaquetado de TypeScript/React.

### Pruebas Manuales
- Exploración de mods para versión 1.20.1 Fabric.
- Instalación de un mod con dependencias automáticas.
- Desactivación de un mod instalado desde la interfaz de la instancia.
