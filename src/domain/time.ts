export function pad(value: number) {
  return String(value).padStart(2, '0');
}

export function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function minutesFromMs(ms: number) {
  return Math.max(0, Math.round(ms / 60000));
}

export function nowIso() {
  return new Date().toISOString();
}

export function localTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function dateKeyFor(date: Date, timeZone = localTimeZone()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function isSameDateKey(a: string | undefined, b: string | undefined) {
  return Boolean(a && b && a === b);
}

export function minutesSince(startIso: string, now = Date.now()) {
  return minutesFromMs(now - Date.parse(startIso));
}
