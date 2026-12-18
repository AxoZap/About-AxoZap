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

test('Greenhouse dashboard, applications and sign-in variations open one dashboard', () => {
  assert.deepEqual(uniqueActivePortalUrls([
    application('Applied', 'https://my.greenhouse.io/users/sign_in'),
    application('Applied', 'https://my.greenhouse.io/dashboard'),
    application('Applied', 'https://my.greenhouse.io/applications/'),
    application('Applied', 'https://my.greenhouse.io/users/sign_in?source=scoutspace.com'),
    application('Applied', 'http://MY.GREENHOUSE.IO/applications/123'),
  ]), ['https://my.greenhouse.io/dashboard']);
});

test('Workday login, locale and casing variants open one dashboard for each career site', () => {
  assert.deepEqual(uniqueActivePortalUrls([
    application('Applied', 'https://uva.wd1.myworkdayjobs.com/en-US/UVAStudentJobs/userHome'),
    application('Applied', 'https://uva.wd1.myworkdayjobs.com/en-US/uvastudentjobs/userHome'),
    application('Applied', 'https://uva.wd1.myworkdayjobs.com/UVAStudentJobs/login?source=email'),
    application('Applied', 'https://uva.wd1.myworkdayjobs.com/fr-CA/UVAStudentJobs/login'),
    application('Applied', 'https://uva.wd1.myworkdayjobs.com/en-US/External/userHome'),
    application('Applied', 'https://caci.wd1.myworkdayjobs.com/en-US/External/userHome'),
  ]), [
    'https://uva.wd1.myworkdayjobs.com/en-US/UVAStudentJobs/userHome',
    'https://uva.wd1.myworkdayjobs.com/en-US/External/userHome',
    'https://caci.wd1.myworkdayjobs.com/en-US/External/userHome',
  ]);
});

test('iCims login redirects and browser parameters open one employer dashboard', () => {
  assert.deepEqual(uniqueActivePortalUrls([
    application('Applied', 'https://campus-americas.icims.com/jobs/login?mobile=false&width=1903&height=500'),
    application('Applied', 'https://campus-americas.icims.com/jobs/dashboard'),
    application('Applied', 'https://careers-constellationenergy.icims.com/jobs/login?loginOnly=1&redirect=dashboard'),
    application('Applied', 'https://careers-constellationenergy.icims.com/jobs/dashboard/'),
  ]), [
    'https://campus-americas.icims.com/jobs/dashboard',
    'https://careers-constellationenergy.icims.com/jobs/dashboard',
  ]);
});

test('shared recruiting hosts retain employer identifiers and board-specific routes', () => {
  const urls = [
    'https://career4.successfactors.com/career?company=BWXT&navBarLevel=MY_PROFILE',
    'https://career4.successfactors.com/career?company=OTHER&navBarLevel=MY_PROFILE',
    'https://recruiting2.ultipro.com/employer-one/Candidate/ViewPresence',
    'https://recruiting2.ultipro.com/employer-two/Candidate/ViewPresence',
    'https://job-boards.greenhouse.io/employer-one',
    'https://job-boards.greenhouse.io/employer-two',
  ];
  assert.deepEqual(uniqueActivePortalUrls(urls.map(url => application('Applied', url))), urls);
});
