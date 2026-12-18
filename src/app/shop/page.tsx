"use client";

import React, { useEffect, useState } from 'react';
import { Shop } from '@/components/economy';
import type { ShopItem } from '@/components/economy';

export default function ShopPage() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [coins, setCoins] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchShop() {
      try {
        const response = await fetch('/api/economy/shop');
        if (!response.ok) {
          if (response.status === 401) {
            window.location.href = '/';
            return;
          }
          throw new Error('Failed to load shop');
        }
        const data = await response.json();
        setItems(data.items || []);
        setCoins(data.coins || 0);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load shop');
      } finally {
        setLoading(false);
      }
    }
    fetchShop();
  }, []);

  const handlePurchase = async (itemKey: string, idempotencyKey: string) => {
    const response = await fetch('/api/economy/purchase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemKey, idempotencyKey }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Purchase failed');
    }
    // Refresh shop data after successful purchase
    const shopResponse = await fetch('/api/economy/shop');
    if (shopResponse.ok) {
      const data = await shopResponse.json();
      setItems(data.items || []);
      setCoins(data.coins || 0);
    }
  };

  if (loading) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', gap: '16px' }}>
        <div style={{ fontSize: '48px' }}>🛍️</div>
        <div style={{ color: 'var(--text-tertiary)' }}>Loading the shop...</div>
      </main>
    );
  }

  if (error) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', gap: '16px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px' }}>⚠️</div>
        <h1 style={{ color: 'var(--text-primary)', margin: 0 }}>Unable to Load Shop</h1>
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ margin: '0 0 8px 0', fontSize: '2rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Shop
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              Spend your Coins on themes and audio packs. No real-world coupons!
            </p>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: '10px',
              fontSize: '1.25rem',
              fontWeight: 700,
              color: 'var(--color-primary)',
            }}
          >
            <span aria-hidden="true">🪙</span>
            {coins}
          </div>
        </div>
      </header>
      <Shop items={items} coins={coins} onPurchase={handlePurchase} />
    </main>
  );
}
