import { useEffect, useState } from 'react';
import { TitleBar } from './components/layout/TitleBar';
import { Sidebar } from './components/layout/Sidebar';
import { FooterBar } from './components/layout/FooterBar';
import { InstancesPage } from './pages/InstancesPage';
import { ConsolePage } from './pages/ConsolePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { SettingsPage } from './pages/SettingsPage';
import { DeviceCodeModal } from './components/auth/DeviceCodeModal';
import { AccountSelector } from './components/auth/AccountSelector';
import { useSettingsStore } from './stores/useSettingsStore';
import { useAuthStore } from './stores/useAuthStore';
import { useDownloadStore } from './stores/useDownloadStore';
import { useGameLogs } from './hooks/useGameLogs';

export function App() {
  const [activeTab, setActiveTab] = useState<'instances' | 'console' | 'settings' | 'discover'>('instances');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAccountSelector, setShowAccountSelector] = useState(false);

  const { fetchSettings } = useSettingsStore();
  const { fetchAccounts, activeAccount } = useAuthStore();
  const { listenToEvents } = useDownloadStore();

  // Escuchar eventos en vivo del juego y descargas
  useGameLogs();

  useEffect(() => {
    fetchSettings();
    fetchAccounts();
    const unlistenDownload = listenToEvents();
    return () => {
      unlistenDownload();
    };
  }, [fetchSettings, fetchAccounts, listenToEvents]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-surface-base text-content-primary font-sans antialiased select-none">
      {/* Dark Custom TitleBar matching Stitch */}
      <TitleBar />

      <div className="flex flex-1 h-[calc(100vh-2rem)] w-full overflow-hidden">
        {/* Sidebar navigation */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          activeAccountName={activeAccount?.username}
          onOpenAuth={() => setShowAccountSelector(!showAccountSelector)}
        />

        {/* Main Content Container */}
        <div className="flex-1 flex flex-col h-full overflow-hidden relative">
          {/* Account Selector Dropdown Overlay */}
          {showAccountSelector && (
            <div className="absolute bottom-16 left-4 z-40">
              <AccountSelector
                onClose={() => setShowAccountSelector(false)}
                onAddNewAccount={() => setShowAuthModal(true)}
              />
            </div>
          )}

          {/* Page Content */}
          <main className="flex-1 overflow-y-auto p-6">
            {activeTab === 'instances' && <InstancesPage onOpenAuthModal={() => setShowAuthModal(true)} />}
            {activeTab === 'discover' && <DiscoverPage />}
            {activeTab === 'console' && <ConsolePage />}
            {activeTab === 'settings' && <SettingsPage />}
          </main>

          {/* Footer Bar */}
          <FooterBar
            onOpenConsole={() => setActiveTab('console')}
          />
        </div>
      </div>

      {/* Auth Device Code Modal */}
      {showAuthModal && <DeviceCodeModal onClose={() => setShowAuthModal(false)} />}
    </div>
  );
}

export default App;
