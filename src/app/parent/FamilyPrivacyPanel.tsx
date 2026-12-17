"use client";

import React, { useState, useEffect } from 'react';

export interface ChildProfile {
  id: string;
  displayName: string;
  gradeLevel: string;
  defaultPreset: string;
  pointsTotal: number;
  coinsBalance: number;
  trophyCount: number;
  archived: boolean;
}

export interface FamilySettings {
  retentionDays: number;
}

interface FamilyPrivacyPanelProps {
  children: ChildProfile[];
  selectedChildId: string;
  familySettings: FamilySettings;
  onUpdateChild: (childId: string, data: Partial<ChildProfile>) => Promise<void>;
  onCreateChild: (data: { displayName: string; gradeLevel: string; pin: string }) => Promise<void>;
  onPromoteChild: (childId: string) => Promise<void>;
  onUpdateRetention: (days: number) => Promise<void>;
  onExportChild: (childId: string) => Promise<void>;
  onDeleteChild: (childId: string, confirmName: string) => Promise<void>;
  onSetSelectedChild: (childId: string) => void;
}

const GRADE_LEVELS = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const RETENTION_OPTIONS = [7, 14, 30, 60, 90];

export function FamilyPrivacyPanel({
  children,
  selectedChildId,
  familySettings,
  onUpdateChild,
  onCreateChild,
  onPromoteChild,
  onUpdateRetention,
  onExportChild,
  onDeleteChild,
  onSetSelectedChild,
}: FamilyPrivacyPanelProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [createForm, setCreateForm] = useState({ displayName: '', gradeLevel: 'K', pin: '', confirmPin: '' });
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedChild = children.find(c => c.id === selectedChildId);
  const currentGradeIndex = GRADE_LEVELS.indexOf(selectedChild?.gradeLevel ?? 'K');
  const canPromote = selectedChild && currentGradeIndex < GRADE_LEVELS.length - 1 && !selectedChild.archived;
  const nextGrade = canPromote ? GRADE_LEVELS[currentGradeIndex + 1] : null;

  const clearMessages = () => { setError(''); setSuccess(''); };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    if (!createForm.displayName.trim() || !createForm.pin || createForm.pin !== createForm.confirmPin) {
      setError('Please fill all fields and ensure PINs match');
      return;
    }
    if (createForm.pin.length !== 4 || !/^\d{4}$/.test(createForm.pin)) {
      setError('PIN must be 4 digits');
      return;
    }
    setLoading('create');
    try {
      await onCreateChild({ displayName: createForm.displayName.trim(), gradeLevel: createForm.gradeLevel, pin: createForm.pin });
      setSuccess('Child profile created');
      setShowCreateModal(false);
      setCreateForm({ displayName: '', gradeLevel: 'K', pin: '', confirmPin: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create profile');
    } finally {
      setLoading(null);
    }
  };

  const handlePromoteConfirm = async () => {
    if (!selectedChild) return;
    clearMessages();
    setLoading('promote');
    try {
      await onPromoteChild(selectedChild.id);
      setSuccess(`Promoted to ${nextGrade} Grade — mastery, Points, Coins, and trophies preserved`);
      setShowPromoteModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to promote');
    } finally {
      setLoading(null);
    }
  };

  const handleExportConfirm = async () => {
    if (!selectedChild) return;
    clearMessages();
    setLoading('export');
    try {
      await onExportChild(selectedChild.id);
      setSuccess('Export downloaded');
      setShowExportModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export');
    } finally {
      setLoading(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedChild) return;
    clearMessages();
    if (deleteConfirmName !== selectedChild.displayName) {
      setError('Name must match exactly');
      return;
    }
    setLoading('delete');
    try {
      await onDeleteChild(selectedChild.id, deleteConfirmName);
      setSuccess('Child profile and data permanently deleted');
      setShowDeleteModal(false);
      setDeleteConfirmName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setLoading(null);
    }
  };

  const handleRetentionChange = async (days: number) => {
    clearMessages();
    setLoading('retention');
    try {
      await onUpdateRetention(days);
      setSuccess(`Worksheet photo retention updated to ${days} days`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update retention');
    } finally {
      setLoading(null);
    }
  };

  return (
    <section aria-labelledby="privacy-title" style={{ width: '100%' }}>
      <h2 id="privacy-title" style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
        Family & Privacy Settings
      </h2>

      {/* Messages */}
      {(error || success) && (
        <div style={{
          marginBottom: 'var(--space-4)',
          padding: 'var(--space-3) var(--space-4)',
          backgroundColor: error ? 'var(--status-high-bg)' : 'var(--status-low-bg)',
          border: `1px solid ${error ? 'var(--status-high-border)' : 'var(--status-low-border)'}`,
          borderRadius: 'var(--radius-md)',
          color: error ? 'var(--status-high-fg)' : 'var(--status-low-fg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-2)',
        }}>
          <span>{error || success}</span>
          <button onClick={clearMessages} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1.25rem', lineHeight: 1, padding: 0 }}>✕</button>
        </div>
      )}

      {/* Child Selector / Profile CRUD */}
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <h3 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--text-primary)' }}>
          Child Profiles
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
          {children.map(child => (
            <button
              key={child.id}
              type="button"
              onClick={() => onSetSelectedChild(child.id)}
              disabled={child.archived}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                backgroundColor: selectedChildId === child.id ? 'var(--accent-primary)' : 'var(--bg-surface)',
                border: `1px solid ${selectedChildId === child.id ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-full)',
                color: selectedChildId === child.id ? 'var(--text-on-accent)' : 'var(--text-primary)',
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
                cursor: child.archived ? 'not-allowed' : 'pointer',
                opacity: child.archived ? 0.5 : 1,
                minHeight: 'var(--touch-target-min)',
              }}
            >
              {child.displayName} · {child.gradeLevel}{child.archived ? ' (Archived)' : ''}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              backgroundColor: 'transparent',
              border: '1px dashed var(--border-default)',
              borderRadius: 'var(--radius-full)',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              cursor: 'pointer',
              minHeight: 'var(--touch-target-min)',
            }}
          >
            + Add Child
          </button>
        </div>

        {/* Selected Child Details */}
        {selectedChild && (
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-card)',
            padding: 'var(--space-4)',
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
              <div>
                <p style={{ margin: '0 0 4px', fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Display Name</p>
                <input
                  type="text"
                  value={selectedChild.displayName}
                  onChange={e => onUpdateChild(selectedChild.id, { displayName: e.target.value })}
                  style={{
                    width: '100%',
                    padding: 'var(--space-2) var(--space-3)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                    fontSize: 'var(--text-sm)',
                  }}
                />
              </div>
              <div>
                <p style={{ margin: '0 0 4px', fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Grade Level</p>
                <select
                  value={selectedChild.gradeLevel}
                  onChange={e => onUpdateChild(selectedChild.id, { gradeLevel: e.target.value })}
                  style={{
                    width: '100%',
                    padding: 'var(--space-2) var(--space-3)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  {GRADE_LEVELS.map(g => <option key={g} value={g}>{g === 'K' ? 'Kindergarten' : `${g}th Grade`}</option>)}
                </select>
              </div>
              <div>
                <p style={{ margin: '0 0 4px', fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Default Preset</p>
                <select
                  value={selectedChild.defaultPreset}
                  onChange={e => onUpdateChild(selectedChild.id, { defaultPreset: e.target.value })}
                  style={{
                    width: '100%',
                    padding: 'var(--space-2) var(--space-3)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  <option value="explorer">Explorer (K)</option>
                  <option value="adventurer">Adventurer (4th)</option>
                  <option value="challenger">Challenger (6th)</option>
                  <option value="studio">Studio (10th)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'center' }}>
              {/* Grade Promotion */}
              {canPromote && (
                <button
                  type="button"
                  onClick={() => setShowPromoteModal(true)}
                  disabled={loading === 'promote'}
                  style={{
                    padding: 'var(--space-2) var(--space-4)',
                    backgroundColor: 'var(--accent-primary)',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--text-on-accent)',
                    fontSize: 'var(--text-sm)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    minHeight: 'var(--touch-target-min)',
                  }}
                >
                  Promote to {nextGrade} Grade
                </button>
              )}

              {!canPromote && selectedChild.gradeLevel === '12' && (
                <span style={{
                  padding: 'var(--space-2) var(--space-4)',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-tertiary)',
                  fontSize: 'var(--text-sm)',
                }}>
                  Graduated / Grade 12 — archive year without incrementing grade
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Retention Config */}
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <h3 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--text-primary)' }}>
          Worksheet Photo Retention
        </h3>
        <p style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
          How long to keep uploaded worksheet images before automatic deletion. Default is 30 days.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {RETENTION_OPTIONS.map(days => (
            <button
              key={days}
              type="button"
              onClick={() => handleRetentionChange(days)}
              disabled={loading === 'retention' || familySettings.retentionDays === days}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                backgroundColor: familySettings.retentionDays === days ? 'var(--accent-primary)' : 'var(--bg-surface)',
                border: `1px solid ${familySettings.retentionDays === days ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-full)',
                color: familySettings.retentionDays === days ? 'var(--text-on-accent)' : 'var(--text-primary)',
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
                cursor: familySettings.retentionDays === days ? 'default' : 'pointer',
                minHeight: 'var(--touch-target-min)',
              }}
            >
              {days} days{days === 30 && ' (Default)'}
            </button>
          ))}
        </div>
      </div>

      {/* Privacy Controls */}
      <div>
        <h3 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--text-primary)' }}>
          Privacy Controls (COPPA)
        </h3>
        <p style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
          Export or permanently delete this child's data. Deletion requires typing the child's name exactly.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            disabled={loading === 'export' || !selectedChild}
            style={{
              padding: 'var(--space-3) var(--space-6)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              cursor: !selectedChild ? 'not-allowed' : 'pointer',
              minHeight: 'var(--touch-target-min)',
              opacity: !selectedChild ? 0.5 : 1,
            }}
          >
            Export Child Data (JSON)
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            disabled={loading === 'delete' || !selectedChild}
            style={{
              padding: 'var(--space-3) var(--space-6)',
              backgroundColor: 'var(--status-high-bg)',
              border: '1px solid var(--status-high-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--status-high-fg)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              cursor: !selectedChild ? 'not-allowed' : 'pointer',
              minHeight: 'var(--touch-target-min)',
              opacity: !selectedChild ? 0.5 : 1,
            }}
          >
            Delete Child Data & Photos
          </button>
        </div>
      </div>

      {/* Modals */}
      {showCreateModal && (
        <Modal onClose={() => setShowCreateModal(false)} title="Add Child Profile">
          <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <label htmlFor="create-name" style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 500, marginBottom: 'var(--space-1)' }}>Display Name</label>
              <input
                id="create-name"
                type="text"
                value={createForm.displayName}
                onChange={e => setCreateForm(prev => ({ ...prev, displayName: e.target.value }))}
                required
                style={{ width: '100%', padding: 'var(--space-2) var(--space-3)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <label htmlFor="create-grade" style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 500, marginBottom: 'var(--space-1)' }}>Grade Level</label>
              <select
                id="create-grade"
                value={createForm.gradeLevel}
                onChange={e => setCreateForm(prev => ({ ...prev, gradeLevel: e.target.value }))}
                style={{ width: '100%', padding: 'var(--space-2) var(--space-3)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
              >
                {GRADE_LEVELS.map(g => <option key={g} value={g}>{g === 'K' ? 'Kindergarten' : `${g}th Grade`}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="create-pin" style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 500, marginBottom: 'var(--space-1)' }}>PIN (4 digits)</label>
              <input
                id="create-pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                value={createForm.pin}
                onChange={e => setCreateForm(prev => ({ ...prev, pin: e.target.value }))}
                required
                style={{ width: '100%', padding: 'var(--space-2) var(--space-3)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <label htmlFor="create-pin-confirm" style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 500, marginBottom: 'var(--space-1)' }}>Confirm PIN</label>
              <input
                id="create-pin-confirm"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                value={createForm.confirmPin}
                onChange={e => setCreateForm(prev => ({ ...prev, confirmPin: e.target.value }))}
                required
                style={{ width: '100%', padding: 'var(--space-2) var(--space-3)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
              />
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ padding: 'var(--space-2) var(--space-4)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" disabled={loading === 'create'} style={{ padding: 'var(--space-2) var(--space-4)', backgroundColor: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-md)', color: 'var(--text-on-accent)', fontWeight: 600, cursor: loading === 'create' ? 'not-allowed' : 'pointer' }}>{loading === 'create' ? 'Creating…' : 'Create'}</button>
            </div>
          </form>
        </Modal>
      )}

      {showPromoteModal && selectedChild && (
        <Modal onClose={() => setShowPromoteModal(false)} title="Promote to Next Grade">
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <p style={{ margin: '0 0 var(--space-3)', color: 'var(--text-secondary)' }}>
              Promote <strong>{selectedChild.displayName}</strong> from <strong>{selectedChild.gradeLevel}</strong> to <strong>{nextGrade} Grade</strong>?
            </p>
            <div style={{
              padding: 'var(--space-3)',
              backgroundColor: 'var(--status-low-bg)',
              border: '1px solid var(--status-low-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--status-low-fg)',
              fontSize: 'var(--text-sm)',
            }}>
              <strong>✓ Preserved:</strong> 100% of concept mastery, Points, Coins, and trophy artifacts will remain intact.
              <br />
              <strong>→ Archived:</strong> Completed assignments move out of daily view but are not deleted.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setShowPromoteModal(false)} style={{ padding: 'var(--space-2) var(--space-4)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', cursor: 'pointer' }}>Cancel</button>
            <button type="button" onClick={handlePromoteConfirm} disabled={loading === 'promote'} style={{ padding: 'var(--space-2) var(--space-4)', backgroundColor: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-md)', color: 'var(--text-on-accent)', fontWeight: 600, cursor: loading === 'promote' ? 'not-allowed' : 'pointer' }}>{loading === 'promote' ? 'Promoting…' : 'Confirm Promotion'}</button>
          </div>
        </Modal>
      )}

      {showExportModal && selectedChild && (
        <Modal onClose={() => setShowExportModal(false)} title="Export Child Data">
          <p style={{ margin: '0 0 var(--space-4)', color: 'var(--text-secondary)' }}>
            Download a complete JSON archive of <strong>{selectedChild.displayName}</strong>'s data including mastery records, Points, Coins, trophies, and assignment history.
          </p>
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}>
            This action is logged in the family audit trail.
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end', marginTop: 'var(--space-4)' }}>
            <button type="button" onClick={() => setShowExportModal(false)} style={{ padding: 'var(--space-2) var(--space-4)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', cursor: 'pointer' }}>Cancel</button>
            <button type="button" onClick={handleExportConfirm} disabled={loading === 'export'} style={{ padding: 'var(--space-2) var(--space-4)', backgroundColor: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-md)', color: 'var(--text-on-accent)', fontWeight: 600, cursor: loading === 'export' ? 'not-allowed' : 'pointer' }}>{loading === 'export' ? 'Exporting…' : 'Export Data'}</button>
          </div>
        </Modal>
      )}

      {showDeleteModal && selectedChild && (
        <Modal onClose={() => { setShowDeleteModal(false); setDeleteConfirmName(''); }} title="Permanently Delete Child Data">
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <p style={{ margin: '0 0 var(--space-3)', color: 'var(--status-high-fg)' }}>
              <strong>⚠ This action cannot be undone.</strong>
            </p>
            <p style={{ margin: '0 0 var(--space-3)', color: 'var(--text-secondary)' }}>
              This will permanently delete <strong>{selectedChild.displayName}</strong>'s profile, all mastery records, Points, Coins, trophies, assignments, worksheet photos, and audit logs.
            </p>
            <label style={{ display: 'block', marginBottom: 'var(--space-2)' }}>
              <span style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--text-primary)' }}>
                Type the child's name exactly to confirm:
              </span>
              <input
                type="text"
                value={deleteConfirmName}
                onChange={e => setDeleteConfirmName(e.target.value)}
                placeholder={selectedChild.displayName}
                style={{ width: '100%', padding: 'var(--space-2) var(--space-3)', border: `1px solid ${deleteConfirmName && deleteConfirmName !== selectedChild.displayName ? 'var(--status-high-fg)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
              />
              {deleteConfirmName && deleteConfirmName !== selectedChild.displayName && (
                <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--text-xs)', color: 'var(--status-high-fg)' }}>
                  Name must match exactly: "{selectedChild.displayName}"
                </p>
              )}
            </label>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => { setShowDeleteModal(false); setDeleteConfirmName(''); }} style={{ padding: 'var(--space-2) var(--space-4)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', cursor: 'pointer' }}>Cancel</button>
            <button
              type="button"
              onClick={handleDeleteConfirm}
              disabled={loading === 'delete' || deleteConfirmName !== selectedChild.displayName}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                backgroundColor: deleteConfirmName === selectedChild.displayName ? 'var(--status-high-fg)' : 'var(--border-default)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                color: deleteConfirmName === selectedChild.displayName ? 'white' : 'var(--text-tertiary)',
                fontWeight: 600,
                cursor: deleteConfirmName === selectedChild.displayName && loading !== 'delete' ? 'pointer' : 'not-allowed',
              }}
            >
              {loading === 'delete' ? 'Deleting…' : 'Permanently Delete'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}

function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-4)',
        zIndex: 1000,
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-xl)',
          padding: 'var(--space-6)',
          maxWidth: 480,
          width: '100%',
          boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
          maxHeight: '90vh',
          overflow: 'auto',
        }}
        onClick={e => e.stopPropagation()}
      >
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
          <h2 id="modal-title" style={{ margin: 0, fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', color: 'var(--text-tertiary)', cursor: 'pointer', lineHeight: 1, padding: 'var(--space-1)' }} aria-label="Close">✕</button>
        </header>
        {children}
      </div>
    </div>
  );
}
