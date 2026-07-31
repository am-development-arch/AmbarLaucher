# 🌟 Ambar Launcher v1.0

**Ambar Launcher v1.0** es un launcher de Minecraft Vanilla moderno, fluido, profesional y de alto rendimiento para Windows 10/11, desarrollado con **Tauri 2.0 (Rust Backend)** y **React 18 + TypeScript + Tailwind CSS (Web Frontend)**.

---

## 🏛️ Arquitectura del Sistema

Ambar Launcher está construido bajo una arquitectura modular y segura de cero concesiones:

- **Frontend**: React 18, TypeScript (Strict mode), Tailwind CSS con paleta personalizada Ámbar (`#FFBF00`), Framer Motion (animaciones de página y tarjetas), Zustand (estado global), Lucide Icons y `qrcode.react`.
- **Backend**: Rust 2021 edition con Tauri 2.0. Modularizado en 5 dominios principales:
  - `auth/`: Flujo Microsoft OAuth 2.0 Device Code Flow, Xbox Live, XSTS, Minecraft Services y persisencia en Stronghold.
  - `download/`: Gestor de manifest de Mojang (con caché en memoria), descargas concurrentes (`tokio::sync::Semaphore`), validación estricta de SHA1 con 3 reintentos/backoff exponencial, extracción de natives `.dll` y gestión automática de Java via Adoptium API.
  - `instance/`: CRUD completo de instancias aisladas con estructura `.minecraft` independiente.
  - `launch/`: Motor de lanzamiento con formateo de Classpath de Windows (con comillas y separador `;`), inyección de args JVM/juego y streaming de logs decodificados (UTF-8 con fallback a CP1252).
  - `settings/`: Configuración global persistida en `settings.json` y logging rotativo diario con `tracing-appender`.

---

## 🔒 10 Reglas Absolutas de Desarrollo

1. **Credenciales en Stronghold**: Los tokens (`microsoft_refresh_token`, `mc_access_token`, `xuid`, `uuid`) NUNCA se guardan en localStorage ni JSON plano. Se cifran en `accounts.slb`.
2. **Cero HTTP en Frontend**: Toda interacción con servicios web (Microsoft, Xbox, Mojang, Adoptium) se realiza desde el backend Rust vía `reqwest`.
3. **Java Gestionado por Ambar**:
   - MC < 1.17 ➔ Java 8 (`jdk-8`)
   - MC 1.17 ➔ Java 16 (`jdk-16`)
   - MC 1.18 - 1.20.4 ➔ Java 17 (`jdk-17`)
   - MC >= 1.20.5 ➔ Java 21 (`jdk-21`)
4. **Verificación SHA1 Obligatoria**: Cada archivo descargado se valida contra el checksum oficial de Mojang.
5. **Natives Compartidos**: Extraídos exclusivamente a `versions/<version>/natives/` compartidos entre instancias de esa misma versión.
6. **Classpath de Windows**: Construido entre comillas con separador `;`: `-cp "C:\path\client.jar;C:\path\lib1.jar;..."`.
7. **Encoding de Logs**: Decodificación en tiempo real con intento UTF-8 y fallback a CP1252 para evitar caracteres corruptos.
8. **Eventos Tauri Estandarizados**: Eventos con prefijo `ambar:<dominio>:<accion>` (ej. `ambar:download:progress`, `ambar:game:log`).
9. **Paths Cross-Platform**: Resolución mediante `dirs::data_dir()` (`%APPDATA%/AmbarLauncher/`).
10. **Async Tokio Correcto**: Descargas concurrentes controladas con semáforos sin bloquear el hilo principal de Tauri.

---

## 📂 Estructura Runtime (%APPDATA%/AmbarLauncher/)

```text
%APPDATA%/AmbarLauncher/
├── accounts.slb                   # Almacén cifrado de cuentas (Stronghold)
├── settings.json                  # Ajustes globales
├── logs/
│   └── launcher.2026-07-31.log   # Logs rotativos diarios
├── java/
│   ├── jdk-8/
│   ├── jdk-16/
│   ├── jdk-17/
│   └── jdk-21/                   # Runtimes Java descargados de Adoptium API
├── versions/
│   └── <version>/
│       ├── <version>.jar         # Client jar
│       ├── <version>.json        # Version JSON de Mojang
│       └── natives/              # .dll extraídos
├── libraries/                    # Librerías de Mojang
├── assets/
│   ├── indexes/
│   └── objects/                  # Estructura hash objects/ab/abcdef...
└── instances/
    └── <nombre_instancia>/
        ├── instance.json         # Configuración de la instancia
        ├── .minecraft/           # Directorio aislado del juego
        └── logs/                 # Logs del cliente Minecraft
```

---

## 🛠️ Requisitos de Desarrollo & Build

### Requisitos del Sistema
- **SO**: Windows 10/11 (x64)
- **Rust**: Rustc 1.75+ con Cargo
- **Node.js**: Node 18+ (con `npm`)
- **C++ Build Tools**: Microsoft Visual C++ Build Tools (incluido con Visual Studio / Desktop development with C++)

### Comandos de Compilación y Ejecución

1. **Instalar dependencias del frontend**:
   ```bash
   npm install
   ```

2. **Ejecutar en modo Desarrollo (con HMR y Rust hot-reload)**:
   ```bash
   npm run tauri dev
   ```

3. **Verificar compilación del Frontend (TypeScript & Vite)**:
   ```bash
   npm run build
   ```

4. **Verificar compilación del Backend (Rust)**:
   ```bash
   cd src-tauri
   cargo check
   ```

---

## 👨‍💻 Créditos & Licencia

Desarrollado como solución de grado profesional para la comunidad de Minecraft.
- **Licencia**: MIT
