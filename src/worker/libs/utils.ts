export function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

// Helper function to calculate milliseconds until next Monday at 9 AM
export function getDelayUntilNextMonday(): number {
  const now = new Date();
  const nextMonday = new Date();

  // Calculate days until Monday (0=Sunday, 1=Monday, etc.)
  const currentDay = now.getDay();
  const daysUntilMonday = currentDay === 0 ? 1 : (8 - currentDay) % 7 || 7;

  nextMonday.setDate(now.getDate() + daysUntilMonday);
  nextMonday.setHours(9, 0, 0, 0); // Set to 9:00 AM

  // If we're already past Monday 9 AM this week, schedule for next week
  if (nextMonday.getTime() <= now.getTime()) {
    nextMonday.setDate(nextMonday.getDate() + 7);
  }

  return nextMonday.getTime() - now.getTime();
}

export function getDelayMsUntil(minutes: number): number {
  const now = new Date();
  const nextDate = new Date();

  nextDate.setMinutes(now.getMinutes() + minutes);
  nextDate.setSeconds(0, 0); // Clear seconds and milliseconds

  return nextDate.getTime() - now.getTime();
}
