/**
 * Streak Logic (S-2.3)
 * Non-punitive streak: missing a day pauses rather than erases cumulative streaks/Points
 */

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null; // ISO date string (YYYY-MM-DD)
  isPaused: boolean; // True if there's a gap between last activity and now
  hasGap: boolean; // True if there was ever a gap in the activity history
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface StreakConfig {
  // Extensible config for future streak customization
}

/**
 * Calculate streak state based on activity dates
 * Missing a day pauses the streak (doesn't reset it)
 * Points are never lost
 */
export function calculateStreak(activityDates: Date[], now: Date = new Date()): StreakState {
  if (activityDates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      isPaused: false,
      hasGap: false,
    };
  }

  // Sort dates and get unique days (YYYY-MM-DD)
  const uniqueDays = [...new Set(activityDates.map(d => d.toISOString().split('T')[0]))]
    .sort()
    .map(d => new Date(d + 'T00:00:00.000Z'));

  const today = now.toISOString().split('T')[0];
  const todayDate = new Date(today + 'T00:00:00.000Z');
  const yesterday = new Date(todayDate.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const lastActiveStr = uniqueDays[uniqueDays.length - 1].toISOString().split('T')[0];

  // Check if streak is paused from perspective of "now" (missed yesterday)
  const isPaused = lastActiveStr !== today && lastActiveStr !== yesterdayStr;

  // Check if there was ever a gap in history (for display purposes)
  let hasGap = false;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = uniqueDays[i - 1];
    const curr = uniqueDays[i];
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays > 1) {
      hasGap = true;
      break;
    }
  }

  // Calculate current streak (from most recent activity backwards)
  let currentStreak = 1;
  for (let i = uniqueDays.length - 2; i >= 0; i--) {
    const current = uniqueDays[i];
    const next = uniqueDays[i + 1];
    const diffDays = Math.round((next.getTime() - current.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays === 1) {
      currentStreak++;
    } else {
      break; // Gap found, streak paused
    }
  }

  // Calculate longest streak ever
  let longestStreak = 1;
  let tempStreak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = uniqueDays[i - 1];
    const curr = uniqueDays[i];
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays === 1) {
      tempStreak++;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      tempStreak = 1;
    }
  }

  return {
    currentStreak,
    longestStreak,
    lastActiveDate: lastActiveStr,
    isPaused,
    hasGap,
  };
}

/**
 * Check if a new activity today would resume or continue a streak
 */
export function wouldResumeStreak(lastActiveDate: string | null, now: Date = new Date()): boolean {
  if (!lastActiveDate) return true; // First activity starts streak

  const today = now.toISOString().split('T')[0];
  const yesterday = new Date(new Date(today + 'T00:00:00.000Z').getTime() - 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0];

  return lastActiveDate === yesterday; // Resumes if last active was yesterday
}

/**
 * Get streak display info for UI
 */
export function getStreakDisplay(streak: StreakState): {
  label: string;
  isPaused: boolean;
  canResume: boolean;
  hasGap: boolean;
} {
  if (streak.currentStreak === 0) {
    return { label: 'Start your streak!', isPaused: false, canResume: true, hasGap: false };
  }

  if (streak.isPaused) {
    return {
      label: `Streak paused at ${streak.currentStreak} days`,
      isPaused: true,
      canResume: true,
      hasGap: streak.hasGap,
    };
  }

  return {
    label: `${streak.currentStreak} day streak!`,
    isPaused: false,
    canResume: false,
    hasGap: streak.hasGap,
  };
}
