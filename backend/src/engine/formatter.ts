/**
 * Converts a non-negative integer number of seconds into a "MM:SS" string.
 *
 * Examples:
 *   formatTime(0)    → "00:00"
 *   formatTime(65)   → "01:05"
 *   formatTime(3661) → "61:01"
 */
export function formatTime(seconds: number): string {
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
