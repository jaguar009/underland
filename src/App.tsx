import React, { useEffect, useState } from 'react';
import {
  Activity,
  Calendar,
  Clock,
  Cloud,
  Lock,
  Plus,
  RefreshCw,
  Settings,
  Share2,
} from 'lucide-react';
import { useCycleStore } from './store/useCycleStore';
import { TodayView } from './components/TodayView';
import { CalendarView } from './components/CalendarView';
import { LogView } from './components/LogView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { OnboardingModal } from './components/OnboardingModal';
import { PinLockScreen } from './components/PinLockScreen';
import { IosInstallModal } from './components/IosInstallModal';
import { DoctorReportModal } from './components/DoctorReportModal';
import { OvulationGuideModal } from './components/OvulationGuideModal';
import { KeyholeCrest, WonderlandMotes } from './components/BurtonOrnaments';

type TabId = 'today' | 'calendar' | 'log' | 'analytics' | 'settings';

export function App() {
  const store = useCycleStore();
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [logDate, setLogDate] = useState<string>(store.todayISO);
  const [logFocus, setLogFocus] = useState<'flow' | 'biomarkers' | undefined>(undefined);
  const [showIosModal, setShowIosModal] = useState(false);
  const [showDoctorReport, setShowDoctorReport] = useState(false);
  const [showOvulationGuide, setShowOvulationGuide] = useState(false);
  const [showRecalibration, setShowRecalibration] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Detect whether user is browsing in mobile Safari (not yet installed to Home Screen)
  const [showIosInstallHint, setShowIosInstallHint] = useState(false);
  useEffect(() => {
    const ua = window.navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    // Show subtle install hint on iOS browser, or also make guide always available in Settings
    setShowIosInstallHint(isIos && !isStandalone);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const switchTab = (tab: TabId) => {
    setActiveTab(tab);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
  }, [activeTab]);

  // Apply chosen Tim Burton atmospheric mood palette
  useEffect(() => {
    const mood = store.settings.themeMood || 'underland';
    if (mood === 'underland') {
      document.documentElement.removeAttribute('data-mood');
    } else {
      document.documentElement.setAttribute('data-mood', mood);
    }
  }, [store.settings.themeMood]);

  const openLogForDate = (date?: string, focus?: 'flow' | 'biomarkers') => {
    setLogDate(date || store.todayISO);
    setLogFocus(focus);
    switchTab('log');
  };

  const handleQuickPartnerShare = async () => {
    const text = store.buildPartnerShareText({
      includeSymptoms: true,
      includeFertility: true,
      includePartnerTip: true,
    });
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Resumen Underland', text });
        showToast('Resumen compartido');
        return;
      } catch {
        // Fallback below
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('Resumen copiado · listo para pegar en WhatsApp');
    } catch {
      setActiveTab('settings');
    }
  };

  if (store.isLocked) {
    return <PinLockScreen onUnlock={store.unlockWithPin} />;
  }

  return (
    <>
      <div
        className="underland-backdrop no-print"
        style={{ backgroundImage: "url('./art/hero-underland.webp')" }}
        aria-hidden="true"
      />
      <WonderlandMotes />
      <div className="app-shell">
      {/* Toast Feedback */}
      {toast && (
        <div className="toast-pill" role="status">
          <span style={{ color: 'var(--brass-gold)' }}>✦</span>
          <span>{toast}</span>
        </div>
      )}

      {/* Top Gothic Brand Bar */}
      <header className="top-bar no-print">
        <div className="brand-lockup" onClick={() => setActiveTab('today')} style={{ cursor: 'pointer' }}>
          <KeyholeCrest size={34} />
          <div>
            <div className="brand-title">Underland</div>
            <div className="brand-sub">
              {store.settings.discreetMode
                ? 'Diario del Espejo'
                : store.settings.displayName
                ? `El Reloj Lunar de ${store.settings.displayName}`
                : 'El Reloj Lunar de Alicia'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {store.cloud.role !== 'local' && (
            <button
              className="icon-btn"
              style={{
                borderColor: store.isPartnerMode ? 'rgba(92,194,198,0.45)' : 'rgba(217,178,111,0.32)',
                color: store.isPartnerMode ? '#9DE6E8' : 'var(--brass-gold)',
                fontSize: '0.72rem',
              }}
              onClick={async () => {
                const ok = await store.refreshFromCloud();
                showToast(ok ? 'Sincronizado en vivo con Cloudflare' : 'Modo sin conexión');
              }}
              title="Estado de sincronización en la nube"
            >
              {store.syncStatus === 'syncing' ? <RefreshCw size={13} /> : <Cloud size={14} />}
              <span>{store.isPartnerMode ? 'Pareja' : 'Nube'}</span>
            </button>
          )}
          {!store.isPartnerMode && (
            <button
              className="icon-btn"
              onClick={handleQuickPartnerShare}
              title="Compartir resumen con tu pareja"
              aria-label="Compartir resumen con tu pareja"
            >
              <Share2 size={16} />
            </button>
          )}
          {!store.isPartnerMode && store.settings.pinHash && (
            <button
              className="icon-btn"
              onClick={store.lockApp}
              title="Bloquear con PIN"
              aria-label="Bloquear aplicación"
            >
              <Lock size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Active Screen */}
      <main style={{ flex: 1 }}>
        {activeTab === 'today' && (
          <TodayView
            store={store}
            onOpenLog={openLogForDate}
            onNavigateTab={switchTab}
            onOpenIosGuide={() => setShowIosModal(true)}
            onOpenOvulationGuide={() => setShowOvulationGuide(true)}
            onQuickSharePartner={handleQuickPartnerShare}
            showIosInstallHint={showIosInstallHint}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView store={store} onOpenLog={(d) => openLogForDate(d)} />
        )}

        {activeTab === 'log' && (
          <LogView
            store={store}
            initialDate={logDate}
            focusSection={logFocus}
            onOpenOvulationGuide={() => setShowOvulationGuide(true)}
            onSavedFeedback={(msg) => showToast(msg)}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            store={store}
            onOpenDoctorReport={() => setShowDoctorReport(true)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            store={store}
            onOpenIosGuide={() => setShowIosModal(true)}
            onOpenCalibration={() => setShowRecalibration(true)}
            onToast={showToast}
          />
        )}
      </main>

      {/* Floating Frosted Obsidian iOS Bottom Tab Bar */}
      <nav className="bottom-nav-wrap no-print" aria-label="Navegación principal">
        <div
          className="bottom-nav"
          style={store.isPartnerMode ? { gridTemplateColumns: 'repeat(4, 1fr)' } : undefined}
        >
          <button
            className={`nav-item ${activeTab === 'today' ? 'active' : ''}`}
            onClick={() => switchTab('today')}
          >
            <Clock size={20} />
            <span>Hoy</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'calendar' ? 'active' : ''}`}
            onClick={() => switchTab('calendar')}
          >
            <Calendar size={20} />
            <span>Calendario</span>
          </button>

          {!store.isPartnerMode && (
            <button
              className={`nav-item nav-item-center ${activeTab === 'log' ? 'active' : ''}`}
              onClick={() => openLogForDate(store.todayISO)}
              aria-label="Registrar día de hoy"
            >
              <div className="nav-center-orb">
                <Plus size={25} strokeWidth={2.4} />
              </div>
            </button>
          )}

          <button
            className={`nav-item ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => switchTab('analytics')}
          >
            <Activity size={20} />
            <span>Análisis</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => switchTab('settings')}
          >
            <Settings size={20} />
            <span>Ajustes</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      {!store.isPartnerMode && (!store.settings.onboardingDone || showRecalibration) && (
        <OnboardingModal
          store={store}
          isRecalibration={store.settings.onboardingDone}
          onClose={() => setShowRecalibration(false)}
          onFinish={(msg) => {
            setShowRecalibration(false);
            if (msg) showToast(msg);
          }}
        />
      )}

      {showIosModal && <IosInstallModal onClose={() => setShowIosModal(false)} />}

      {showOvulationGuide && (
        <OvulationGuideModal onClose={() => setShowOvulationGuide(false)} />
      )}

      {showDoctorReport && (
        <DoctorReportModal
          store={store}
          onClose={() => setShowDoctorReport(false)}
          onToast={showToast}
        />
      )}
    </div>
    </>
  );
}

export default App;
