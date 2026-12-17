import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Plane,
  RefreshCw,
  Sparkles,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { useDesign } from '../core/designContext';
import { LEGACY_GROUP_DOC_ID } from '../core/firebase';
import {
  COZY_PILOT_ANIMALS,
  VISITOR_CATALOG,
  clearActiveVisitorNow,
  getTofuPlaneVariantLabel,
  triggerTofuPlaneNow,
  triggerVisitorNow,
  type CozyPilotAnimal,
} from './ThemeVisitorsLayer';
import type { TofuDesignId } from '../core/tofuShop';
import {
  adminAdoptLegacyMainGroup,
  adminDeleteGroup,
  adminKickMember,
  adminListAllGroups,
  adminListGroupMembers,
  adminRenameGroup,
  adminRotateGroupInviteCode,
  adminSetMemberUnlockedDesigns,
  loginAsSuperAdmin,
  logoutSuperAdmin,
  verifyAdminPasswordForMode,
  type CloudGroupInfo,
  type GroupMemberInfo,
  type SavedGroupEntry,
} from '../core/sync';

interface SuperAdminCardProps {
  /** True when the current Firebase session belongs to the Super-Admin account */
  isAdminAccount: boolean;
  /** True only when the Admin Mode switch is actively unlocked via password */
  adminModeActive: boolean;
  adminEmail: string | null;
  activeWorkspaceId: string;
  onAdminLoginSuccess: (email: string | null) => Promise<void>;
  onAdminModeActivated: () => void;
  onAdminModeDeactivated: () => void;
  onAdminLoggedOut: () => Promise<void>;
  onAdminOpenGroup: (group: SavedGroupEntry) => Promise<void>;
  onAdminGroupDeleted: (groupId: string) => Promise<void>;
  onAdminGroupUpdated: (
    groupId: string,
    patch: { name?: string; inviteCode?: string }
  ) => void;
}

