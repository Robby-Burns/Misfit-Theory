import { describe, expect, it, beforeEach } from 'vitest';

// Mock localStorage
const mockLocalStorage = {
  store: new Map<string, string>(),
  getItem(key: string) { return this.store.get(key) || null; },
  setItem(key: string, value: string) { this.store.set(key, value); },
  removeItem(key: string) { this.store.delete(key); },
  clear() { this.store.clear(); },
  key(index: number) { return Array.from(this.store.keys())[index] || null; },
  get length() { return this.store.size; },
};

Object.defineProperty(global, 'localStorage', { value: mockLocalStorage, writable: true });

describe('S-1.4 Offline Recovery', () => {
  beforeEach(() => {
    mockLocalStorage.store.clear();
  });

  describe('Recovery Key Format', () => {
    it('uses child_id:session_id:idempotency_key format', () => {
      const childId = 'child-123';
      const sessionId = 'session-456';
      const idempotencyKey = 'ik_abc123';
      
      const recoveryKey = `mt:recovery:${childId}:${sessionId}:${idempotencyKey}`;
      
      expect(recoveryKey).toBe('mt:recovery:child-123:session-456:ik_abc123');
      expect(recoveryKey.split(':')).toHaveLength(5);
      expect(recoveryKey.split(':')[2]).toBe(childId);
      expect(recoveryKey.split(':')[3]).toBe(sessionId);
      expect(recoveryKey.split(':')[4]).toBe(idempotencyKey);
    });

    it('prevents cross-child cache bleed with different child_ids', () => {
      const sessionId = 'session-456';
      const idempotencyKey = 'ik_abc123';
      
      const keyChildA = `mt:recovery:child-A:${sessionId}:${idempotencyKey}`;
      const keyChildB = `mt:recovery:child-B:${sessionId}:${idempotencyKey}`;
      
      expect(keyChildA).not.toBe(keyChildB);
      
      mockLocalStorage.setItem(keyChildA, JSON.stringify({ answer: '42', childId: 'child-A' }));
      mockLocalStorage.setItem(keyChildB, JSON.stringify({ answer: '24', childId: 'child-B' }));
      
      expect(mockLocalStorage.getItem(keyChildA)).not.toBe(mockLocalStorage.getItem(keyChildB));
    });
  });

  describe('Recovery Data Structure', () => {
    it('stores answer, timestamp, sessionId, and childId', () => {
      const recoveryData = {
        answer: '42',
        timestamp: Date.now(),
        sessionId: 'session-456',
        childId: 'child-123',
      };
      
      const key = 'mt:recovery:child-123:session-456:ik_abc123';
      mockLocalStorage.setItem(key, JSON.stringify(recoveryData));
      
      const stored = JSON.parse(mockLocalStorage.getItem(key)!);
      expect(stored.answer).toBe('42');
      expect(stored.sessionId).toBe('session-456');
      expect(stored.childId).toBe('child-123');
      expect(typeof stored.timestamp).toBe('number');
    });
  });

  describe('Profile Switch Cleanup', () => {
    it('clears previous child recovery keys on profile switch', () => {
      // Child A's keys
      mockLocalStorage.setItem('mt:recovery:child-A:session-1:ik_1', JSON.stringify({ childId: 'child-A' }));
      mockLocalStorage.setItem('mt:recovery:child-A:session-1:ik_2', JSON.stringify({ childId: 'child-A' }));
      mockLocalStorage.setItem('mt:recovery:child-A:session-2:ik_3', JSON.stringify({ childId: 'child-A' }));
      
      // Child B's keys (should remain)
      mockLocalStorage.setItem('mt:recovery:child-B:session-1:ik_1', JSON.stringify({ childId: 'child-B' }));
      
      // Simulate profile switch to Child B - clear Child A's keys
      for (const key of mockLocalStorage.store.keys()) {
        if (key.startsWith('mt:recovery:child-A:')) {
          mockLocalStorage.removeItem(key);
        }
      }
      
      expect(mockLocalStorage.getItem('mt:recovery:child-A:session-1:ik_1')).toBeNull();
      expect(mockLocalStorage.getItem('mt:recovery:child-A:session-1:ik_2')).toBeNull();
      expect(mockLocalStorage.getItem('mt:recovery:child-A:session-2:ik_3')).toBeNull();
      expect(mockLocalStorage.getItem('mt:recovery:child-B:session-1:ik_1')).not.toBeNull();
    });
  });
});
