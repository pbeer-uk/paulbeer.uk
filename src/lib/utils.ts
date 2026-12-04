import { SITE } from '../data/site';

/** Format date in crisp ISO-8601 style (2026-12-03) for tabular Bauhaus lists. */
export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Format date in UK English long style (3 December 2026) for article headers. */
export function formatUkDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** Estimate reading time in whole minutes (minimum 1 min) from raw Markdown/MDX body. */
export function estimateReadingTime(rawBody: string | undefined): {
  minutes: number;
  words: number;
} {
  if (!rawBody) return { minutes: 1, words: 0 };
  const plainText = rawBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_\-[\]()]/g, ' ')
    .trim();
  const words = plainText ? plainText.split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.round(words / 225));
  return { minutes, words };
}

/** Ensure canonical URL always uses SITE.url with consistent trailing slash (except file extensions). */
export function buildCanonicalUrl(pathname: string, override?: string): string {
  if (override) return override;
  const hasFileExtension = /\.[a-z0-9]+$/i.test(pathname);
  const normalised =
    pathname === '/' || hasFileExtension
      ? pathname
      : pathname.endsWith('/')
        ? pathname
        : `${pathname}/`;
  return new URL(normalised, SITE.url).toString();
}

/** Zero-pad index numbers (01, 02, ...) for Bauhaus tabular alignment. */
export function formatIndex(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export const LAB_STATUS_LABELS: Record<'active' | 'shipped' | 'experiment' | 'archived', string> = {
  active: 'Active',
  shipped: 'Shipped',
  experiment: 'Experiment',
  archived: 'Archived',
};