function formatShortDate(ts?: number): string {
  if (!ts) return '–';
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

export const SuperAdminCard: React.FC<SuperAdminCardProps> = ({
  isAdminAccount,
  adminModeActive,
  adminEmail,
  activeWorkspaceId,
  onAdminLoginSuccess,
  onAdminModeActivated,
  onAdminModeDeactivated,
  onAdminLoggedOut,
  onAdminOpenGroup,
  onAdminGroupDeleted,
  onAdminGroupUpdated,
}) => {
  const [expandedLogin, setExpandedLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [groups, setGroups] = useState<CloudGroupInfo[]>([]);
  const [membersByGroup, setMembersByGroup] = useState<
    Record<string, GroupMemberInfo[]>
  >({});
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const [rotateOnKick, setRotateOnKick] = useState(true);
  const [legacyGroupName, setLegacyGroupName] = useState('Stammrunde');

  const [renamingGroupId, setRenamingGroupId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const { designStyle, resolvedTheme } = useDesign();
  const [showVisitorTester, setShowVisitorTester] = useState(false);
  const [showAllVisitors, setShowAllVisitors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const refreshGroups = useCallback(async () => {
    if (!adminModeActive) return;
    setBusy(true);
    try {
      const list = await adminListAllGroups();
      setGroups(list);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gruppen konnten nicht geladen werden.',
      });
    } finally {
      setBusy(false);
    }
  }, [adminModeActive]);

  useEffect(() => {
    if (adminModeActive) {
      void refreshGroups();
    } else {
      setGroups([]);
      setMembersByGroup({});
      setOpenGroupId(null);
    }
  }, [adminModeActive, refreshGroups]);

  const loadMembers = async (groupId: string) => {
    setBusy(true);
    try {
      const list = await adminListGroupMembers(groupId);
      setMembersByGroup((prev) => ({ ...prev, [groupId]: list }));
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Mitgliederliste konnte nicht geladen werden.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMembers = async (groupId: string) => {
    if (openGroupId === groupId) {
      setOpenGroupId(null);
      return;
    }
    setOpenGroupId(groupId);
    await loadMembers(groupId);
  };

  // First-time Admin login on a device (Email + Password)
  const handleFullLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !email.trim() || !password.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const user = await loginAsSuperAdmin(email, password);
      setPassword('');
      setExpandedLogin(false);
      await onAdminLoginSuccess(user.email ?? email.trim());
      setFeedback({
        type: 'ok',
        text: 'Admin-Modus aktiviert! Über „In Spieler:innen-Modus wechseln“ kannst du jederzeit wieder normal spielen.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Admin-Anmeldung fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  // Quick password unlock when already signed in on your own device (Normal Mode -> Admin Mode)
  const handleUnlockModeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !password.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      await verifyAdminPasswordForMode(password);
      setPassword('');
      setExpandedLogin(false);
      onAdminModeActivated();
      setFeedback({
        type: 'ok',
        text: 'Admin-Modus eingeschaltet.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Passwort nicht korrekt.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchToPlayerMode = () => {
    setExpandedLogin(false);
    setPassword('');
    onAdminModeDeactivated();
    setFeedback({
      type: 'ok',
      text: 'Spieler:innen-Modus aktiv. Mit deinem Admin-Passwort kannst du den Admin-Modus jederzeit wieder einschalten.',
    });
  };

  const handleFullLogout = async () => {
    if (busy) return;
    if (
      !window.confirm(
        'Admin-Konto auf diesem Gerät komplett abmelden? (Für normales Umschalten reicht „In Spieler:innen-Modus wechseln“.)'
      )
    ) {
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await logoutSuperAdmin();
      await onAdminLoggedOut();
      setFeedback({
        type: 'ok',
        text: 'Admin-Konto abgemeldet.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAdoptLegacy = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const entry = await adminAdoptLegacyMainGroup(legacyGroupName);
      await refreshGroups();
      await onAdminOpenGroup(entry);
      setFeedback({
        type: 'ok',
        text: `Stammgruppe „${entry.name}“ übernommen! Neuer Einladungs-Code: ${entry.inviteCode}`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Übernahme fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleKick = async (group: CloudGroupInfo, member: GroupMemberInfo) => {
    if (busy) return;
    const msg = rotateOnKick
      ? `„${member.displayName}“ aus „${group.name}“ rauswerfen und direkt einen neuen Einladungs-Code erzeugen? (Alle anderen Mitglieder bleiben drin.)`
      : `„${member.displayName}“ aus „${group.name}“ rauswerfen?`;
    if (!window.confirm(msg)) return;

    setBusy(true);
    setFeedback(null);
    try {
      const newCode = await adminKickMember(group.id, member.uid, rotateOnKick);
      if (newCode) {
        onAdminGroupUpdated(group.id, { inviteCode: newCode });
      }
      await Promise.all([refreshGroups(), loadMembers(group.id)]);
      setFeedback({
        type: 'ok',
        text: newCode
          ? `„${member.displayName}“ wurde entfernt. Neuer Code für „${group.name}“: ${newCode}`
          : `„${member.displayName}“ wurde aus „${group.name}“ entfernt.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Rauswurf fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRotateCode = async (group: CloudGroupInfo) => {
    if (busy) return;
    if (
      !window.confirm(
        `Neuen Einladungs-Code für „${group.name}“ generieren? Der alte Code wird sofort ungültig; bestehende Mitglieder bleiben verbunden.`
      )
    ) {
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const newCode = await adminRotateGroupInviteCode(group.id);
      onAdminGroupUpdated(group.id, { inviteCode: newCode });
      await refreshGroups();
      setFeedback({
        type: 'ok',
        text: `Neuer Code für „${group.name}“: ${newCode}`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Code konnte nicht erneuert werden.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRename = async (groupId: string) => {
    if (busy || !renameDraft.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      await adminRenameGroup(groupId, renameDraft);
      onAdminGroupUpdated(groupId, { name: renameDraft.trim() });
      setRenamingGroupId(null);
      await refreshGroups();
      setFeedback({ type: 'ok', text: 'Gruppenname aktualisiert.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Umbenennen fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGroup = async (group: CloudGroupInfo) => {
    if (busy) return;
    if (
      !window.confirm(
        `Spielgruppe „${group.name}“ inklusive aller Partien und Spieler:innen endgültig aus der Cloud löschen?`
      )
    ) {
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await adminDeleteGroup(group.id);
      await onAdminGroupDeleted(group.id);
      await refreshGroups();
      setFeedback({
        type: 'ok',
        text: `Gruppe „${group.name}“ wurde gelöscht.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Löschen fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMemberDesign = async (
    group: CloudGroupInfo,
    member: GroupMemberInfo,
    designId: TofuDesignId
  ) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const current = new Set<TofuDesignId>(member.unlockedDesigns ?? []);
      const willUnlock = !current.has(designId);
      if (willUnlock) {
        current.add(designId);
      } else {
        current.delete(designId);
      }
      await adminSetMemberUnlockedDesigns(group.id, member.uid, Array.from(current));
      await loadMembers(group.id);
      const label = designId === 'steampunk' ? 'Steampunk' : 'Cyberpunk';
      setFeedback({
        type: 'ok',
        text: willUnlock
          ? `${label}-Design für „${member.displayName}“ freigeschaltet!`
          : `${label}-Design für „${member.displayName}“ wieder gesperrt.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Design-Freischaltung fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async (groupId: string, code: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setCopiedCodeId(groupId);
      window.setTimeout(() => setCopiedCodeId(null), 2000);
    } catch {
      // Ignore
    }
  };

  // ==================== NORMAL PLAYER MODE VIEW (discreet collapsed trigger) ====================
  if (!adminModeActive) {
    return (
      <div className="surface-card stack-sm" id="spieleblock-admin-card">
        <button
          type="button"
          className="admin-collapse-trigger"
          onClick={() => {
            setFeedback(null);
            setExpandedLogin((v) => !v);
          }}
        >
          <div className="player-ident">
            <Shield size={16} />
            <span className="theme-preset-title">
              {isAdminAccount ? 'Admin-Modus einschalten' : 'Admin-Zugang'}
            </span>
          </div>
          <ChevronDown
            size={16}
            style={{
              transform: expandedLogin ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.16s ease',
            }}
          />
        </button>

        {expandedLogin && (
          isAdminAccount ? (
            <form className="stack-sm" onSubmit={handleUnlockModeSubmit}>
              <p className="muted-xs">
                Du bist aktuell im normalen Spieler:innen-Modus (Konto: <strong>{adminEmail}</strong>). Gib dein Admin-Passwort ein, um Admin-Tools und Host-Übernahmen freizuschalten.
              </p>
              <div className="inline-form">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field"
                  style={{ flex: 1 }}
                  placeholder="Admin-Passwort eingeben…"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Verbergen' : 'Anzeigen'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <div className="inline-form">
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={busy || !password.trim()}
                >
                  <Lock size={15} />
                  <span>{busy ? 'Prüft…' : 'Admin-Modus einschalten'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={busy}
                  onClick={() => void handleFullLogout()}
                  title="Admin-Konto abmelden"
                  aria-label="Admin-Konto abmelden"
                >
                  <LogOut size={16} />
                </button>
              </div>
            </form>
          ) : (
            <form className="stack-sm" onSubmit={handleFullLoginSubmit}>
              <p className="muted-xs">
                Nur für App-Admins (Gruppen verwalten, Geräte rauswerfen &amp; Schreibschutz überstimmen).
              </p>
              <input
                type="email"
                className="input-field"
                placeholder="Admin-E-Mail…"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
              />
              <div className="inline-form">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field"
                  style={{ flex: 1 }}
                  placeholder="Admin-Passwort…"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Verbergen' : 'Anzeigen'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={busy || !email.trim() || !password.trim()}
              >
                <ShieldCheck size={16} />
                <span>{busy ? 'Prüft Rechte…' : 'Als Super-Admin anmelden'}</span>
              </button>
            </form>
          )
        )}

        {feedback && (
          <div
            className={`inline-hint ${
              feedback.type === 'ok' ? 'hint-success' : 'hint-warn'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>
    );
  }

  // ==================== ACTIVE SUPER-ADMIN PANEL ====================
  const hasMainGroup = groups.some((g) => g.id === LEGACY_GROUP_DOC_ID);

  return (
    <div className="surface-card stack-md admin-active-card" id="spieleblock-admin-card">
      <div className="section-row-head">
        <div className="player-ident">
          <ShieldCheck size={18} />
          <h3 className="card-title">Super-Admin-Modus</h3>
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="mini-icon-btn"
            disabled={busy}
            onClick={() => void refreshGroups()}
            aria-label="Aktualisieren"
            title="Gruppen neu laden"
          >
            <RefreshCw size={15} />
          </button>
          <button
            type="button"
            className="mini-icon-btn danger"
            disabled={busy}
            onClick={() => void handleFullLogout()}
            aria-label="Admin-Konto komplett abmelden"
            title="Admin-Konto komplett abmelden"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>

      {/* 1-Tap Switch back to Normal Player Mode without signing out */}
      <button
        type="button"
        className="btn btn-secondary btn-full"
        disabled={busy}
        onClick={handleSwitchToPlayerMode}
      >
        <UserCheck size={16} />
        <span>In normalen Spieler:innen-Modus wechseln</span>
      </button>

      <p className="muted-xs">
        Konto: <strong>{adminEmail ?? 'Super-Admin'}</strong> · {groups.length}{' '}
        {groups.length === 1 ? 'Cloud-Gruppe' : 'Cloud-Gruppen'} vorhanden. Im aktiven Admin-Modus kannst du außerdem in jeder Partie den Host-Schreibschutz verwalten.
      </p>

      {/* 1-Click migration for existing legacy /groups/main data */}
      {!hasMainGroup && (
        <div className="group-subform stack-xs">
          <strong>Bisherige Stammgruppe („main“) übernehmen</strong>
          <p className="muted-xs">
            Eure bestehenden Spieler:innen, Cozy-Avatare und Partien liegen bereits sicher in der Cloud unter <code>main</code>. Mit einem Klick erhält sie einen neuen Einladungs-Code für den Gruppen-Switcher:
          </p>
          <div className="inline-form">
            <input
              type="text"
              className="input-field"
              style={{ flex: 1 }}
              value={legacyGroupName}
              onChange={(e) => setLegacyGroupName(e.target.value)}
              placeholder="Name der Stammgruppe…"
              maxLength={32}
              disabled={busy}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy}
              onClick={() => void handleAdoptLegacy()}
            >
              <span>Übernehmen</span>
            </button>
          </div>
        </div>
      )}

      {/* Kick behavior toggle */}
      <label className="admin-checkbox-row">
        <input
          type="checkbox"
          checked={rotateOnKick}
          onChange={(e) => setRotateOnKick(e.target.checked)}
        />
        <span className="muted-xs">
          Beim Rauswerfen automatisch neuen Gruppen-Code erzeugen (verhindert Wiedereintritt mit dem alten Code)
        </span>
      </label>

      {/* All Cloud Groups */}
      {groups.length === 0 ? (
        <div className="empty-box">Noch keine Cloud-Gruppen angelegt.</div>
      ) : (
        <div className="stack-sm">
          {groups.map((g) => {
            const isOpen = openGroupId === g.id;
            const members = membersByGroup[g.id] ?? [];
            const isActive = activeWorkspaceId === g.id;

            return (
              <div key={g.id} className="admin-group-box stack-xs">
                {renamingGroupId === g.id ? (
                  <div className="inline-form">
                    <input
                      type="text"
                      className="input-field"
                      style={{ flex: 1 }}
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      maxLength={36}
                    />
                    <button
                      type="button"
                      className="mini-icon-btn"
                      onClick={() => void handleSaveRename(g.id)}
                      aria-label="Speichern"
                    >
                      <Check size={15} />
                    </button>
                    <button
                      type="button"
                      className="mini-icon-btn"
                      onClick={() => setRenamingGroupId(null)}
                      aria-label="Abbrechen"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <div className="section-row-head">
                    <div>
                      <strong>{g.name}</strong>
                      {isActive && (
                        <span className="tag tag-live" style={{ marginLeft: 6 }}>
                          Aktiv
                        </span>
                      )}
                      <div className="muted-xs">
                        Code:{' '}
                        <span className="mono">{g.inviteCode || '–'}</span>
                      </div>
                    </div>

                    <div className="row-actions">
                      {g.inviteCode && (
                        <button
                          type="button"
                          className="mini-icon-btn"
                          onClick={() => void handleCopyCode(g.id, g.inviteCode)}
                          title="Code kopieren"
                          aria-label="Code kopieren"
                        >
                          {copiedCodeId === g.id ? (
                            <Check size={14} />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        className="mini-icon-btn"
                        onClick={() => {
                          setRenamingGroupId(g.id);
                          setRenameDraft(g.name);
                        }}
                        title="Umbenennen"
                        aria-label="Umbenennen"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="mini-icon-btn danger"
                        onClick={() => void handleDeleteGroup(g)}
                        title="Gruppe löschen"
                        aria-label="Gruppe löschen"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )}

                <div className="admin-group-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busy}
                    onClick={() =>
                      void onAdminOpenGroup({
                        id: g.id,
                        name: g.name,
                        inviteCode: g.inviteCode,
                        joinedAt: Date.now(),
                      })
                    }
                  >
                    <span>{isActive ? 'Geöffnet' : 'Öffnen'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busy}
                    onClick={() => void handleToggleMembers(g.id)}
                  >
                    <Users size={14} />
                    <span>{isOpen ? 'Geräte ausblenden' : 'Mitglieder / Rauswurf'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busy}
                    onClick={() => void handleRotateCode(g)}
                    title="Neuen Einladungs-Code erzeugen"
                  >
                    <KeyRound size={14} />
                    <span>Code neu</span>
                  </button>
                </div>

                {isOpen && (
                  <div className="admin-members-list stack-xs">
                    {members.length === 0 ? (
                      <span className="muted-xs">
                        Noch keine Geräte in dieser Gruppe registriert.
                      </span>
                    ) : (
                      members.map((m) => {
                        const hasSteampunk = (m.unlockedDesigns ?? []).includes('steampunk');
                        const hasCyberpunk = (m.unlockedDesigns ?? []).includes('cyberpunk');
                        return (
                          <div key={m.uid} className="admin-member-card stack-xs">
                            <div className="admin-member-row">
                              <div className="admin-member-info">
                                <strong>{m.displayName}</strong>
                                <span className="muted-xs">
                                  Beitritt: {formatShortDate(m.joinedAt)} · Aktiv:{' '}
                                  {formatShortDate(m.lastSeenAt ?? m.joinedAt)} · ID:{' '}
                                  <span className="mono">{m.uid.slice(0, 6)}</span>
                                </span>
                              </div>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={busy}
                                onClick={() => void handleKick(g, m)}
                              >
                                <UserMinus size={14} />
                                <span>Rauswerfen</span>
                              </button>
                            </div>
                            <div className="admin-design-toggles">
                              <span className="muted-xs">Geräte-Designs:</span>
                              <button
                                type="button"
                                className={`cozy-avatar-cat-pill ${hasSteampunk ? 'active' : ''}`}
                                disabled={busy}
                                onClick={() => void handleToggleMemberDesign(g, m, 'steampunk')}
                              >
                                {hasSteampunk ? '✓ Steampunk' : '+ Steampunk'}
                              </button>
                              <button
                                type="button"
                                className={`cozy-avatar-cat-pill ${hasCyberpunk ? 'active' : ''}`}
                                disabled={busy}
                                onClick={() => void handleToggleMemberDesign(g, m, 'cyberpunk')}
                              >
                                {hasCyberpunk ? '✓ Cyberpunk' : '+ Cyberpunk'}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Admin-Only Test Lab: Tofu-Flugzeug & All Visitors */}
      <div className="admin-group-box stack-xs">
        <button
          type="button"
          className="admin-collapse-trigger"
          onClick={() => setShowVisitorTester((v) => !v)}
        >
          <div className="player-ident">
            <Plane size={15} />
            <strong>Besucher &amp; Tofu-Flugzeug testen</strong>
          </div>
          <ChevronDown
            size={15}
            style={{
              transform: showVisitorTester ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.16s ease',
            }}
          />
        </button>

        {showVisitorTester && (() => {
          const currentThemeVisitors = VISITOR_CATALOG.filter(
            (v) => v.style === designStyle && v.theme === resolvedTheme
          );
          const allGroups = [
            'Steampunk · Werkstatt',
            'Steampunk · Hextech',
            'Cyberpunk · Night-City',
            'Cyberpunk · Daylight',
          ] as const;

          return (
            <div className="stack-sm" style={{ paddingTop: 6 }}>
              <div className="stack-xs">
                <div className="section-row-head">
                  <span className="muted-xs">
                    Aktuell: <strong>{getTofuPlaneVariantLabel(designStyle, resolvedTheme)}</strong>
                  </span>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => clearActiveVisitorNow()}
                  >
                    Abbrechen
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-full"
                  onClick={() => triggerTofuPlaneNow()}
                >
                  <Plane size={15} />
                  <span>Tofu-Flugzeug jetzt starten</span>
                </button>

                {designStyle === 'cozy' && (
                  <div className="admin-visitor-btn-grid">
                    {COZY_PILOT_ANIMALS.map((animal) => (
                      <button
                        key={animal.id}
                        type="button"
                        className="cozy-avatar-cat-pill"
                        onClick={() =>
                          triggerTofuPlaneNow(animal.id as CozyPilotAnimal)
                        }
                      >
                        Pilot:in: {animal.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="stack-xs">
                <span className="muted-xs">
                  <Sparkles size={12} style={{ verticalAlign: '-2px' }} />{' '}
                  Besucher im aktuellen Design:
                </span>
                {currentThemeVisitors.length > 0 ? (
                  <div className="admin-visitor-btn-grid">
                    {currentThemeVisitors.map((v) => (
                      <button
                        key={v.kind}
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ minHeight: 30, padding: '4px 9px', fontSize: '0.75rem' }}
                        onClick={() => triggerVisitorNow(v.kind)}
                      >
                        <span>
                          {v.label} ({v.weight}%)
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="muted-xs">
                    Im Minimalistisch-/Cozy-Design fliegen keine regulären Theme-Besucher (nur das Tofu-Flugzeug alle 5 Min.).
                  </span>
                )}
              </div>

              <button
                type="button"
                className="text-btn"
                style={{ alignSelf: 'flex-start', padding: 0 }}
                onClick={() => setShowAllVisitors((v) => !v)}
              >
                {showAllVisitors
                  ? 'Alle 18 Besucher ausblenden ▲'
                  : 'Alle 18 Theme-Besucher testen ▼'}
              </button>

              {showAllVisitors && (
                <div className="stack-sm">
                  {allGroups.map((grpLabel) => (
                    <div key={grpLabel} className="stack-xs">
                      <span className="muted-xs" style={{ fontWeight: 700 }}>
                        {grpLabel}
                      </span>
                      <div className="admin-visitor-btn-grid">
                        {VISITOR_CATALOG.filter((v) => v.groupLabel === grpLabel).map(
                          (v) => (
                            <button
                              key={v.kind}
                              type="button"
                              className="cozy-avatar-cat-pill"
                              onClick={() => triggerVisitorNow(v.kind)}
                            >
                              {v.label} ({v.weight}%)
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {feedback && (
        <div
          className={`inline-hint ${
            feedback.type === 'ok' ? 'hint-success' : 'hint-warn'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
};
