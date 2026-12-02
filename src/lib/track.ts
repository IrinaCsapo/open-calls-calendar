/**
 * Counts an action in Umami (cookieless, no personal data): e.g. track('Subscribe', { page: '/' }).
 * Does nothing if Umami isn't loaded (local dev, blockers). For links and buttons, data-umami-event attributes do the same.
 */
export function track(name: string, data?: Record<string, string>) {
  try {
    (window as unknown as { umami?: { track: (n: string, d?: Record<string, string>) => void } }).umami?.track(name, data);
  } catch { /* counting must never break the page */ }
}

/** data-umami-event attributes for a link or button: {...umamiEvent('Add to calendar', { calendar: 'Google' })} */
export const umamiEvent = (name: string, data: Record<string, string> = {}) => ({
  'data-umami-event': name,
  ...Object.fromEntries(Object.entries(data).map(([k, v]) => [`data-umami-event-${k}`, v])),
});
