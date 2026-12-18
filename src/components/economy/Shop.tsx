"use client";

import React, { useState } from 'react';

export interface ShopItem {
  id: string;
  key: string;
  name: string;
  description: string;
  price: number; // in Coins
  category: 'theme' | 'audio';
  preview?: string; // CSS variable preview or audio preview URL
  owned: boolean;
}

interface ShopProps {
  items: ShopItem[];
  coins: number;
  onPurchase: (itemKey: string, idempotencyKey: string) => Promise<void>;
  className?: string;
  disabled?: boolean;
}

/**
 * Shop - Theme/audio unlocks grid (Coins only, no real-world coupons)
 * Displays unlockable items with Coin prices
 * Purchases are idempotent
 */
export function Shop({ items, coins, onPurchase, className = '', disabled = false }: ShopProps) {
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handlePurchase = async (item: ShopItem) => {
    if (item.owned) return;
    if (coins < item.price) return;
    if (purchasing) return;

    setPurchasing(item.key);
    setError(null);
    setSuccess(null);

    // Generate idempotency key for this purchase
    const idempotencyKey = `purchase_${item.key}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    try {
      await onPurchase(item.key, idempotencyKey);
      setSuccess(`Unlocked ${item.name}!`);
      // The parent should refresh the items/coins after purchase
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Purchase failed. Please try again.');
    } finally {
      setPurchasing(null);
    }
  };

  const themeItems = items.filter((item) => item.category === 'theme');
  const audioItems = items.filter((item) => item.category === 'audio');

  if (items.length === 0) {
    return (
      <section
        className={`shop ${className}`}
        aria-label="Shop"
        style={{
          minHeight: '200px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '16px',
          padding: '24px',
        }}
      >
        <div
          style={{
            fontSize: '48px',
            lineHeight: 1,
            opacity: 0.5,
          }}
          aria-hidden="true"
        >
          🛍️
        </div>
        <h2 style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '1.25rem' }}>
          Shop
        </h2>
        <p style={{ color: 'var(--text-tertiary)', margin: 0, textAlign: 'center', maxWidth: '300px' }}>
          No items available right now. Check back later!
        </p>
      </section>
    );
  }

  return (
    <section className={`shop ${className}`} aria-label="Shop" style={{ padding: '16px' }}>
      {/* Coins balance display */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px',
          padding: '12px 16px',
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
        }}
      >
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Your Coins:
        </span>
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '1.25rem',
            fontWeight: 700,
            color: 'var(--color-primary)',
          }}
          aria-live="polite"
        >
          <span aria-hidden="true">🪙</span>
          {coins}
        </span>
      </div>

      {/* Error/Success messages */}
      {error && (
        <div
          role="alert"
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            backgroundColor: 'var(--color-error)15',
            border: '1px solid var(--color-error)40',
            borderRadius: '8px',
            color: 'var(--color-error)',
            fontSize: '0.875rem',
          }}
        >
          {error}
        </div>
      )}
      {success && (
        <div
          role="status"
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            backgroundColor: 'var(--color-success)15',
            border: '1px solid var(--color-success)40',
            borderRadius: '8px',
            color: 'var(--color-success)',
            fontSize: '0.875rem',
          }}
        >
          {success}
        </div>
      )}

      {/* Theme unlocks */}
      {themeItems.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <h3
            style={{
              margin: '0 0 12px 0',
              fontSize: '1rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
            }}
          >
            Themes
          </h3>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
              gap: '12px',
            }}
            role="list"
            aria-label="Theme unlocks"
          >
            {themeItems.map((item) => (
              <ShopItemCard
                key={item.id}
                item={item}
                coins={coins}
                purchasing={purchasing === item.key}
                onPurchase={handlePurchase}
                disabled={disabled}
              />
            ))}
          </div>
        </div>
      )}

      {/* Audio unlocks */}
      {audioItems.length > 0 && (
        <div>
          <h3
            style={{
              margin: '0 0 12px 0',
              fontSize: '1rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
            }}
          >
            Audio Packs
          </h3>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
              gap: '12px',
            }}
            role="list"
            aria-label="Audio unlocks"
          >
            {audioItems.map((item) => (
              <ShopItemCard
                key={item.id}
                item={item}
                coins={coins}
                purchasing={purchasing === item.key}
                onPurchase={handlePurchase}
                disabled={disabled}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

interface ShopItemCardProps {
  item: ShopItem;
  coins: number;
  purchasing: boolean;
  onPurchase: (item: ShopItem) => void;
  disabled: boolean;
}

function ShopItemCard({ item, coins, purchasing, onPurchase, disabled }: ShopItemCardProps) {
  const canAfford = coins >= item.price;
  const isDisabled = disabled || purchasing || item.owned || !canAfford;

  return (
    <article
      role="listitem"
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: '16px',
        backgroundColor: item.owned ? 'var(--color-success)10' : 'var(--bg-elevated)',
        border: `1px solid ${item.owned ? 'var(--color-success)40' : 'var(--border-default)'}`,
        borderRadius: '12px',
        opacity: isDisabled && !item.owned ? 0.6 : 1,
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      }}
    >
      <div
        style={{
          fontSize: '32px',
          lineHeight: 1,
          textAlign: 'center',
          marginBottom: '12px',
          opacity: item.owned ? 0.7 : 1,
        }}
        aria-hidden="true"
      >
        {item.preview || (item.category === 'theme' ? '🎨' : '🔊')}
      </div>
      <h4
        style={{
          margin: '0 0 4px 0',
          fontSize: '0.875rem',
          fontWeight: 600,
          color: 'var(--text-primary)',
          textAlign: 'center',
          wordBreak: 'break-word',
        }}
      >
        {item.name}
        {item.owned && <span style={{ marginLeft: '4px', fontSize: '0.75rem' }}>✓</span>}
      </h4>
      <p
        style={{
          margin: '0 0 12px 0',
          fontSize: '0.75rem',
          color: 'var(--text-tertiary)',
          textAlign: 'center',
          flex: 1,
        }}
      >
        {item.description}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            fontSize: '0.875rem',
            fontWeight: 600,
            color: canAfford ? 'var(--text-primary)' : 'var(--color-error)',
          }}
        >
          <span aria-hidden="true">🪙</span>
          {item.price}
        </div>
        {item.owned ? (
          <button
            disabled
            style={{
              padding: '8px 12px',
              backgroundColor: 'var(--color-success)20',
              color: 'var(--color-success)',
              border: '1px solid var(--color-success)40',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: 'default',
            }}
            aria-label={`${item.name} already owned`}
          >
            Owned
          </button>
        ) : (
          <button
            onClick={() => onPurchase(item)}
            disabled={isDisabled}
            style={{
              padding: '8px 12px',
              backgroundColor: canAfford ? 'var(--color-primary)' : 'var(--bg-surface)',
              color: canAfford ? 'white' : 'var(--text-tertiary)',
              border: canAfford ? 'none' : '1px solid var(--border-default)',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: canAfford ? 'pointer' : 'not-allowed',
              minHeight: '44px', // Touch target
            }}
            aria-label={`${canAfford ? 'Buy' : 'Cannot afford'} ${item.name} for ${item.price} coins${item.owned ? ' (already owned)' : ''}`}
            aria-disabled={isDisabled}
            aria-pressed={purchasing}
          >
            {purchasing ? 'Unlocking...' : canAfford ? 'Unlock' : 'Insufficient Coins'}
          </button>
        )}
      </div>
    </article>
  );
}

export default Shop;
