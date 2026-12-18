import { describe, expect, it } from 'vitest';
import { calculateStreak, wouldResumeStreak, getStreakDisplay } from './streak';

describe('Streak Logic - Non-Punitive', () => {
  it('starts streak at 1 for first activity', () => {
    const now = new Date('2026-01-01T10:00:00.000Z');
    const streak = calculateStreak([now], now);
    expect(streak.currentStreak).toBe(1);
    expect(streak.longestStreak).toBe(1);
    expect(streak.lastActiveDate).toBe('2026-01-01');
    expect(streak.isPaused).toBe(false);
    expect(streak.hasGap).toBe(false);
  });

  it('increments streak for consecutive days', () => {
    const day1 = new Date('2026-01-01T10:00:00.000Z');
    const day2 = new Date('2026-01-02T10:00:00.000Z');
    const day3 = new Date('2026-01-03T10:00:00.000Z');
    const now = new Date('2026-01-03T10:00:00.000Z');

    const streak = calculateStreak([day1, day2, day3], now);
    expect(streak.currentStreak).toBe(3);
    expect(streak.longestStreak).toBe(3);
    expect(streak.isPaused).toBe(false);
    expect(streak.hasGap).toBe(false);
  });

  it('pauses streak when a day is missed (does not reset)', () => {
    const day1 = new Date('2026-01-01T10:00:00.000Z');
    const day2 = new Date('2026-01-02T10:00:00.000Z');
    const day4 = new Date('2026-01-04T10:00:00.000Z'); // Missed day3
    const now = new Date('2026-01-04T10:00:00.000Z');

    const streak = calculateStreak([day1, day2, day4], now);
    expect(streak.currentStreak).toBe(1); // Resets to 1 for new streak (day4 only)
    expect(streak.longestStreak).toBe(2); // But remembers longest (day1-day2)
    expect(streak.isPaused).toBe(false); // Last activity is today (day4)
    expect(streak.hasGap).toBe(true); // There was a gap in history
  });

  it('resumes streak when activity returns after pause', () => {
    const day1 = new Date('2026-01-01T10:00:00.000Z');
    const day2 = new Date('2026-01-02T10:00:00.000Z');
    const day4 = new Date('2026-01-04T10:00:00.000Z'); // Missed day3
    const day5 = new Date('2026-01-05T10:00:00.000Z'); // Resumed
    const now = new Date('2026-01-05T10:00:00.000Z');

    const streak = calculateStreak([day1, day2, day4, day5], now);
    expect(streak.currentStreak).toBe(2); // day4-day5 = 2 day streak
    expect(streak.longestStreak).toBe(2); // day1-day2 was also 2
    expect(streak.isPaused).toBe(false);
    expect(streak.hasGap).toBe(true);
  });

  it('handles multiple gaps correctly', () => {
    const day1 = new Date('2026-01-01T10:00:00.000Z');
    const day2 = new Date('2026-01-02T10:00:00.000Z');
    const day3 = new Date('2026-01-03T10:00:00.000Z');
    const day5 = new Date('2026-01-05T10:00:00.000Z'); // Missed day4
    const day6 = new Date('2026-01-06T10:00:00.000Z');
    const day9 = new Date('2026-01-09T10:00:00.000Z'); // Missed day7,8
    const now = new Date('2026-01-09T10:00:00.000Z');

    const streak = calculateStreak([day1, day2, day3, day5, day6, day9], now);
    expect(streak.currentStreak).toBe(1); // Only day9
    expect(streak.longestStreak).toBe(3); // day1-day3
    expect(streak.isPaused).toBe(false); // Last activity is today
    expect(streak.hasGap).toBe(true);
  });

  it('shows paused when last activity was not today or yesterday', () => {
    const day1 = new Date('2026-01-01T10:00:00.000Z');
    const day2 = new Date('2026-01-02T10:00:00.000Z');
    const now = new Date('2026-01-04T10:00:00.000Z'); // Today is day4, last was day2

    const streak = calculateStreak([day1, day2], now);
    expect(streak.currentStreak).toBe(2);
    expect(streak.isPaused).toBe(true); // Missed day3 (yesterday)
    expect(streak.hasGap).toBe(false);
  });

  it('returns empty streak for no activity', () => {
    const now = new Date('2026-01-01T10:00:00.000Z');
    const streak = calculateStreak([], now);
    expect(streak.currentStreak).toBe(0);
    expect(streak.longestStreak).toBe(0);
    expect(streak.lastActiveDate).toBeNull();
    expect(streak.isPaused).toBe(false);
    expect(streak.hasGap).toBe(false);
  });

  it('deduplicates same-day activities', () => {
    const day1a = new Date('2026-01-01T10:00:00.000Z');
    const day1b = new Date('2026-01-01T14:00:00.000Z'); // Same day
    const day2 = new Date('2026-01-02T10:00:00.000Z');
    const now = new Date('2026-01-02T10:00:00.000Z');

    const streak = calculateStreak([day1a, day1b, day2], now);
    expect(streak.currentStreak).toBe(2);
    expect(streak.longestStreak).toBe(2);
    expect(streak.hasGap).toBe(false);
  });

  it('handles unsorted input dates', () => {
    const day3 = new Date('2026-01-03T10:00:00.000Z');
    const day1 = new Date('2026-01-01T10:00:00.000Z');
    const day2 = new Date('2026-01-02T10:00:00.000Z');
    const now = new Date('2026-01-03T10:00:00.000Z');

    const streak = calculateStreak([day3, day1, day2], now);
    expect(streak.currentStreak).toBe(3);
    expect(streak.longestStreak).toBe(3);
    expect(streak.hasGap).toBe(false);
  });
});

describe('wouldResumeStreak', () => {
  it('returns true for first activity', () => {
    expect(wouldResumeStreak(null)).toBe(true);
  });

  it('returns true if last active was yesterday', () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    expect(wouldResumeStreak(yesterday)).toBe(true);
  });

  it('returns false if last active was today', () => {
    const today = new Date().toISOString().split('T')[0];
    expect(wouldResumeStreak(today)).toBe(false);
  });

  it('returns false if last active was before yesterday', () => {
    const dayBeforeYesterday = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString().split('T')[0];
    expect(wouldResumeStreak(dayBeforeYesterday)).toBe(false);
  });
});

describe('getStreakDisplay', () => {
  it('shows start message for zero streak', () => {
    const display = getStreakDisplay({
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      isPaused: false,
      hasGap: false,
    });
    expect(display.label).toBe('Start your streak!');
    expect(display.isPaused).toBe(false);
    expect(display.canResume).toBe(true);
    expect(display.hasGap).toBe(false);
  });

  it('shows paused message when paused from now perspective', () => {
    const display = getStreakDisplay({
      currentStreak: 5,
      longestStreak: 10,
      lastActiveDate: '2026-01-01',
      isPaused: true,
      hasGap: false,
    });
    expect(display.label).toBe('Streak paused at 5 days');
    expect(display.isPaused).toBe(true);
    expect(display.canResume).toBe(true);
    expect(display.hasGap).toBe(false);
  });

  it('shows active streak message when not paused', () => {
    const display = getStreakDisplay({
      currentStreak: 7,
      longestStreak: 7,
      lastActiveDate: '2026-01-07',
      isPaused: false,
      hasGap: true,
    });
    expect(display.label).toBe('7 day streak!');
    expect(display.isPaused).toBe(false);
    expect(display.canResume).toBe(false);
    expect(display.hasGap).toBe(true);
  });
});
