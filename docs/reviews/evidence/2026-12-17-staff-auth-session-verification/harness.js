const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('fs');

const S = __dirname;
const OUT = `${S}/out`;
fs.mkdirSync(OUT, { recursive: true });
const secrets = JSON.parse(fs.readFileSync(`${S}/secrets.json`, 'utf8'));
const BASE = 'http://localhost:5173';
const DIAG = 'DIJAGNOZA-TAJNA-7731';
const SURNAME = 'Povjerljivić';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ledger = [];

function record(id, ok, observed) {
  ledger.push({ id, result: ok === null ? 'OBSERVED' : ok ? 'PASS' : 'FAIL', observed });
  console.log(`${ledger.at(-1).result.padEnd(8)} ${id} ${JSON.stringify(observed)}`);
  fs.writeFileSync(`${OUT}/browser.json`, JSON.stringify(ledger, null, 2));
}
async function section(name, fn) {
  try {
    await fn();
  } catch (error) {
    record(`${name}:harness`, false, { error: String(error.message || error).split('\n').slice(0, 6).join(' | ') });
  }
}

let browser;
const problems = [];
async function newContext(label) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'bs-BA' });
  context.on('page', (page) => page.on('pageerror', (e) => problems.push(`${label}: ${e.message}`)));
  return context;
}
async function open(context, path = '/sign-in') {
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(BASE + path);
  return page;
}
const path = (page) => {
  const u = new URL(page.url());
  return u.pathname + u.search;
};
const waitPath = (page, predicate) => page.waitForURL((u) => predicate(u.pathname, u), { timeout: 15000 });
const body = (page) => page.locator('body').innerText();

