import React, { useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Copy,
  Download,
  Eye,
  EyeOff,
  HeartHandshake,
  KeyRound,
  Lock,
  RefreshCw,
  Share2,
  Smartphone,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { CycleStore, hashPin } from '../store/useCycleStore';
import { IrregularProfile, ThemeMood } from '../types/cycle';
import { getShareOrigin } from '../services/cloudSync';
import { BurtonDivider, StorybookBanner } from './BurtonOrnaments';

interface SettingsViewProps {
  store: CycleStore;
  onOpenIosGuide: () => void;
  onOpenCalibration: () => void;
  onToast: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  store,
  onOpenIosGuide,
  onOpenCalibration,
  onToast,
}) => {
  const {
    settings,
    cloud,
    syncStatus,
    isPartnerMode,
    updateSettings,
    exportBackupJSON,
    importBackupJSON,
    buildPartnerShareText,
    resetAllData,
    lockApp,
    enableCloudSync,
    connectWithCode,
    refreshFromCloud,
    updatePartnerPrivacy,
    rotatePartnerCode,
    disconnectCloud,
  } = store;

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Cloud sync UI state
  const [cloudBusy, setCloudBusy] = useState(false);
  const [connectCodeDraft, setConnectCodeDraft] = useState('');
  const [showOwnerKey, setShowOwnerKey] = useState(false);

  const partnerInviteUrl = cloud.partnerToken
    ? `${getShareOrigin()}/?pair=${encodeURIComponent(cloud.partnerToken)}`
    : '';

  const handleEnableCloud = async () => {
    setCloudBusy(true);
    const res = await enableCloudSync();
    setCloudBusy(false);
    if (res.ok) {
      onToast('Nube Cloudflare activada · código de pareja listo');
    } else {
      onToast(res.error || 'No se pudo activar la nube');
    }
  };

  const handleConnectCode = async () => {
    if (!connectCodeDraft.trim()) return;
    setCloudBusy(true);
    const res = await connectWithCode(connectCodeDraft);
    setCloudBusy(false);
    if (res.ok) {
      setConnectCodeDraft('');
      onToast(
        res.role === 'partner'
          ? 'Conectado en tiempo real · Vista de Pareja activa'
          : 'Respaldo de propietaria restaurado desde la nube'
      );
    } else {
      onToast(res.error || 'Código inválido');
    }
  };

  const handleSharePartnerLink = async () => {
    if (!partnerInviteUrl) return;
    const text = `🕯️ Te comparto mi acceso en tiempo real a Underland (El Reloj Lunar).\n\nAbre este enlace en tu teléfono (o usa el código ${cloud.partnerToken}):\n${partnerInviteUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Enlace de Pareja · Underland', text, url: partnerInviteUrl });
        onToast('Enlace de pareja compartido');
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(partnerInviteUrl);
      onToast('Enlace directo de pareja copiado · pégalo en WhatsApp');
    } catch {
      onToast('Copia el código manualmente');
    }
  };

  // Partner share options
  const [shareSymptoms, setShareSymptoms] = useState(true);
  const [shareFertility, setShareFertility] = useState(true);
  const [shareTip, setShareTip] = useState(true);

  // PIN setup inline state
  const [pinDraft, setPinDraft] = useState('');
  const [showPinSetup, setShowPinSetup] = useState(false);

  // Quick past period adder (helpful for calibrating irregular cycles anytime)
  const [pastDateDraft, setPastDateDraft] = useState('');
  const [pastDaysDraft, setPastDaysDraft] = useState(5);

  const shareText = buildPartnerShareText({
    includeSymptoms: shareSymptoms,
    includeFertility: shareFertility,
    includePartnerTip: shareTip,
  });

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Resumen del Reloj Lunar · Underland',
          text: shareText,
        });
        onToast('Resumen compartido');
        return;
      } catch {
        // User cancelled or fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      onToast('Resumen copiado · pégalo en WhatsApp o iMessage');
    } catch {
      onToast('Selecciona y copia el texto del recuadro');
    }
  };

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      onToast('Resumen para tu pareja copiado');
    } catch {
      onToast('No se pudo copiar automáticamente');
    }
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `underland-respaldo-${store.todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Archivo de respaldo JSON descargado');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importBackupJSON(String(reader.result || ''));
      if (result.ok) {
        onToast(`Respaldo restaurado (${result.count} días importados)`);
      } else {
        onToast(result.error || 'Error al importar respaldo');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSavePin = () => {
    if (!/^\d{4}$/.test(pinDraft)) {
      onToast('El PIN debe tener exactamente 4 dígitos');
      return;
    }
    updateSettings({ pinHash: hashPin(pinDraft) });
    setPinDraft('');
    setShowPinSetup(false);
    onToast('Cerradura con PIN activada');
  };

  return (
    <div className="screen-content">
      <div>
        <h1
          className="font-editorial"
          style={{ margin: 0, fontSize: '1.55rem', fontWeight: 600, color: 'var(--ivory)' }}
        >
          {isPartnerMode ? 'Ajustes · Vista de Pareja' : 'Pareja, Nube y Privacidad'}
        </h1>
        <div style={{ fontSize: '0.75rem', color: 'var(--ash)' }}>
          {cloud.role === 'local'
            ? 'Modo local · activa la nube de Cloudflare para sincronizar en tiempo real con tu pareja'
            : cloud.role === 'owner'
            ? 'Sincronizado en Cloudflare D1 · tú controlas exactamente qué ve tu pareja'
            : 'Conectado en tiempo real al reloj de tu pareja (solo lectura)'}
        </div>
      </div>

      {/* SECTION 0: REAL-TIME CLOUDFLARE D1 SYNC & PARTNER PAIRING */}
      <section className="velvet-card cheshire-edge">
        <StorybookBanner
          art="keyhole-portal"
          height={86}
          eyebrow="Puente Entre Dos Teléfonos"
          caption="Sincronización en Tiempo Real"
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cloud size={18} color="#5CC2C6" />
            <div>
              <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.22rem', fontWeight: 600 }}>
                Sincronización en Tiempo Real (Nube)
              </h2>
              <div style={{ fontSize: '0.72rem', color: 'var(--ash)' }}>
                {cloud.role === 'local'
                  ? 'Respaldo automático en Cloudflare D1 + enlace en vivo para tu pareja'
                  : syncStatus === 'syncing'
                  ? 'Sincronizando con Cloudflare…'
                  : syncStatus === 'offline'
                  ? 'Sin conexión · se sincronizará al volver internet'
                  : 'En vivo · sincronización automática cada 15 s'}
              </div>
            </div>
          </div>
          {cloud.role !== 'local' && (
            <button
              className="icon-btn"
              onClick={async () => {
                const ok = await refreshFromCloud();
                onToast(ok ? 'Actualizado desde la nube' : 'No se pudo sincronizar ahora');
              }}
              aria-label="Sincronizar ahora"
            >
              <RefreshCw size={15} />
            </button>
          )}
        </div>

        {/* STATE A: Not connected yet */}
        {cloud.role === 'local' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              className="btn-crimson"
              style={{ width: '100%' }}
              disabled={cloudBusy}
              onClick={handleEnableCloud}
            >
              <Cloud size={16} />
              <span>{cloudBusy ? 'Creando bóveda segura…' : 'Activar Nube y Crear Código de Pareja'}</span>
            </button>

            <div
              style={{
                padding: 11,
                borderRadius: 13,
                background: 'rgba(7,7,10,0.52)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontSize: '0.74rem', color: 'var(--ivory-soft)', marginBottom: 6 }}>
                ¿Eres su pareja o quieres restaurar en otro teléfono? Pega tu código aquí:
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="goth-input"
                  style={{ padding: '8px 10px', fontSize: '0.82rem', textTransform: 'uppercase' }}
                  placeholder="LUNA-XXXX-XXXX-XXXX o OWN-..."
                  value={connectCodeDraft}
                  onChange={(e) => setConnectCodeDraft(e.target.value)}
                />
                <button className="btn-brass" disabled={cloudBusy} onClick={handleConnectCode}>
                  Conectar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STATE B: Connected as Owner (Su iPhone) */}
        {cloud.role === 'owner' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div
              style={{
                padding: 11,
                borderRadius: 13,
                background: 'rgba(7,7,10,0.56)',
                border: '1px solid rgba(92,194,198,0.34)',
              }}
            >
              <div style={{ fontSize: '0.72rem', color: '#9DE6E8', marginBottom: 4 }}>
                Código de Pareja (solo lectura en su teléfono):
              </div>
              <div
                style={{
                  fontFamily: 'monospace',
                  fontSize: '1.02rem',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: 'var(--brass-gold)',
                  marginBottom: 8,
                }}
              >
                {cloud.partnerToken || 'Pulsa Regenerar para crear código'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                <button className="btn-crimson" style={{ padding: '8px 10px', fontSize: '0.77rem' }} onClick={handleSharePartnerLink}>
                  <Share2 size={14} /> Enviar enlace a pareja
                </button>
                <button
                  className="btn-ghost"
                  style={{ padding: '8px 10px', fontSize: '0.77rem' }}
                  onClick={async () => {
                    if (cloud.partnerToken) {
                      await navigator.clipboard.writeText(cloud.partnerToken);
                      onToast('Código de pareja copiado');
                    }
                  }}
                >
                  <Copy size={14} /> Copiar código
                </button>
              </div>
            </div>

            {/* Granular Server-Side Partner Privacy Toggles */}
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--ivory)', marginBottom: 6 }}>
                Qué puede ver tu pareja en tiempo real (filtrado en el servidor):
              </div>
              <div className="chip-grid">
                {(
                  [
                    { key: 'shareFertility', label: 'Fertilidad y ovulación' },
                    { key: 'shareSymptoms', label: 'Síntomas físicos' },
                    { key: 'shareMoods', label: 'Ánimo y estrés' },
                    { key: 'shareNotes', label: 'Notas personales' },
                    { key: 'shareIntimacy', label: 'Íntimo / test embarazo' },
                  ] as const
                ).map((item) => {
                  const active = cloud.partnerPrivacy[item.key];
                  return (
                    <button
                      key={item.key}
                      className={`goth-chip ${active ? 'active-cheshire' : ''}`}
                      style={{ fontSize: '0.74rem', padding: '6px 10px' }}
                      onClick={() => void updatePartnerPrivacy({ [item.key]: !active })}
                    >
                      {active ? '✓ ' : '✕ '}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Owner Secret Recovery Key (for new iPhone) */}
            <div
              style={{
                padding: 10,
                borderRadius: 12,
                background: 'rgba(7,7,10,0.45)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.74rem', color: 'var(--brass-gold)', fontWeight: 600 }}>
                  <KeyRound size={14} /> Tu Llave Maestra de Recuperación
                </span>
                <button
                  className="btn-ghost"
                  style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                  onClick={() => setShowOwnerKey((v) => !v)}
                >
                  {showOwnerKey ? <EyeOff size={12} /> : <Eye size={12} />}
                  {showOwnerKey ? 'Ocultar' : 'Ver'}
                </button>
              </div>
              {showOwnerKey && (
                <div style={{ marginTop: 6 }}>
                  <div style={{ fontFamily: 'monospace', fontSize: '0.88rem', color: 'var(--ivory)', marginBottom: 4 }}>
                    {cloud.token}
                  </div>
                  <div style={{ fontSize: '0.69rem', color: 'var(--mist)' }}>
                    Guárdala solo para ti (ej. en Notas bloqueadas). Sirve para recuperar todo tu historial si cambias de iPhone.
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
              <button
                className="btn-ghost"
                style={{ fontSize: '0.74rem', padding: '8px 9px' }}
                onClick={async () => {
                  if (!window.confirm('Esto desactivará el enlace anterior de tu pareja y generará uno nuevo. ¿Continuar?')) return;
                  const res = await rotatePartnerCode();
                  onToast(res.ok ? 'Nuevo código de pareja generado' : res.error || 'Error');
                }}
              >
                <RefreshCw size={13} /> Regenerar código
              </button>
              <button
                className="btn-ghost"
                style={{ fontSize: '0.74rem', padding: '8px 9px', borderColor: 'rgba(227,59,87,0.35)', color: '#FF9EB0' }}
                onClick={async () => {
                  if (!window.confirm('¿Eliminar la bóveda de la nube? Tus datos seguirán guardados localmente en este iPhone.')) return;
                  await disconnectCloud(true);
                  onToast('Bóveda eliminada de la nube · modo local activo');
                }}
              >
                <CloudOff size={13} /> Borrar de la nube
              </button>
            </div>
          </div>
        )}

        {/* STATE C: Connected as Partner (Tu teléfono) */}
        {isPartnerMode && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--ivory-soft)' }}>
              Estás viendo el reloj lunar de <strong>{settings.displayName || 'tu pareja'}</strong> en vivo.
              Ella controla desde su iPhone qué detalles comparte contigo.
            </div>
            <button
              className="btn-ghost"
              style={{ borderColor: 'rgba(227,59,87,0.38)', color: '#FF9EB0' }}
              onClick={async () => {
                if (!window.confirm('¿Desvincular este teléfono de la vista de pareja?')) return;
                await disconnectCloud(false);
                onToast('Vista de pareja desvinculada');
              }}
            >
              <CloudOff size={15} /> Desvincular este teléfono
            </button>
          </div>
        )}
      </section>

      {/* SECTION 1: Manual Partner Share Generator (Owner only) */}
      {!isPartnerMode && (
        <section className="velvet-card crimson-edge">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <HeartHandshake size={18} color="#E33B57" />
          <div>
            <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600 }}>
              Compartir Resumen con tu Pareja
            </h2>
            <div style={{ fontSize: '0.72rem', color: 'var(--ash)' }}>
              Tú decides qué incluir antes de enviar por WhatsApp o iMessage
            </div>
          </div>
        </div>

        <div className="chip-grid" style={{ marginBottom: 10 }}>
          <button
            className={`goth-chip ${shareFertility ? 'active-cheshire' : ''}`}
            onClick={() => setShareFertility((v) => !v)}
          >
            {shareFertility ? '✓ ' : ''}Fertilidad y ovulación
          </button>
          <button
            className={`goth-chip ${shareSymptoms ? 'active-crimson' : ''}`}
            onClick={() => setShareSymptoms((v) => !v)}
          >
            {shareSymptoms ? '✓ ' : ''}Síntomas de hoy
          </button>
          <button
            className={`goth-chip ${shareTip ? 'active' : ''}`}
            onClick={() => setShareTip((v) => !v)}
          >
            {shareTip ? '✓ ' : ''}Tip de apoyo
          </button>
        </div>

        <pre
          style={{
            margin: '0 0 12px',
            padding: 11,
            borderRadius: 13,
            background: 'rgba(7,7,10,0.65)',
            border: '1px solid var(--border-subtle)',
            fontFamily: 'var(--font-ui)',
            fontSize: '0.76rem',
            lineHeight: 1.48,
            color: 'var(--ivory-soft)',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {shareText}
        </pre>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button className="btn-crimson" onClick={handleNativeShare}>
            <Share2 size={15} /> Enviar ahora
          </button>
          <button className="btn-brass" onClick={handleCopyShare}>
            <Copy size={15} /> Copiar texto
          </button>
        </div>
      </section>
      )}

      {/* SECTION 2: Install on iPhone Guide */}
      <button
        className="velvet-card brass-edge"
        onClick={onOpenIosGuide}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          cursor: 'pointer',
          textAlign: 'left',
          padding: '13px 15px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <Smartphone size={20} color="#D9B26F" />
          <div>
            <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--ivory)' }}>
              Cómo instalar en iPhone (Pantalla de inicio)
            </div>
            <div style={{ fontSize: '0.73rem', color: 'var(--ash)' }}>
              Guía visual de Safari → Compartir → Añadir a pantalla de inicio
            </div>
          </div>
        </div>
        <span style={{ color: 'var(--brass-gold)', fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>
          Ver →
        </span>
      </button>

      {/* SECTION 3: Privacy Lock & Discreet Mode (Owner only) */}
      {!isPartnerMode && (
      <>
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Lock size={17} color="#D9B26F" />
          <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.18rem', fontWeight: 600 }}>
            Cerradura y Privacidad
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* PIN Lock */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>Bloqueo con PIN (4 dígitos)</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--ash)' }}>
                {settings.pinHash ? 'Activo · protege el acceso al abrir' : 'Desactivado'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {settings.pinHash && (
                <>
                  <button className="btn-ghost" style={{ padding: '6px 10px', fontSize: '0.74rem' }} onClick={lockApp}>
                    <Lock size={13} /> Bloquear
                  </button>
                  <button
                    className="btn-ghost"
                    style={{ padding: '6px 10px', fontSize: '0.74rem' }}
                    onClick={() => {
                      updateSettings({ pinHash: null });
                      onToast('Bloqueo por PIN desactivado');
                    }}
                  >
                    <Unlock size={13} /> Quitar
                  </button>
                </>
              )}
              {!settings.pinHash && (
                <button
                  className="btn-brass"
                  style={{ padding: '7px 11px', fontSize: '0.76rem' }}
                  onClick={() => setShowPinSetup((v) => !v)}
                >
                  Configurar PIN
                </button>
              )}
            </div>
          </div>

          {showPinSetup && !settings.pinHash && (
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="4 dígitos (ej. 1865)"
                className="goth-input"
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
              <button className="btn-crimson" onClick={handleSavePin}>
                Guardar
              </button>
            </div>
          )}

          {/* Discreet Mode */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              paddingTop: 8,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <EyeOff size={14} color="#A678B5" /> Modo Discreto
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--ash)' }}>
                Usa nombres poéticos en pantalla principal para mayor privacidad
              </div>
            </div>
            <button
              className={`goth-chip ${settings.discreetMode ? 'active-plum' : ''}`}
              onClick={() => updateSettings({ discreetMode: !settings.discreetMode })}
            >
              {settings.discreetMode ? 'Activo' : 'Off'}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 4: Cycle Engine Preferences */}
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={16} color="#5CC2C6" />
            <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.18rem', fontWeight: 600 }}>
              Calibración del Reloj Lunar
            </h2>
          </div>
          <button
            className="btn-brass"
            style={{ padding: '6px 10px', fontSize: '0.73rem', whiteSpace: 'nowrap' }}
            onClick={onOpenCalibration}
          >
            Asistente (4 pasos)
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ash)', marginBottom: 5 }}>
              Atmósfera gótica de Underland
            </label>
            <div className="chip-grid">
              {(
                [
                  { id: 'underland', label: '♠ Subtierra Clásico' },
                  { id: 'red_queen', label: '♥ Reina Roja (Carmesí)' },
                  { id: 'cheshire', label: '☾ Bosque de Cheshire' },
                ] as Array<{ id: ThemeMood; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  className={`goth-chip ${(settings.themeMood || 'underland') === m.id ? 'active' : ''}`}
                  onClick={() => updateSettings({ themeMood: m.id })}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ash)', marginBottom: 5 }}>
              Nombre o apodo (opcional, para saludos y reportes)
            </label>
            <input
              type="text"
              className="goth-input"
              placeholder="Ej. Alicia"
              value={settings.displayName}
              onChange={(e) => updateSettings({ displayName: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ash)', marginBottom: 5 }}>
              Perfil de irregularidad
            </label>
            <div className="chip-grid">
              {(
                [
                  { id: 'variable', label: 'Irregular variable', min: 25, max: 42 },
                  { id: 'long_pcos', label: 'Ciclos largos / SOP', min: 32, max: 58 },
                  { id: 'unpredictable_bio', label: 'Muy impredecible', min: 24, max: 65 },
                ] as Array<{ id: IrregularProfile; label: string; min: number; max: number }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  className={`goth-chip ${settings.irregularProfile === opt.id ? 'active-cheshire' : ''}`}
                  onClick={() =>
                    updateSettings({
                      irregularProfile: opt.id,
                      typicalMinDays: opt.min,
                      typicalMaxDays: opt.max,
                    })
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ash)', marginBottom: 4 }}>
                Rango mínimo habitual (días)
              </label>
              <input
                type="number"
                min={18}
                max={45}
                className="goth-input"
                style={{ padding: '7px 10px', textAlign: 'center' }}
                value={settings.typicalMinDays}
                onChange={(e) =>
                  updateSettings({
                    typicalMinDays: Math.max(18, Math.min(45, parseInt(e.target.value, 10) || 25)),
                  })
                }
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ash)', marginBottom: 4 }}>
                Rango máximo habitual (días)
              </label>
              <input
                type="number"
                min={25}
                max={90}
                className="goth-input"
                style={{ padding: '7px 10px', textAlign: 'center' }}
                value={settings.typicalMaxDays}
                onChange={(e) =>
                  updateSettings({
                    typicalMaxDays: Math.max(25, Math.min(90, parseInt(e.target.value, 10) || 45)),
                  })
                }
              />
            </div>
          </div>

          {/* Quick Past Period Importer */}
          <div
            style={{
              padding: 10,
              borderRadius: 13,
              background: 'rgba(7,7,10,0.48)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--brass-gold)', marginBottom: 6 }}>
              Añadir un periodo pasado rápido (mejora el cálculo)
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input
                type="date"
                max={store.todayISO}
                className="goth-input"
                style={{ padding: '7px 9px', fontSize: '0.8rem', flex: 1 }}
                value={pastDateDraft}
                onChange={(e) => setPastDateDraft(e.target.value)}
              />
              <input
                type="number"
                min={1}
                max={12}
                className="goth-input"
                style={{ width: 52, padding: '7px 5px', fontSize: '0.8rem', textAlign: 'center' }}
                value={pastDaysDraft}
                onChange={(e) => setPastDaysDraft(Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 5)))}
                title="Duración en días"
              />
              <button
                className="btn-crimson"
                style={{ padding: '8px 11px', fontSize: '0.78rem' }}
                onClick={() => {
                  if (!pastDateDraft) {
                    onToast('Elige la fecha de inicio del periodo');
                    return;
                  }
                  store.logPeriodRange(pastDateDraft, pastDaysDraft);
                  setPastDateDraft('');
                  onToast('Periodo pasado añadido al historial');
                }}
              >
                Añadir
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div>
              <div style={{ fontSize: '0.83rem', fontWeight: 600 }}>
                Duración de fase lútea ({settings.lutealLengthOverride} días)
              </div>
              <div style={{ fontSize: '0.71rem', color: 'var(--ash)' }}>
                Días entre la ovulación y el siguiente periodo (normal 11–16 d)
              </div>
            </div>
            <input
              type="number"
              min={10}
              max={17}
              className="goth-input"
              style={{ width: 68, textAlign: 'center', padding: '7px 6px' }}
              value={settings.lutealLengthOverride}
              onChange={(e) => {
                const n = Math.max(10, Math.min(17, parseInt(e.target.value, 10) || 14));
                updateSettings({ lutealLengthOverride: n });
              }}
            />
          </div>

          <div className="chip-grid">
            <button
              className={`goth-chip ${settings.autoTuneLuteal ? 'active-cheshire' : ''}`}
              onClick={() => updateSettings({ autoTuneLuteal: !settings.autoTuneLuteal })}
            >
              {settings.autoTuneLuteal ? '✓ ' : ''}Auto-ajustar fase lútea con BBT/LH
            </button>
            <button
              className={`goth-chip ${settings.showPartnerTips ? 'active-crimson' : ''}`}
              onClick={() => updateSettings({ showPartnerTips: !settings.showPartnerTips })}
            >
              {settings.showPartnerTips ? '✓ ' : ''}Consejos para pareja
            </button>
            <button
              className={`goth-chip ${settings.showMoonPhases ? 'active' : ''}`}
              onClick={() => updateSettings({ showMoonPhases: !settings.showMoonPhases })}
            >
              {settings.showMoonPhases ? '✓ ' : ''}Fases lunares reales
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 5: Local JSON Backup & Demo Controls */}
      <section className="velvet-card">
        <h2 className="font-editorial" style={{ margin: '0 0 8px', fontSize: '1.18rem', fontWeight: 600 }}>
          Respaldo Local y Datos
        </h2>
        <div style={{ fontSize: '0.74rem', color: 'var(--ash)', marginBottom: 12 }}>
          Tus datos viven solo en el almacenamiento privado de este navegador. Exporta una copia JSON de vez en cuando por seguridad.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button className="btn-brass" onClick={handleDownloadBackup}>
            <Download size={15} /> Exportar JSON
          </button>
          <button className="btn-ghost" onClick={() => fileInputRef.current?.click()}>
            <Upload size={15} /> Importar JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>

        <BurtonDivider variant="keyhole" />

        <button
          className="btn-ghost"
          style={{ width: '100%', marginTop: 8, borderColor: 'rgba(227,59,87,0.35)', color: '#FF9EB0' }}
          onClick={() => {
            if (window.confirm('¿Seguro que deseas borrar todos los registros guardados y volver a calibrar desde cero?')) {
              resetAllData(false);
              onToast('Diario reiniciado · listo para calibrar desde cero');
            }
          }}
        >
          <Trash2 size={14} /> Borrar todos los datos y recalibrar
        </button>
      </section>
      </>
      )}
    </div>
  );
};
