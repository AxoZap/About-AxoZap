import type { Internship } from '../types/internship';
import { overallStatus } from './internship.ts';

export function uniqueActivePortalUrls(internships: Internship[]): string[] {
  const urls = new Set<string>();

  for (const internship of internships) {
    // Only current application stages and bookmarks are eligible. This also
    // excludes legacy/imported Accepted records without changing stored data.
    if (!['Applied', 'OA', 'Interview Round', 'Bookmarked'].includes(internship.status)) continue;
    const status = overallStatus(internship);
    if (status !== 'Applied' && status !== 'Bookmarked') continue;
    if (!internship.portalUrl?.trim()) continue;

    try {
      const url = new URL(internship.portalUrl.trim());
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        // URL normalizes host casing and default ports. Keep paths, queries,
        // and hashes because portals can use each to identify an application.
        urls.add(url.href);
      }
    } catch {
      // Imported records may contain incomplete URLs.
    }
  }

  return [...urls];
}
