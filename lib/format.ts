// Fixed to a single locale/timezone (rather than the runtime defaults) so
// server-rendered HTML always matches client hydration, regardless of the
// server's or the browser's locale and timezone settings.
const LOCALE = "en-US";

/**
 * Formats a date. With no options, renders as zero-padded DD/MM/YYYY
 * (e.g. "01/08/2025"). Pass options for other formats (e.g. "August 2025").
 * Always reads the date in UTC, since date-only values are stored as UTC
 * midnight and a local-timezone read could shift the calendar day.
 */
export function formatDate(iso: string, options?: Intl.DateTimeFormatOptions): string {
  const date = new Date(iso);
  if (!options) {
    const day = String(date.getUTCDate()).padStart(2, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const year = date.getUTCFullYear();
    return `${day}/${month}/${year}`;
  }
  return date.toLocaleDateString(LOCALE, { ...options, timeZone: "UTC" });
}

export { LOCALE };
