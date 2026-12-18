import test from 'node:test';
import assert from 'node:assert/strict';
import { uniqueActivePortalUrls } from '../src/utils/portals.ts';

const application = (status, portalUrl, extra = {}) => ({ status, portalUrl, ...extra });

test('opens active stages and bookmarks while excluding every closed or accepted outcome', () => {
  const active = ['Applied', 'OA', 'Interview Round', 'Bookmarked'];
  const records = active.map((status, index) => application(status, `https://portal.example/active/${index}`));
  records.push(
    application('Offer', 'https://portal.example/offer'),
    application('Withdrawn', 'https://portal.example/withdrawn'),
    application('Removed', 'https://portal.example/removed'),
    application('Accepted', 'https://portal.example/accepted'),
    application('Rejected', 'https://portal.example/rejected'),
    application('OA', 'https://portal.example/rejected-flag', { rejected: true }),
    application('Interview Round', 'https://portal.example/closed-flag', { cancelled: true }),
  );
  assert.deepEqual(uniqueActivePortalUrls(records), active.map((_, index) => `https://portal.example/active/${index}`));
});

test('deduplicates normalized full URLs without merging distinct application routes', () => {
  assert.deepEqual(uniqueActivePortalUrls([
    application('Offer', 'https://portal.example/'),
    application('Applied', ' HTTPS://PORTAL.EXAMPLE:443 '),
    application('OA', 'https://portal.example/'),
    application('Applied', 'https://portal.example/candidate?id=1'),
    application('Applied', 'https://portal.example/candidate?id=2'),
    application('Applied', 'https://portal.example/#/application/1'),
    application('Applied', 'https://portal.example/#/application/2'),
  ]), [
    'https://portal.example/',
    'https://portal.example/candidate?id=1',
    'https://portal.example/candidate?id=2',
    'https://portal.example/#/application/1',
    'https://portal.example/#/application/2',
  ]);
});

test('skips empty, incomplete and non-web portal URLs', () => {
  const urls = [undefined, '', '  ', '/candidate', 'not a URL', 'javascript:alert(1)', 'data:text/html,test', 'mailto:recruiter@example.com', 'https://portal.example/login'];
  assert.deepEqual(uniqueActivePortalUrls(urls.map(url => application('Applied', url))), ['https://portal.example/login']);
  assert.deepEqual(uniqueActivePortalUrls([]), []);
});
