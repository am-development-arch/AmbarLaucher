# 💎 Ámbar Launcher

[![Version](https://img.shields.io/badge/version-3.0.0-amber.svg)](https://github.com/am-development-arch/AmbarLaucher)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Framework](https://img.shields.io/badge/Tauri-2.0-orange.svg)](https://tauri.app)
[![Language](https://img.shields.io/badge/Rust-1.80+-blue.svg)](https://www.rust-lang.org/)

**Ámbar Launcher** is a modern, high-performance, open-source Minecraft Java Edition vanilla launcher engineered for Windows 10/11. Designed with a security-first architecture, Ámbar provides players with absolute privacy, isolated instance management, automatic runtime resolution, and a refined dark interface.

---

## 🔐 Security & Privacy Architecture

Ámbar Launcher is built from the ground up to ensure complete transparency, user security, and zero exposure of sensitive user credentials.

### 1. Official Microsoft OAuth 2.0 Authentication
- **Direct Authentication**: Authenticates directly with Microsoft & Mojang servers using the official Microsoft Authentication Scheme (`OAuth 2.0 Device Code Flow` → `Xbox Live` → `XSTS` → `Minecraft Services`).
- **Zero Third-Party Servers**: Your credentials, passwords, and tokens never touch any external server or telemetry service.
- **Official App Registration**: Registered and allowlisted by Mojang Enforcement for official API access.

### 2. Encrypted Token Storage (Tauri Stronghold)
- **Zero Plaintext Credentials**: OAuth refresh tokens, access tokens, and profile identifiers are encrypted locally using **Tauri Stronghold** (`AES-256-GCM` authenticated encryption).
- **Session Protection**: No plain JSON or `localStorage` credential persistence. Tokens remain safe from unauthorized access on your machine.

### 3. Isolated Instance Sandbox
- **Zero File Corruption**: Every instance operates in its own dedicated, isolated `.minecraft` directory.
- **Cross-Version Isolation**: Game saves, resource packs, options, and mods never interfere across versions.

### 4. Verified File Integrity & SHA1 Checks
- **Mandatory Hash Verification**: Every game asset, library, and client binary downloaded from Mojang's official servers is verified against its cryptographic **SHA-1 checksum**.
- **Self-Healing Downloads**: Corrupted or incomplete files are automatically deleted and re-downloaded via exponential backoff retries.

---

## ⚡ Technical Highlights & Architecture

Built with **Tauri 2.0 (Rust Core)** and **React 18 + TypeScript + Tailwind CSS**, Ámbar Launcher delivers native desktop performance with minimal memory consumption.

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Backend Engine** | Rust 2021 (Tauri 2.0) | High-concurrency async runtime powered by Tokio & Reqwest |
| **Frontend UI** | React 18 + TypeScript | Strict-mode UI with Framer Motion animations & Zustand state management |
| **Design System** | Custom Dark Stitch Aesthetic | Curated warm dark theme with high-contrast amber accents |
| **Secure Vault** | Tauri Stronghold | Encrypted local vault for session persistence |
| **Java Manager** | Adoptium OpenJDK API | Automatic Java 8, 16, 17, and 21 runtime resolution |

### 🛠️ Key Technical Features

- **Automatic Adoptium Java Runtime Resolver**:
  - Automatically detects the exact Java JDK required for any Minecraft version:
    - Minecraft < 1.17 ➔ **Adoptium JDK 8**
    - Minecraft 1.17 ➔ **Adoptium JDK 16**
    - Minecraft 1.18 – 1.20.4 ➔ **Adoptium JDK 17**
    - Minecraft ≥ 1.20.5 ➔ **Adoptium JDK 21**
  - Downloads, verifies, and extracts OpenJDK binaries automatically without manual user setup.

- **High-Throughput Concurrent Downloader**:
  - Multi-threaded download engine with semaphore-based rate limiting (`tokio::sync::Semaphore`).
  - Real-time event streaming (`ambar:download:progress`) emitting exact byte counts, speed, and file progress.

- **Live Game Console & Log Streaming**:
  - Real-time stdout/stderr log parsing with dual UTF-8 / CP1252 encoding fallback.
  - Interactive log level filtering (`INFO`, `WARN`, `ERROR`), search filtering, copy-to-clipboard, and live auto-scroll.

- **Process Lifecycle Control**:
  - Direct child process tracking (`taskkill` integration on Windows) allowing clean, instantaneous game process termination directly from the UI.

---

## 📁 Runtime Storage Directory

All application data is isolated within standard OS application data directories (`%APPDATA%\AmbarLauncher`):

```text
%APPDATA%/AmbarLauncher/
├── accounts.slb                   # Encrypted Stronghold Vault (OAuth Credentials)
├── settings.json                  # Global Configuration
├── logs/                          # Daily Rotated Launcher Logs
├── java/                          # Downloaded Adoptium OpenJDK Runtimes
│   ├── jdk-8/
│   ├── jdk-16/
│   ├── jdk-17/
│   └── jdk-21/
├── versions/                      # Official Mojang Version Jars & Shared Natives
│   └── <version>/
├── libraries/                     # Mojang Verified Libraries
├── assets/                        # Shared Minecraft Asset Index & Hash Objects
└── instances/                     # Isolated User Game Directories
    └── <instance_name>/
        ├── instance.json          # Instance Configuration
        └── .minecraft/            # Dedicated Isolated Minecraft Directory
```

---

## 📄 License & Disclaimer

- **License**: Released under the [MIT License](LICENSE).
- **Disclaimer**: Ámbar Launcher is an independent open-source project and is not affiliated with, endorsed by, or associated with **Mojang Studios** or **Microsoft Corporation**. Minecraft is a registered trademark of Mojang Synergies AB.

---

<p align="center">
  Crafted with ❤️ and 🦀 <b>Rust</b>
</p>
