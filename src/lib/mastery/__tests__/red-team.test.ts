import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { SpacedRepetitionScheduler, SchedulerInput, RetrievalHistoryEntry } from '../spaced-repetition';

const createHistory = (entries: Partial<RetrievalHistoryEntry>[]): RetrievalHistoryEntry[] => {
  const baseTime = new Date('2026-01-15T10:00:00Z').getTime();
  return entries.map((entry, i) => ({
    timestamp: new Date(baseTime - (entries.length - i) * 86400000),
    isCorrect: entry.isCorrect ?? true,
    hintsUsed: entry.hintsUsed ?? 0,
    wasDelayed: entry.wasDelayed ?? false,
    statusBefore: entry.statusBefore ?? 'developing',
    ...entry,
  }));
};

describe('S-2.1 Red Team / Adversarial Tests', () => {
  let scheduler: SpacedRepetitionScheduler;

  beforeEach(() => {
    vi.resetModules();
  });

  describe('Scheduler Manipulation', () => {
    it('negative accuracy -> safe 1-day fallback', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: -1,
        hintReliance: 0,
        confidence: 50,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(1);
      expect(result.reasons).toContain('Scheduler error - safe fallback to 1 day');
    });

    it('hint reliance > 1 -> safe 1-day fallback', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 2.0,
        confidence: 90,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(1);
      expect(result.reasons).toContain('Scheduler error - safe fallback to 1 day');
    });

    it('NaN accuracy -> safe 1-day fallback', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: NaN,
        hintReliance: 0.1,
        confidence: 80,
        retrievalHistory: createHistory([{ isCorrect: true, hintsUsed: 0 }]),
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(1);
      expect(result.reasons).toContain('Scheduler error - safe fallback to 1 day');
    });

    it('confidence out of range -> safe 1-day fallback', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0.1,
        confidence: 150,
        retrievalHistory: createHistory([{ isCorrect: true, hintsUsed: 0 }]),
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(1);
      expect(result.reasons).toContain('Scheduler error - safe fallback to 1 day');
    });
  });

  describe('Response Time Collected But Ignored', () => {
    it('extreme response time (5-10 min) does not penalize interval', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.95,
        hintReliance: 0,
        confidence: 95,
        retrievalHistory: createHistory([
          { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered', responseTimeMs: 300000 },
          { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered', responseTimeMs: 600000 },
        ]),
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBeGreaterThan(14);
      expect(result.reasons).not.toContainEqual(expect.stringMatching(/response|slow/i));
    });

    it('NaN response time in history does not cause error', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0,
        confidence: 90,
        retrievalHistory: createHistory([
          { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered', responseTimeMs: NaN },
        ]),
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBeGreaterThan(14);
    });
  });

  describe('Hint Reliance Penalty Capped at 50%', () => {
    it('100% hint reliance -> max 50% penalty (0.5x)', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 1.0,
        confidence: 80,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBeGreaterThanOrEqual(1);
      expect(result.intervalDays).toBeLessThanOrEqual(14);
      expect(result.reasons).toContain('Hint reliance detected - shortened interval');
      expect(result.reasons).toContain('High hint reliance - shortened interval');
    });

    it('hint reliance 0.6 -> 50% penalty', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0.6,
        confidence: 80,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBeGreaterThanOrEqual(1);
      expect(result.intervalDays).toBeLessThanOrEqual(14);
    });
  });

  describe('Failed Delayed Retrieval Transition', () => {
    it('mastered -> needs_review with 1-day interval on failed delayed retrieval', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0,
        confidence: 90,
        retrievalHistory: createHistory([
          { isCorrect: false, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
        ]),
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.newStatus).toBe('needs_review');
      expect(result.intervalDays).toBe(1);
      expect(result.reasons).toContain('Failed delayed retrieval - reset to needs_review');
    });

    it('only most recent delayed retrieval matters for transition', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0,
        confidence: 90,
        retrievalHistory: createHistory([
          { isCorrect: false, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
          { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
        ]),
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.newStatus).toBe('mastered');
    });
  });

  describe('Unseen Concept Exclusion', () => {
    it('unseen concepts excluded from review queue (null interval, null nextReviewAt)', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'unseen',
        independentAccuracy: null,
        hintReliance: null,
        confidence: null,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.newStatus).toBe('unseen');
      expect(result.intervalDays).toBeNull();
      expect(result.nextReviewAt).toBeNull();
      expect(result.reasons).toContain('Unseen concepts not scheduled for review');
    });
  });

  describe('Interval Clamping', () => {
    it('max interval clamped to 30 days', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'maintenance',
        independentAccuracy: 1.0,
        hintReliance: 0,
        confidence: 100,
        retrievalHistory: createHistory([
          { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'maintenance' },
          { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'maintenance' },
          { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'maintenance' },
        ]),
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBeLessThanOrEqual(30);
      expect(result.intervalDays).toBeGreaterThanOrEqual(1);
    });

    it('min interval clamped to 1 day', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'developing',
        independentAccuracy: 0.1,
        hintReliance: 0.8,
        confidence: 10,
        retrievalHistory: createHistory([
          { isCorrect: false, hintsUsed: 3, wasDelayed: true, statusBefore: 'developing' },
          { isCorrect: false, hintsUsed: 3, wasDelayed: true, statusBefore: 'developing' },
        ]),
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(1);
    });
  });

  describe('Boundary Conditions', () => {
    it('exactly 90% accuracy -> excellent (2.0x)', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0,
        confidence: 90,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(14);
    });

    it('exactly 75% accuracy -> good (1.5x)', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.75,
        hintReliance: 0,
        confidence: 75,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(11);
    });

    it('exactly 60% accuracy -> neutral (1.0x)', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.6,
        hintReliance: 0,
        confidence: 60,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(7);
    });

    it('exactly 10% hint reliance -> no penalty (1.0x)', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0.1,
        confidence: 90,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(14);
    });

    it('exactly 30% hint reliance -> 15% penalty (0.85x)', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0.3,
        confidence: 90,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(12);
    });

    it('exactly 50% hint reliance -> 30% penalty (0.7x)', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'test',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0.5,
        confidence: 90,
        retrievalHistory: [],
        now: new Date(),
      };
      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(10);
    });
  });
});
