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

describe('S-2.1 Spaced Repetition Scheduler', () => {
  let scheduler: SpacedRepetitionScheduler;

  beforeEach(() => {
    vi.resetModules();
  });

  describe('AC-2.1.1: Dynamic intervals based on retrieval accuracy and hint reliance (no response time penalty)', () => {
    it('accurate history with zero hints -> extends interval significantly', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const history = createHistory([
        { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
        { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
        { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
      ]);

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'mastered',
        independentAccuracy: 0.95,
        hintReliance: 0.0,
        confidence: 95,
        retrievalHistory: history,
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.nextReviewAt).not.toBeNull();
      expect(result.nextReviewAt!.getTime()).toBeGreaterThan(input.now.getTime() + 14 * 86400000);
      expect(result.intervalDays).toBeGreaterThan(14);
      expect(result.reasons).toContain('High accuracy, no hints - extended interval');
    });

    it('accurate history with hints -> shorter interval than hint-free', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const history = createHistory([
        { isCorrect: true, hintsUsed: 1, wasDelayed: true, statusBefore: 'mastered' },
        { isCorrect: true, hintsUsed: 2, wasDelayed: true, statusBefore: 'mastered' },
        { isCorrect: true, hintsUsed: 1, wasDelayed: true, statusBefore: 'mastered' },
      ]);

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'mastered',
        independentAccuracy: 0.85,
        hintReliance: 0.35,
        confidence: 80,
        retrievalHistory: history,
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBeLessThan(14);
      expect(result.reasons).toContain('Hint reliance detected - shortened interval');
    });

    it('inaccurate history -> resets to needs_review with short interval', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const history = createHistory([
        { isCorrect: false, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
        { isCorrect: false, hintsUsed: 1, wasDelayed: true, statusBefore: 'mastered' },
      ]);

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'mastered',
        independentAccuracy: 0.45,
        hintReliance: 0.2,
        confidence: 50,
        retrievalHistory: history,
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.newStatus).toBe('needs_review');
      expect(result.intervalDays).toBeLessThanOrEqual(3);
      expect(result.reasons).toContain('Failed delayed retrieval - reset to needs_review');
    });

    it('hint-heavy history -> intervals shorten progressively', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const history = createHistory([
        { isCorrect: true, hintsUsed: 3, wasDelayed: false, statusBefore: 'developing' },
        { isCorrect: true, hintsUsed: 2, wasDelayed: false, statusBefore: 'developing' },
        { isCorrect: true, hintsUsed: 3, wasDelayed: false, statusBefore: 'developing' },
      ]);

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'developing',
        independentAccuracy: 0.6,
        hintReliance: 0.65,
        confidence: 55,
        retrievalHistory: history,
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBeLessThanOrEqual(3);
      expect(result.reasons).toContain('High hint reliance - shortened interval');
    });

    it('mixed accuracy/hints -> weighted interval calculation', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const history = createHistory([
        { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
        { isCorrect: false, hintsUsed: 1, wasDelayed: true, statusBefore: 'mastered' },
        { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
      ]);

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'mastered',
        independentAccuracy: 0.75,
        hintReliance: 0.15,
        confidence: 70,
        retrievalHistory: history,
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBeGreaterThan(1);
      expect(result.intervalDays).toBeLessThan(14);
    });

    it('ignores response time - no penalty for slow answers', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const history = createHistory([
        { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered', responseTimeMs: 120000 },
        { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered', responseTimeMs: 180000 },
      ]);

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0.0,
        confidence: 90,
        retrievalHistory: history,
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBeGreaterThan(14);
      expect(result.reasons).not.toContain('response time');
      expect(result.reasons).not.toContain('slow');
    });
  });

  describe('Failure paths', () => {
    it('unseen concepts excluded from spaced-repetition review queues', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'unseen',
        independentAccuracy: null,
        hintReliance: null,
        confidence: null,
        retrievalHistory: [],
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.newStatus).toBe('unseen');
      expect(result.intervalDays).toBeNull();
      expect(result.nextReviewAt).toBeNull();
      expect(result.reasons).toContain('Unseen concepts not scheduled for review');
    });

    it('scheduler calculation error defaults safely to 1-day review interval', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'mastered',
        independentAccuracy: NaN,
        hintReliance: 0.1,
        confidence: 80,
        retrievalHistory: createHistory([{ isCorrect: true, hintsUsed: 0 }]),
        now: new Date('2026-01-15T10:01:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.intervalDays).toBe(1);
      expect(result.nextReviewAt).not.toBeNull();
      expect(result.nextReviewAt!.getTime()).toBe(input.now.getTime() + 86400000);
      expect(result.reasons).toContain('Scheduler error - safe fallback to 1 day');
    });

    it('handles empty retrieval history gracefully', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'developing',
        independentAccuracy: 0.7,
        hintReliance: 0.2,
        confidence: 65,
        retrievalHistory: [],
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.nextReviewAt).not.toBeNull();
      expect(result.intervalDays).toBeGreaterThan(0);
    });
  });

  describe('Status transitions', () => {
    it('mastered -> needs_review on failed delayed retrieval', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const history = createHistory([
        { isCorrect: false, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
      ]);

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'mastered',
        independentAccuracy: 0.3,
        hintReliance: 0.1,
        confidence: 40,
        retrievalHistory: history,
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.newStatus).toBe('needs_review');
      expect(result.reasons).toContain('Failed delayed retrieval - reset to needs_review');
    });

    it('maintains mastered status on successful delayed retrieval', async () => {
      const { createSpacedRepetitionScheduler } = await import('../spaced-repetition');
      scheduler = createSpacedRepetitionScheduler();

      const history = createHistory([
        { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
        { isCorrect: true, hintsUsed: 0, wasDelayed: true, statusBefore: 'mastered' },
      ]);

      const input: SchedulerInput = {
        conceptId: 'concept-1',
        currentStatus: 'mastered',
        independentAccuracy: 0.9,
        hintReliance: 0.05,
        confidence: 92,
        retrievalHistory: history,
        now: new Date('2026-01-15T10:00:00Z'),
      };

      const result = await scheduler.scheduleNextReview(input);

      expect(result.newStatus).toBe('mastered');
    });
  });
});
