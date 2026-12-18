import type { Internship } from '../types/internship';
import { overallStatus } from './internship.ts';

export function normalizePortalUrl(value: string): { key: string; url: string } | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

    if (url.hostname === 'my.greenhouse.io') {
      return { key: 'https://my.greenhouse.io/dashboard', url: 'https://my.greenhouse.io/dashboard' };
    }

    if (url.hostname.endsWith('.myworkdayjobs.com')) {
      const dashboard = url.pathname.match(/^\/(?:(\w{2}-\w{2})\/)?([^/]+)\/(?:login|userhome)\/?$/i);
      if (dashboard) {
        const [, locale, site] = dashboard;
        url.protocol = 'https:';
        url.pathname = `/${locale || 'en-US'}/${site}/userHome`;
        url.search = '';
        url.hash = '';
        // Locale, site-name casing and login vs. userHome share one dashboard.
        return { key: `${url.origin}/workday/${site.toLowerCase()}`, url: url.href };
      }
    }

    if (url.hostname.endsWith('.icims.com') && /^\/jobs\/(?:login|dashboard)\/?$/i.test(url.pathname)) {
      url.protocol = 'https:';
      url.pathname = '/jobs/dashboard';
      url.search = '';
      url.hash = '';
    }

    // Other sites can use paths, parameters and hashes for employer accounts
    // or application routes, so their complete URL identifies the destination.
    return { key: url.href, url: url.href };
  } catch {
    return null;
  }
}

export function uniqueActivePortalUrls(internships: Internship[]): string[] {
  const urls = new Map<string, string>();

  for (const internship of internships) {
    // Only current application stages and bookmarks are eligible. This also
    // excludes legacy/imported Accepted records without changing stored data.
    if (!['Applied', 'OA', 'Interview Round', 'Bookmarked'].includes(internship.status)) continue;
    const status = overallStatus(internship);
    if (status !== 'Applied' && status !== 'Bookmarked') continue;
    if (!internship.portalUrl?.trim()) continue;

    const destination = normalizePortalUrl(internship.portalUrl);
    if (destination && !urls.has(destination.key)) {
      urls.set(destination.key, destination.url);
    }
  }

  return [...urls.values()];
}
