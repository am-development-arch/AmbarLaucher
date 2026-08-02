import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TitleBar } from './components/layout/TitleBar';
import { Sidebar } from './components/layout/Sidebar';
import { FooterBar } from './components/layout/FooterBar';
import { SplashScreen } from './components/layout/SplashScreen';
import { OnboardingModal } from './components/layout/OnboardingModal';
import { InstancesPage } from './pages/InstancesPage';
import { ConsolePage } from './pages/ConsolePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { SettingsPage } from './pages/SettingsPage';
import { ModpacksPage } from './pages/ModpacksPage';
import { DeviceCodeModal } from './components/auth/DeviceCodeModal';
import { AccountSelector } from './components/auth/AccountSelector';
import { useSettingsStore } from './stores/useSettingsStore';
import { useAuthStore } from './stores/useAuthStore';
import { useDownloadStore } from './stores/useDownloadStore';
import { useInstanceStore } from './stores/useInstanceStore';
import { useGameLogs } from './hooks/useGameLogs';
import { getBackgroundForVersion } from './lib/versionMap';

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [activeTab, setActiveTab] = useState<'instances' | 'console' | 'settings' | 'discover' | 'modpacks'>('instances');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAccountSelector, setShowAccountSelector] = useState(false);

  const { fetchSettings } = useSettingsStore();
  const { fetchAccounts, activeAccount } = useAuthStore();
  const { listenToEvents } = useDownloadStore();
  const { selectedInstance } = useInstanceStore();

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

  const handleSplashFinish = () => {
    setShowSplash(false);
    // Show onboarding only on first launch
    const hasSeenOnboarding = localStorage.getItem('ambar_onboarding_done');
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
  };

  const handleOnboardingClose = () => {
    setShowOnboarding(false);
    localStorage.setItem('ambar_onboarding_done', 'true');
  };

  const bgUrl = getBackgroundForVersion(selectedInstance?.version);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-surface-base text-content-primary font-sans antialiased select-none relative">
      {/* Dynamic Background Image */}
      <AnimatePresence mode="wait">
        <motion.img
          key={bgUrl}
          src={bgUrl}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.15 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
        />
      </AnimatePresence>

      <div className="absolute inset-0 bg-surface-base/80 pointer-events-none z-0 backdrop-blur-[2px]" />

      {/* Main Content (z-index adjusted to be above background) */}
      <div className="relative z-10 flex flex-col h-full w-full">
        {/* Initial Animated Splash Screen */}
        {showSplash && <SplashScreen onFinish={handleSplashFinish} />}

        {/* First-launch Onboarding Modal */}
        {showOnboarding && <OnboardingModal onClose={handleOnboardingClose} />}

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
            {activeTab === 'modpacks' && <ModpacksPage />}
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
    </div>
  );
}

export default App;