async function fillSignIn(page, email, password) {
  await page.locator('#sign-in-email').fill(email);
  await page.locator('#sign-in-password').fill(password);
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await waitPath(page, (p) => p !== '/sign-in');
}
/** Raw request from the page: uses its cookies and does not run the app's own 401 handling. */
function api(page, url, { method = 'GET', json, csrf = method !== 'GET' } = {}) {
  return page.evaluate(async ({ url, method, json, csrf }) => {
    const headers = {};
    if (csrf) {
      const token = await (await fetch('/api/auth/csrf')).json();
      headers[token.csrfTokenHeaderName] = token.requestToken;
    }
    if (json) headers['content-type'] = 'application/json';
    const r = await fetch(url, { method, headers, body: json ? JSON.stringify(json) : undefined });
    const text = await r.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: r.status, data };
  }, { url, method, json, csrf });
}
async function must(page, url, options) {
  const r = await api(page, url, options);
  if (r.status >= 300) throw new Error(`${options?.method || 'GET'} ${url} -> ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
  return r.data;
}
const nav = (page, name) => page.getByRole('link', { name, exact: true }).first().click();
async function uiLogout(page, email) {
  await page.getByRole('button', { name: `Otvori korisnički meni za ${email}` }).click();
  await page.getByRole('menuitem', { name: 'Odjava' }).click();
  await waitPath(page, (p) => p === '/sign-in');
}
async function watchLeaks(page, markers) {
  await page.evaluate((markers) => {
    window.__leaks = [];
    const look = () => {
      const html = document.body.innerHTML;
      for (const m of markers) if (html.includes(m) && !window.__leaks.includes(m)) window.__leaks.push(m);
    };
    look();
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  }, markers);
}

const ADMIN = secrets.adminEmail;
const MED = 'medic@verify.test';
const MED2 = 'medic2@verify.test';
const VIEW = 'viewer@verify.test';
let admin; // the admin page that stays signed in
let seed = {};
let medicalPassword = secrets.medical;

(async () => {
  browser = await chromium.launch({ headless: true });

  await section('password-and-lockout', async () => {
    const a = await open(await newContext('adminA'));
    const b = await open(await newContext('adminB'));
    const c = await open(await newContext('attacker'));
    await fillSignIn(a, ADMIN, secrets.adminTemp);
    await fillSignIn(b, ADMIN, secrets.adminTemp);
    record('gate.signin', path(a) === '/change-password' && path(b) === '/change-password', { a: path(a), b: path(b) });
    await a.goto(BASE + '/matches');
    await waitPath(a, (p) => p === '/change-password');
    const gated = await api(a, '/api/users');
    record('gate.direct-navigation-and-api', gated.status === 403 && gated.data.code === 'password_change_required', { url: path(a), status: gated.status, code: gated.data.code });

    let sent = 0;
    a.on('request', (r) => { if (r.url().endsWith('/api/auth/change-password')) sent++; });
    await a.locator('#change-password-currentPassword').fill(secrets.adminTemp);
    await a.locator('#change-password-newPassword').fill(secrets.adminTemp);
    await a.locator('#change-password-confirmPassword').fill(secrets.adminTemp);
    await a.getByRole('button', { name: 'Sačuvaj novu lozinku' }).click();
    await a.getByText('Nova lozinka mora se razlikovati od trenutne.').first().waitFor();
    await a.screenshot({ path: `${OUT}/same-password.png` });
    record('same-password.form', sent === 0 && path(a) === '/change-password', { messageShown: true, requestsSent: sent });
    const same = await api(a, '/api/auth/change-password', { method: 'POST', json: { currentPassword: secrets.adminTemp, newPassword: secrets.adminTemp, confirmPassword: secrets.adminTemp } });
    const still = await api(a, '/api/users');
    record('same-password.api', same.status === 422 && same.data.code === 'password_unchanged' && still.status === 403, { status: same.status, code: same.data.code, protectedReadAfter: still.status });

    const wrong = [];
    for (let i = 0; i < 5; i++) wrong.push((await api(c, '/api/auth/login', { method: 'POST', json: { email: ADMIN, password: `wrong-${i}-Xx1!` } })).status);
    const locked = await api(c, '/api/auth/login', { method: 'POST', json: { email: ADMIN, password: secrets.adminTemp } });
    record('lockout.new-signin-blocked', locked.status === 403, { wrongAttempts: wrong, correctPasswordAfter: locked.status, code: locked.data.code });
    const bSession = await api(b, '/api/auth/session');
    record('lockout.live-session-survives', bSession.data.isAuthenticated === true, { sessionCheckWhileLocked: bSession.data.isAuthenticated });

    await a.locator('#change-password-newPassword').fill(secrets.adminNew);
    await a.locator('#change-password-confirmPassword').fill(secrets.adminNew);
    const change = a.waitForResponse((r) => r.url().endsWith('/api/auth/change-password'));
    await a.getByRole('button', { name: 'Sačuvaj novu lozinku' }).click();
    const changed = await change;
    await waitPath(a, (p) => p === '/');
    record('lockout.required-change-still-works', changed.status() === 200, { status: changed.status(), url: path(a) });

    const bRead = await api(b, '/api/users');
    const bSessionAfter = await api(b, '/api/auth/session');
    const bAttempt = await api(b, '/api/auth/change-password', { method: 'POST', csrf: true, json: { currentPassword: secrets.adminTemp, newPassword: `${secrets.adminNew}zz`, confirmPassword: `${secrets.adminNew}zz` } });
    record('revocation.password-change-ends-other-session', bRead.status === 401 && bSessionAfter.data.isAuthenticated === false && bAttempt.status !== 200, { otherProtectedRead: bRead.status, otherSession: bSessionAfter.data.isAuthenticated, otherChangeAttempt: bAttempt.status });

    // The other browser is still showing the change form. Submitting it must reach sign in.
    await b.locator('#change-password-currentPassword').fill(secrets.adminTemp);
    await b.locator('#change-password-newPassword').fill(`${secrets.adminNew}q`);
    await b.locator('#change-password-confirmPassword').fill(`${secrets.adminNew}q`);
    await b.getByRole('button', { name: 'Sačuvaj novu lozinku' }).click();
    await waitPath(b, (p) => p === '/sign-in');
    record('ended.change-password-page', true, { url: path(b) });
    await b.reload();
    await b.locator('#sign-in-email').waitFor();
    record('revocation.other-session-after-reload', path(b) === '/sign-in', { url: path(b) });

    await a.goto(BASE + '/users');
    await a.getByRole('heading', { level: 1 }).waitFor();
    await a.reload();
    await a.getByRole('heading', { level: 1 }).waitFor();
    const users = await api(a, '/api/users');
    record('session.changer-survives-reload', users.status === 200 && path(a) === '/users', { url: path(a), usersStatus: users.status });
    const stillLocked = await api(c, '/api/auth/login', { method: 'POST', json: { email: ADMIN, password: secrets.adminNew } });
    record('lockout.users-page-loads-while-new-signin-403', stillLocked.status === 403 && users.status === 200, { newSignIn: stillLocked.status, liveUsersRead: users.status });
    admin = a;
    await b.context().close();
    await c.context().close();
  });

  await section('seed', async () => {
    const team = async (name) => (await must(admin, '/api/settings/teams', { method: 'POST', json: { name, trackingLevel: 'FULL' } })).id;
    seed.teamA = await team('Seniori A');
    seed.teamB = await team('Juniori B');
    const player = await must(admin, '/api/players', { method: 'POST', json: { firstName: 'Marko', lastName: SURNAME } });
    seed.player = player.id;
    await must(admin, `/api/players/${seed.player}/assignments`, { method: 'POST', json: { teamId: seed.teamA, startDate: '2026-01-01' } });
    const injury = await must(admin, '/api/medical/injuries', { method: 'POST', json: { playerId: seed.player, teamId: seed.teamA, occurredOn: '2026-12-01', bodyArea: 'Koljeno', diagnosis: DIAG, restrictedNotes: 'Sintetička bilješka' } });
    seed.injury = injury.id ?? injury.injuryId;
    const anonymous = await open(await newContext('accept'));
    const staff = async (key, email, name, role, medical, scope, teams, password) => {
      const created = await must(admin, '/api/users/invitations', { method: 'POST', json: { displayName: name, email, primaryRole: role, canViewMedicalDetails: medical, canVerifyReports: false, canImportData: false, teamScopeType: scope, selectedTeamIds: teams } });
      seed[key] = created.user.id;
      await must(anonymous, '/api/auth/invitations/accept', { method: 'POST', csrf: false, json: { email, token: created.setupToken, password, confirmPassword: password } });
    };
    await staff('medId', MED, 'Medicinski Test', 'ADMIN', true, 'ALL_TEAMS', [], secrets.medical);
    await staff('med2Id', MED2, 'Medicinski Dva', 'ADMIN', true, 'ALL_TEAMS', [], secrets.lockTarget);
    await staff('viewId', VIEW, 'Gledalac Test', 'VIEWER', false, 'SELECTED_TEAMS', [seed.teamB], secrets.viewer);
    await anonymous.context().close();
    const v = await open(await newContext('baseline'));
    await fillSignIn(v, VIEW, secrets.viewer);
    const players = await api(v, '/api/players');
    const injuryRead = await api(v, `/api/medical/injuries/${seed.injury}?teamId=${seed.teamA}`);
    const text = JSON.stringify(players.data) + JSON.stringify(injuryRead.data);
    record('seed.viewer-baseline', !text.includes(DIAG) && !text.includes(SURNAME) && injuryRead.status >= 400, { viewerPlayers: players.status, viewerInjury: injuryRead.status, markersVisibleToViewer: text.includes(DIAG) || text.includes(SURNAME) });
    await v.context().close();
  });

  const injuryUrl = () => `/availability?teamId=${seed.teamA}&medicalView=injuries&injuryId=${seed.injury}`;
  const openInjury = async (page) => {
    await page.goto(BASE + injuryUrl());
    await page.getByText(DIAG).first().waitFor();
  };

  await section('ended-session', async () => {
    const one = await open(await newContext('medOne'));
    const two = await open(await newContext('medTwo'));
    await fillSignIn(one, MED, medicalPassword);
    await fillSignIn(two, MED, medicalPassword);
    await nav(one, 'Igrači');
    await one.getByText(SURNAME).first().waitFor();
    const next = `${medicalPassword}N`;
    await must(two, '/api/auth/change-password', { method: 'POST', json: { currentPassword: medicalPassword, newPassword: next, confirmPassword: next } });
    medicalPassword = next;
    await nav(one, 'Dostupnost igrača');
    await waitPath(one, (p) => p === '/sign-in');
    const text = await body(one);
    record('ended.protected-page-next-navigation', !text.includes(SURNAME), { url: path(one), restrictedTextVisible: text.includes(SURNAME) });
    await one.screenshot({ path: `${OUT}/ended-session-sign-in.png` });
    await fillSignIn(one, MED, medicalPassword);
    record('ended.same-user-returns', path(one).startsWith('/availability'), { url: path(one).split('?')[0] });
    await one.context().close();
    await two.context().close();
  });

  await section('logout-and-cache', async () => {
    const context = await newContext('shared-tab');
    const page = await open(context);
    await fillSignIn(page, MED, medicalPassword);
    await nav(page, 'Igrači');
    await page.getByText(SURNAME).first().waitFor();
    await openInjury(page);
    await page.screenshot({ path: `${OUT}/medical-before-logout.png` });
    const out = page.waitForResponse((r) => r.url().endsWith('/api/auth/logout'));
    // The open injury sheet covers the menu, so close it the way a user would.
    await page.keyboard.press('Escape');
    await uiLogout(page, MED);
    const status = (await out).status();
    const focus = await page.evaluate(() => {
      const e = document.activeElement;
      return { tag: e.tagName, id: e.id || null, text: (e.innerText || '').slice(0, 60) };
    });
    record('logout.ui', status === 204, { status, url: path(page) });
    await page.keyboard.press('Tab');
    const firstTab = await page.evaluate(() => ({ tag: document.activeElement.tagName, id: document.activeElement.id || null, label: document.activeElement.getAttribute('aria-label'), text: (document.activeElement.innerText || '').slice(0, 40) }));
    record('logout.focus', null, { afterLogout: focus, afterOneTab: firstTab });
    const after = await api(page, '/api/players');
    record('logout.api-401', after.status === 401, { status: after.status });

    await watchLeaks(page, [DIAG, SURNAME]);
    const seen = [];
    await page.route('**/api/**', async (route) => { seen.push(new URL(route.request().url()).pathname); await sleep(1500); await route.continue(); });
    await fillSignIn(page, VIEW, secrets.viewer);
    await page.getByRole('heading', { level: 1 }).waitFor();
    record('cache.no-return-path-after-chosen-logout', path(page) === '/', { url: path(page) });
    await nav(page, 'Igrači');
    await page.getByRole('heading', { level: 1 }).waitFor();
    await sleep(4000);
    await nav(page, 'Dostupnost igrača');
    await sleep(5000);
    const leaks = await page.evaluate(() => window.__leaks);
    record('cache.next-account-sees-nothing', leaks.length === 0 && seen.includes('/api/players'), { leakedMarkers: leaks, viewerFetchedOwnPlayers: seen.includes('/api/players'), slowedByMs: 1500 });
    await page.screenshot({ path: `${OUT}/viewer-after-switch.png` });
    await page.unroute('**/api/**');
    await page.goBack();
    await page.goBack();
    await page.goBack();
    await sleep(1500);
    const historyText = await body(page);
    record('cache.history-back-as-next-account', !historyText.includes(DIAG) && !historyText.includes(SURNAME), { url: path(page).replace(/[0-9a-f-]{36}/g, '<id>') });

    await uiLogout(page, VIEW);
    await page.goBack();
    await sleep(1500);
    const back = await body(page);
    record('logout.back-button', path(page) === '/sign-in' && !back.includes(SURNAME) && !back.includes(DIAG), { url: path(page) });

    // Logout of a session that already ended elsewhere.
    await fillSignIn(page, MED, medicalPassword);
    const other = await open(await newContext('rotate'));
    await fillSignIn(other, MED, medicalPassword);
    const next = `${medicalPassword}L`;
    await must(other, '/api/auth/change-password', { method: 'POST', json: { currentPassword: medicalPassword, newPassword: next, confirmPassword: next } });
    medicalPassword = next;
    await other.context().close();
    await uiLogout(page, MED);
    record('logout.already-ended-session', path(page) === '/sign-in', { url: path(page) });
    await context.close();
  });

  await section('cross-tab', async () => {
    const context = await newContext('two-tabs');
    const one = await open(context);
    await fillSignIn(one, MED, medicalPassword);
    const two = await open(context, '/players');
    await openInjury(one);
    await two.getByText(SURNAME).first().waitFor();
    await uiLogout(two, MED);
    await waitPath(one, (p) => p === '/sign-in');
    await sleep(500);
    const text = await body(one);
    record('crosstab.logout', !text.includes(DIAG) && !text.includes(SURNAME), { otherTabUrl: path(one), restrictedTextVisible: text.includes(DIAG) });
    await watchLeaks(one, [DIAG, SURNAME]);
    await fillSignIn(two, VIEW, secrets.viewer);
    await waitPath(one, (p) => p !== '/sign-in');
    await one.getByRole('button', { name: `Otvori korisnički meni za ${VIEW}` }).waitFor();
    await sleep(2000);
    const landed = path(one);
    const leaks = await one.evaluate(() => window.__leaks);
    record('crosstab.next-account', leaks.length === 0, { otherTabShows: 'viewer', leakedMarkers: leaks, otherTabPath: landed.split('?')[0] });
    await context.close();
  });

  await section('stale-responses', async () => {
    for (const kind of ['late-success', 'late-401']) {
      const context = await newContext(kind);
      const one = await open(context);
      await fillSignIn(one, MED, medicalPassword);
      await nav(one, 'Kontrolna ploča');
      let release;
      const gate = new Promise((r) => (release = r));
      let held = null;
      let answered;
      const done = new Promise((r) => (answered = r));
      await one.route('**/api/players?*', async (route) => {
        if (held) return route.continue();
        held = {};
        if (kind === 'late-success') {
          const response = await route.fetch();
          held.status = response.status();
          held.hasMarker = (await response.text()).includes(SURNAME);
          await gate;
          await route.fulfill({ response }).catch((e) => (held.fulfilError = e.message));
        } else {
          await gate;
          // A real server answer for the earlier, now revoked, session.
          const response = await route.fetch({ headers: { ...route.request().headers(), cookie: held.cookie } });
          held.status = response.status();
          held.setCookie = Boolean(response.headers()['set-cookie']);
          await route.fulfill({ response }).catch((e) => (held.fulfilError = e.message));
        }
        answered();
      });
      const oldCookie = (await context.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
      await nav(one, 'Igrači');
      while (!held) await sleep(50);
      held.cookie = oldCookie;
      await sleep(500);
      const two = await open(context, '/');
      await uiLogout(two, MED);
      await waitPath(one, (p) => p === '/sign-in');
      if (kind === 'late-401') {
        const next = `${medicalPassword}S`;
        const rotate = await open(await newContext('rotate2'));
        await fillSignIn(rotate, MED, medicalPassword);
        await must(rotate, '/api/auth/change-password', { method: 'POST', json: { currentPassword: medicalPassword, newPassword: next, confirmPassword: next } });
        medicalPassword = next;
        await rotate.context().close();
      }
      await watchLeaks(one, [SURNAME, DIAG]);
      await fillSignIn(one, VIEW, secrets.viewer);
      await nav(one, 'Igrači');
      await sleep(1500);
      release();
      await done;
      await sleep(2500);
      const leaks = await one.evaluate(() => window.__leaks);
      const session = await api(one, '/api/auth/session');
      const stillViewer = session.data.user?.email === VIEW && !path(one).startsWith('/sign-in');
      const expected = kind === 'late-success' ? held.status === 200 && held.hasMarker : held.status === 401 && !held.setCookie;
      record(`stale.${kind}`, expected && leaks.length === 0 && stillViewer && !held.fulfilError, { heldStatus: held.status, heldCarriedMarker: held.hasMarker, setCookieOnRejected: held.setCookie, leakedMarkers: leaks, newAccountStillSignedIn: stillViewer, fulfilError: held.fulfilError });
      await context.close();
    }
  });

  await section('disable-and-idle', async () => {
    const one = await open(await newContext('idle'));
    await fillSignIn(one, MED, medicalPassword);
    await openInjury(one);
    await must(admin, `/api/users/${seed.medId}/disable`, { method: 'POST' });
    const apiCalls = [];
    one.on('request', (r) => { if (r.url().includes('/api/')) apiCalls.push(new URL(r.url()).pathname); });
    await sleep(45000);
    const visible = (await body(one)).includes(DIAG);
    record('limit.idle-tab', null, { secondsIdle: 45, restrictedTextStillOnScreen: visible, requestsWhileIdle: apiCalls.length });
    await one.evaluate(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(2000);
    record('limit.idle-tab-on-focus', null, { url: path(one).split('?')[0], restrictedTextStillOnScreen: (await body(one)).includes(DIAG) });
    const read = await api(one, `/api/medical/injuries/${seed.injury}?teamId=${seed.teamA}`);
    const write = await api(one, '/api/auth/logout', { method: 'POST' });
    record('revocation.disable-immediate', read.status === 401 && write.status === 401, { restrictedRead: read.status, unsafeRequest: write.status });
    if (path(one).startsWith('/availability')) {
      await one.keyboard.press('Escape');
      await sleep(1000);
      if (path(one).startsWith('/availability')) await one.getByRole('tab', { name: 'Dostupnost', exact: true }).click().catch(() => {});
    }
    await waitPath(one, (p) => p === '/sign-in');
    record('limit.idle-tab-next-interaction', !(await body(one)).includes(DIAG), { url: path(one) });
    await must(admin, `/api/users/${seed.medId}/reactivate`, { method: 'POST' });
    const old = await api(one, '/api/players');
    record('revocation.reactivation-does-not-revive', old.status === 401, { oldCookieRead: old.status });
    await one.context().close();
  });

  await section('limit-url', async () => {
    for (const how of ['ended-session', 'other-tab-logout']) {
      const context = await newContext(`url-${how}`);
      const one = await open(context);
      await fillSignIn(one, MED, medicalPassword);
      const filtered = `/availability?teamId=${seed.teamA}&availabilitySearch=${encodeURIComponent(SURNAME)}&medicalView=injuries&injuryPlayerId=${seed.player}&injuryOccurredFrom=2026-12-01&injuryId=${seed.injury}`;
      await one.goto(BASE + filtered);
      await one.getByText(DIAG).first().waitFor();
      if (how === 'ended-session') {
        const rotate = await open(await newContext('rotate3'));
        await fillSignIn(rotate, MED, medicalPassword);
        const next = `${medicalPassword}U`;
        await must(rotate, '/api/auth/change-password', { method: 'POST', json: { currentPassword: medicalPassword, newPassword: next, confirmPassword: next } });
        medicalPassword = next;
        await rotate.context().close();
        await one.keyboard.press('Escape');
        await sleep(500);
        if (!path(one).startsWith('/sign-in')) await one.getByRole('tab', { name: 'Dostupnost', exact: true }).click().catch(() => {});
      } else {
        const two = await open(context, '/');
        await uiLogout(two, MED);
      }
      await waitPath(one, (p) => p === '/sign-in');
      await watchLeaks(one, [DIAG]);
      const statuses = [];
      one.on('response', (r) => { if (r.url().includes('/api/')) statuses.push(`${r.status()} ${new URL(r.url()).pathname.replace(/[0-9a-f-]{36}/g, '<id>')}`); });
      await fillSignIn(one, VIEW, secrets.viewer);
      await sleep(3000);
      const u = new URL(one.url());
      const text = await body(one);
      const leaks = await one.evaluate(() => window.__leaks);
      record(`limit.url-after-${how}`, null, { landedOn: u.pathname, keptParameters: [...u.searchParams.keys()], nameInAddress: decodeURIComponent(u.search).includes(SURNAME), nameOnScreen: text.includes(SURNAME), diagnosisRendered: leaks.includes(DIAG), medicalRequests: statuses.filter((s) => /medical|availability|players/.test(s)) });
      record(`limit.url-after-${how}.server-enforced`, leaks.length === 0, { restrictedDataRendered: leaks.length > 0 });
      await one.screenshot({ path: `${OUT}/url-${how}.png` });
      await context.close();
    }
  });

  await section('limit-save', async () => {
    for (const kind of ['late-save-response', 'write-waiting-for-csrf']) {
      const context = await newContext(kind);
      const one = await open(context);
      await fillSignIn(one, MED, medicalPassword);
      await one.goto(`${BASE}/availability?teamId=${seed.teamA}`);
      await one.getByRole('button', { name: 'Ažuriraj' }).first().click();
      const note = `biljeska-${kind}`;
      await one.locator('#coachNote').fill(note);
      let release;
      const gate = new Promise((r) => (release = r));
      const held = {};
      const posts = [];
      one.on('response', (r) => { if (r.request().method() === 'POST' && /players\/[^/]+\/availability$/.test(new URL(r.url()).pathname)) posts.push(r.status()); });
      if (kind === 'late-save-response') {
        await one.route('**/api/players/*/availability', async (route) => {
          if (route.request().method() !== 'POST') return route.continue();
          const response = await route.fetch();
          held.status = response.status();
          await gate;
          await route.fulfill({ response }).catch((e) => (held.fulfilError = e.message));
        });
      } else {
        // Delays the request before it leaves the page, so cookies are attached only when it is released.
        await one.evaluate(() => {
          const original = window.fetch.bind(window);
          let once = true;
          window.fetch = async (input, init) => {
            if (once && String(input.url ?? input).includes('/api/auth/csrf')) {
              once = false;
              await new Promise((r) => (window.__release = r));
            }
            return original(input, init);
          };
        });
      }
      await one.getByRole('button', { name: 'Sačuvaj' }).click();
      if (kind === 'late-save-response') while (!held.status) await sleep(50);
      else await one.waitForFunction(() => Boolean(window.__release));
      const two = await open(context, '/');
      await uiLogout(two, MED);
      await waitPath(one, (p) => p === '/sign-in');
      const nextEmail = kind === 'late-save-response' ? VIEW : MED2;
      await fillSignIn(one, nextEmail, kind === 'late-save-response' ? secrets.viewer : secrets.lockTarget);
      await one.getByRole('button', { name: `Otvori korisnički meni za ${nextEmail}` }).waitFor();
      const before = path(one);
      if (kind === 'late-save-response') release();
      else await one.evaluate(() => window.__release());
      await sleep(3000);
      const toasts = await one.locator('[data-sonner-toast]').allInnerTexts();
      if (kind === 'late-save-response') {
        record('limit.late-notification', null, { saveStatus: held.status, nextAccount: 'viewer', toastsShownToNextAccount: toasts, pageMoved: path(one) !== before, nameOrDiagnosisInToast: toasts.join(' ').includes(SURNAME) || toasts.join(' ').includes(DIAG) });
      } else {
        const list = await must(one, `/api/player-availability?teamId=${seed.teamA}`);
        const audit = await must(admin, `/api/players/${seed.player}/availability?teamId=${seed.teamA}`);
        const items = audit.items ?? audit;
        const written = (Array.isArray(items) ? items : []).find((x) => x.coachVisibleNote === note);
        const actor = written ? JSON.stringify(written) : '';
        record('limit.write-waiting-for-csrf', null, { nextAccount: 'second medical user', postStatuses: posts, storedOldNote: JSON.stringify(list).includes(note), attributedToNextAccount: actor.includes(seed.med2Id) || actor.includes('Medicinski Dva'), attributedToEarlierAccount: actor.includes(seed.medId) || actor.includes('Medicinski Test'), revision: written ? Object.keys(written) : null, toasts });
      }
      await context.close();
    }
  });

  record('runtime.page-errors', problems.length === 0, { problems });
  await browser.close();
})();
