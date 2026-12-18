"use client";

import React, { useEffect, useState } from 'react';
import { TrophyRoom } from '@/components/economy';
import type { Trophy } from '@/components/economy';

export default function TrophyRoomPage() {
  const [trophies, setTrophies] = useState<Trophy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTrophies() {
      try {
        const response = await fetch('/api/economy/trophies');
        if (!response.ok) {
          if (response.status === 401) {
            window.location.href = '/';
            return;
          }
          throw new Error('Failed to load trophies');
        }
        const data = await response.json();
        setTrophies(data.trophies || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load trophies');
      } finally {
        setLoading(false);
      }
    }
    fetchTrophies();
  }, []);

  if (loading) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', gap: '16px' }}>
        <div style={{ fontSize: '48px' }}>🏆</div>
        <div style={{ color: 'var(--text-tertiary)' }}>Loading your trophy room...</div>
      </main>
    );
  }

  if (error) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', gap: '16px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px' }}>⚠️</div>
        <h1 style={{ color: 'var(--text-primary)', margin: 0 }}>Unable to Load Trophies</h1>
        <p style={{ color: 'var(--text-secondary)', margin: '8px 0 0 0', maxWidth: '400px' }}>{error}</p>
        <button
          onClick={() => window.location.reload()}
          style={{
            marginTop: '16px',
            padding: '12px 24px',
            backgroundColor: 'var(--color-primary)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '1rem',
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          Try Again
        </button>
      </main>
    );
  }

  return (
    <main style={{ minHeight: '100vh', padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
      <header style={{ marginBottom: '24px' }}>
        <h1 style={{ margin: '0 0 8px 0', fontSize: '2rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Trophy Room
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          Your permanent collection of achievements. Trophies are never lost!
        </p>
      </header>
      <TrophyRoom trophies={trophies} />
    </main>
  );
}
