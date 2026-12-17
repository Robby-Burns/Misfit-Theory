"use client";

import React, { useState, useEffect } from 'react';
import { type Preferences } from '@/components/personalization/ThemeProvider';
import { ThemeProvider } from '@/components/personalization/ThemeProvider';
import { PersonalizationStudio } from '@/components/personalization/PersonalizationStudio';

export default function PersonalizationPage() {
  const [childGrade, setChildGrade] = useState<string>('K');
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In a real implementation, this would come from the session context
    // For now, we'll use mock data or fetch from API
    const init = async () => {
      try {
        const res = await fetch('/api/preferences');
        if (res.ok) {
          const data = await res.json();
          setPreferences(data.preferences);
          // Infer grade from preset
          const presetGradeMap: Record<string, string> = {
            explorer: 'K',
            adventurer: '4',
            challenger: '6',
            studio: '10',
          };
          setChildGrade(presetGradeMap[data.preferences?.preset] ?? 'K');
        }
      } catch {
        // Ignore errors, use defaults
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  if (loading) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-6)' }} aria-busy="true">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div style={{ width: 40, height: 40, border: '3px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Loading personalization…</p>
        </div>
        <style jsx>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </main>
    );
  }

  return (
    <ThemeProvider
      initialPreferences={preferences ? { ...preferences, updatedAt: new Date().toISOString() } : null}
      childGrade={childGrade}
    >
      <PersonalizationStudio />
    </ThemeProvider>
  );
}
