 "use client";

import React, { useState, useEffect, useCallback } from 'react';
import { ParentPinGate } from './ParentPinGate';
import { ConceptHeatmap, type MasteryConcept } from './ConceptHeatmap';
import { RepresentationNotesCard, type RepresentationNote } from './RepresentationNotesCard';
import { DinnerTableCard, type DinnerPrompt } from './DinnerTableCard';
import { FamilyPrivacyPanel, type ChildProfile, type FamilySettings } from './FamilyPrivacyPanel';

interface ParentChild {
  id: string;
  displayName: string;
  gradeLevel: string;
  defaultPreset: string;
}

interface ParentDashboardData {
  children: ParentChild[];
  overview: {
    masteryCount: number;
    pointsTotal: number;
    coinsBalance: number;
    trophyCount: number;
  };
  mastery: MasteryConcept[];
  representations: RepresentationNote[];
  dinnerTable: DinnerPrompt[];
  familySettings: FamilySettings;
}

export default function ParentPage() {
  const [elevated, setElevated] = useState(false);
  const [data, setData] = useState<ParentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [error, setError] = useState('');
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);

  const checkParentSession = async () => {
    try {
      const res = await fetch('/api/parent/session', { credentials: 'include' });
      if (res.ok) {
        const session = await res.json();
        if (session.parentElevated) {
          setElevated(true);
          await loadDashboardData();
        }
      }
    } catch {
      // Not elevated
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkParentSession();
  }, []);

  const loadDashboardData = async () => {
    if (!selectedChildId) return;
    setLoading(true);
    setError('');
    try {
      const [childrenRes, overviewRes, masteryRes, representationsRes, dinnerRes, settingsRes] = await Promise.all([
        fetch('/api/parent/children', { credentials: 'include' }),
        fetch(`/api/parent/children/${selectedChildId}/overview`, { credentials: 'include' }),
        fetch(`/api/parent/children/${selectedChildId}/mastery`, { credentials: 'include' }),
        fetch(`/api/parent/children/${selectedChildId}/representations`, { credentials: 'include' }),
        fetch(`/api/parent/children/${selectedChildId}/dinner-table`, { credentials: 'include' }),
        fetch('/api/parent/settings/retention', { credentials: 'include' }),
      ]);

      if (!childrenRes.ok || !overviewRes.ok || !masteryRes.ok || !representationsRes.ok || !dinnerRes.ok || !settingsRes.ok) {
        throw new Error('Failed to load dashboard data');
      }

      const children = await childrenRes.json();
      const overview = await overviewRes.json();
      const mastery = await masteryRes.json();
      const representations = await representationsRes.json();
      const dinnerTable = await dinnerRes.json();
      const familySettings = await settingsRes.json();

      setData({
        children: children.children,
        overview,
        mastery: mastery.concepts,
        representations: representations.notes,
        dinnerTable: dinnerTable.prompts,
        familySettings: familySettings.settings,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleElevationSuccess = () => {
    setElevated(true);
    fetch('/api/parent/children', { credentials: 'include' })
      .then(r => r.json())
      .then(d => {
        if (d.children?.length > 0) {
          setSelectedChildId(d.children[0].id);
        }
      });
  };

  const handleChildSelect = useCallback((childId: string) => {
    setSelectedChildId(childId);
    setSelectedConceptId(null);
    loadDashboardData();
  }, []);

  const handleConceptClick = useCallback((concept: MasteryConcept) => {
    setSelectedConceptId(selectedConceptId === concept.id ? null : concept.id);
  }, [selectedConceptId]);

  const handleAcknowledgePrompt = async (promptId: string) => {
    if (!selectedChildId) return;
    const res = await fetch(`/api/parent/children/${selectedChildId}/dinner-table/${promptId}/ack`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to acknowledge');
    const dinnerRes = await fetch(`/api/parent/children/${selectedChildId}/dinner-table`, { credentials: 'include' });
    const dinner = await dinnerRes.json();
    setData(prev => prev ? { ...prev, dinnerTable: dinner.prompts } : null);
  };

  const handleShowAnotherPrompt = async () => {
    if (!selectedChildId) return;
    const res = await fetch(`/api/parent/children/${selectedChildId}/dinner-table/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to get new prompt');
    const dinnerRes = await fetch(`/api/parent/children/${selectedChildId}/dinner-table`, { credentials: 'include' });
    const dinner = await dinnerRes.json();
    setData(prev => prev ? { ...prev, dinnerTable: dinner.prompts } : null);
  };

  const handleUpdateChild = async (childId: string, update: Partial<ChildProfile>) => {
    const res = await fetch(`/api/parent/children/${childId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(update),
    });
    if (!res.ok) throw new Error('Failed to update child');
    const childrenRes = await fetch('/api/parent/children', { credentials: 'include' });
    const children = await childrenRes.json();
    setData(prev => prev ? { ...prev, children: children.children } : null);
  };

  const handleCreateChild = async (childData: { displayName: string; gradeLevel: string; pin: string }) => {
    const res = await fetch('/api/parent/children', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(childData),
    });
    if (!res.ok) throw new Error('Failed to create child');
    const childrenRes = await fetch('/api/parent/children', { credentials: 'include' });
    const children = await childrenRes.json();
    setData(prev => prev ? { ...prev, children: children.children } : null);
  };

  const handlePromoteChild = async (childId: string) => {
    const res = await fetch(`/api/parent/children/${childId}/promote`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to promote');
    await loadDashboardData();
  };

  const handleUpdateRetention = async (days: number) => {
    const res = await fetch('/api/parent/settings/retention', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ retentionDays: days }),
    });
    if (!res.ok) throw new Error('Failed to update retention');
    const settingsRes = await fetch('/api/parent/settings/retention', { credentials: 'include' });
    const settings = await settingsRes.json();
    setData(prev => prev ? { ...prev, familySettings: settings.settings } : null);
  };

  const handleExportChild = async (childId: string) => {
    const res = await fetch(`/api/parent/children/${childId}/export`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to export');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `child-data-${childId}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteChild = async (childId: string, confirmName: string) => {
    const res = await fetch(`/api/parent/children/${childId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ confirmName }),
    });
    if (!res.ok) throw new Error('Failed to delete');
    const childrenRes = await fetch('/api/parent/children', { credentials: 'include' });
    const children = await childrenRes.json();
    setData(prev => prev ? { ...prev, children: children.children } : null);
    if (children.children.length > 0) {
      setSelectedChildId(children.children[0].id);
    } else {
      setSelectedChildId('');
    }
  };

  const handleLockParentArea = async () => {
    await fetch('/api/auth/parent-elevate', {
      method: 'DELETE',
      credentials: 'include',
    });
    setElevated(false);
    setData(null);
    setSelectedChildId('');
    setSelectedConceptId(null);
  };

  if (loading) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-6)' }} aria-busy="true">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div style={{ width: 40, height: 40, border: '3px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Loading Parent Dashboard…</p>
        </div>
        <style jsx>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </main>
    );
  }

  if (!elevated) {
    return (
      <ParentPinGate
        onSuccess={handleElevationSuccess}
        onBackToWorkspace={() => window.location.href = '/'}
      />
    );
  }

  if (!data) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-6)' }}>
        <div style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No child profiles found. Create one to get started.</p>
        </div>
      </main>
    );
  }

  return (
    <main style={{ minHeight: '100vh', padding: 'var(--space-6)', maxWidth: '1120px', margin: '0 auto' }}>
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 'var(--space-6)',
        paddingBottom: 'var(--space-4)',
        borderBottom: '1px solid var(--border-default)',
        flexWrap: 'wrap',
        gap: 'var(--space-4)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span style={{ fontSize: '2rem' }}>👨‍👩‍👧‍👦</span>
          <div>
            <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
              Parent Dashboard
            </h1>
            <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}>
              Supportive insights for one learner at a time — no sibling rankings or surveillance.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <button
            type="button"
            onClick={handleLockParentArea}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              cursor: 'pointer',
              minHeight: 'var(--touch-target-min)',
            }}
          >
            Lock Parent Area
          </button>
        </div>
      </header>

      <nav aria-label="Child selector" style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {data.children.map(child => (
            <button
              key={child.id}
              type="button"
              onClick={() => handleChildSelect(child.id)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                backgroundColor: selectedChildId === child.id ? 'var(--accent-primary)' : 'var(--bg-surface)',
                border: `1px solid ${selectedChildId === child.id ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-full)',
                color: selectedChildId === child.id ? 'var(--text-on-accent)' : 'var(--text-primary)',
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
                cursor: 'pointer',
                minHeight: 'var(--touch-target-min)',
              }}
              aria-current={selectedChildId === child.id ? 'true' : 'false'}
            >
              {child.displayName} · {child.gradeLevel}
            </button>
          ))}
        </div>
        <p style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
          Viewing one learner at a time — no sibling rankings or timers.
        </p>
      </nav>

      {error && (
        <div role="alert" style={{
          marginBottom: 'var(--space-4)',
          padding: 'var(--space-3) var(--space-4)',
          backgroundColor: 'var(--status-high-bg)',
          border: '1px solid var(--status-high-border)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--status-high-fg)',
        }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <DinnerTableCard
            prompts={data.dinnerTable}
            onAcknowledge={handleAcknowledgePrompt}
            onShowAnother={handleShowAnotherPrompt}
          />
          <RepresentationNotesCard notes={data.representations} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <ConceptHeatmap
            concepts={data.mastery}
            onConceptClick={handleConceptClick}
            selectedConceptId={selectedConceptId ?? undefined}
          />
          <FamilyPrivacyPanel
            children={data.children.map(c => ({
              ...c,
              pointsTotal: c.id === selectedChildId ? data.overview.pointsTotal : 0,
              coinsBalance: c.id === selectedChildId ? data.overview.coinsBalance : 0,
              trophyCount: c.id === selectedChildId ? data.overview.trophyCount : 0,
              archived: false,
            }))}
            selectedChildId={selectedChildId}
            familySettings={data.familySettings}
            onUpdateChild={handleUpdateChild}
            onCreateChild={handleCreateChild}
            onPromoteChild={handlePromoteChild}
            onUpdateRetention={handleUpdateRetention}
            onExportChild={handleExportChild}
            onDeleteChild={handleDeleteChild}
            onSetSelectedChild={handleChildSelect}
          />
        </div>
      </div>
    </main>
  );
}
