import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Internship } from '../types/internship';
import { uniqueActivePortalUrls } from '../utils/portals';

interface OpenPortalsButtonProps {
  internships: Internship[];
  disabled?: boolean;
}

export function OpenPortalsButton({ internships, disabled }: OpenPortalsButtonProps) {
  const urls = useMemo(() => uniqueActivePortalUrls(internships), [internships]);
  const [openedUrls, setOpenedUrls] = useState<string[]>([]);
  const [blocked, setBlocked] = useState(false);
  const remainingUrls = urls.filter(url => !openedUrls.includes(url));
  const retrying = blocked && remainingUrls.length > 0;
  const urlsToOpen = retrying ? remainingUrls : urls;

  function openPortals() {
    const opened = retrying ? [...openedUrls] : [];
    let wasBlocked = false;

    // Run synchronously from the click so browser popup permission applies.
    for (const url of urlsToOpen) {
      const tab = window.open('about:blank', '_blank');
      if (!tab) {
        wasBlocked = true;
        break;
      }

      try {
        // Sever the opener before navigating. The noopener window feature
        // returns null even on success, which prevents detecting blocked tabs.
        tab.opener = null;
        tab.location.replace(url);
        opened.push(url);
      } catch {
        tab.close();
        wasBlocked = true;
        break;
      }
    }

    setOpenedUrls(opened);
    setBlocked(wasBlocked);
  }

  return <div className="flex flex-col items-start gap-2">
    <button
      type="button"
      onClick={openPortals}
      disabled={disabled || urlsToOpen.length === 0}
      title="Open unique portals for all Applied and Bookmarked applications in new tabs"
      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <ExternalLink className="h-4 w-4" />
      {retrying ? 'Open remaining' : 'Open portals'} ({urlsToOpen.length})
    </button>
    {retrying && <p role="status" className="max-w-72 text-xs leading-relaxed text-amber-200">
      {remainingUrls.length} {remainingUrls.length === 1 ? 'portal remains' : 'portals remain'}. Allow pop-ups for this site, then click Open remaining.
    </p>}
  </div>;
}
