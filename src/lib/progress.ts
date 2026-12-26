/** Total points needed to reach a level: 0, 100, 300, 600, 1000, ... */
export const pointsForLevel = (level: number) => 50 * level * (level - 1);

export function levelFor(points: number) {
  let level = 1;
  while (pointsForLevel(level + 1) <= points) level++;
  const floor = pointsForLevel(level);
  const next = pointsForLevel(level + 1);
  return { level, next, remaining: next - points, ratio: (points - floor) / (next - floor) };
}

/** Calendar day in Jakarta as YYYY-MM-DD. */
export const jakartaDay = (date = new Date()) =>
  new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86400_000).toISOString().slice(0, 10);

/** A streak stays alive until a full day passes without activity. */
export function streaks(days: Iterable<string>, today: string) {
  const set = new Set(days);
  let current = 0;
  for (let d = set.has(today) ? today : addDays(today, -1); set.has(d); d = addDays(d, -1)) current++;
  let longest = 0;
  for (const d of set) {
    if (set.has(addDays(d, -1))) continue;
    let n = 1;
    while (set.has(addDays(d, n))) n++;
    longest = Math.max(longest, n);
  }
  return { current, longest };
}

export const practicePoints = (full: number, hintsOpened: number, solutionSeen: boolean) =>
  solutionSeen ? 0 : Math.max(full / 2, full - 2 * hintsOpened);
