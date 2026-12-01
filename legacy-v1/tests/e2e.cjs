/* End-to-end check of the guest journey. Run:  NODE_PATH=<dir with playwright> node tests/e2e.cjs
   Uses the system Chrome (set CHROME=/path if different). Exits non-zero on any failed step or console error. */
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(URL); await page.waitForSelector('.hero');
  ok(await page.locator('.dest').count() === 6, 'home shows 6 destinations');
  // search (Puducherry)
  await page.selectOption('select[name=dest]', 'Puducherry'); await page.click('.searchbox button[type=submit]');
  await page.waitForSelector('.prop-card'); ok(await page.locator('.prop-card').count() === 1, 'search filters to Puducherry');
  // invalid dates
  await page.fill('.searchbox input[name=checkIn]', ''); await page.click('.searchbox button[type=submit]');
  ok(await page.locator('.form-err:visible').count() === 1, 'empty date shows validation error');
  await page.goto(URL + '#/search'); await page.waitForSelector('.prop-card');
  ok(await page.locator('.prop-card').count() === 6, 'all properties listed'); 
  // compare
  await page.locator('[data-compare]').nth(0).check(); await page.locator('[data-compare]').nth(1).check(); await page.click('[data-compare-open]');
  ok(await page.locator('.cmp-table').count() === 1, 'compare modal opens'); await page.keyboard.press('Escape');
  // property -> room -> beds
  await page.goto(URL + '#/property/natura'); await page.waitForSelector('.room');
  await page.locator('[data-select-room]:not([disabled])').first().click(); await page.waitForSelector('.bedmap');
  ok(await page.locator('[data-continue-select]').isDisabled(), 'continue disabled until bed chosen');
  await page.locator('button.bed.free').first().click(); ok(await page.locator('[data-continue-select]').isEnabled(), 'continue enabled after choosing bed');
  await page.screenshot({ path: '/tmp/shot-select.png' });
  await page.click('[data-continue-select]'); await page.waitForSelector('[data-details-form]');
  // validation
  await page.click('[data-details-form] button[type=submit]'); ok(await page.locator('.err:visible').count() >= 3, 'details form shows inline errors');
  await page.fill('input[name=name]', 'Asha Raman'); await page.fill('input[name=email]', 'asha@example.com'); await page.fill('input[name=phone]', '9876543210'); await page.selectOption('select[name=gender]', 'female'); await page.check('[data-guest-check]');
  await page.check('[data-extra=breakfast]'); await page.fill('[data-voucher-input]', 'WELCOME10'); await page.click('[data-apply-voucher]');
  ok((await page.locator('.summary').innerText()).includes('Voucher WELCOME10'), 'voucher applied to summary');
  await page.click('[data-details-form] button[type=submit]'); await page.waitForSelector('[data-pay-form]');
  // failed card
  await page.click('[data-paytab=card]'); await page.fill('input[name=cardno]', '4000000000000002'); await page.fill('input[name=exp]', '1230'); await page.fill('input[name=cvv]', '123'); await page.click('[data-pay-btn]');
  await page.waitForSelector('[data-pay-err]:not([hidden])', { timeout: 5000 }); ok(true, 'declined card shows retry message');
  await page.fill('input[name=cardno]', '4111111111111111'); await page.click('[data-pay-btn]');
  await page.waitForSelector('.confirm', { timeout: 6000 }); const ref = (await page.locator('.ref strong').innerText()).trim(); ok(/^SOC-[A-Z0-9]{6}$/.test(ref), 'confirmation with reference ' + ref);
  await page.screenshot({ path: '/tmp/shot-confirm.png' });
  // bed now taken for same dates?
  await page.goto(URL + '#/property/natura'); 
  // dashboard + chat + extend + cancel
  await page.goto(URL + '#/dashboard'); await page.waitForSelector('.bk'); ok(await page.locator('.bk').count() >= 3, 'dashboard lists bookings');
  await page.goto(URL + '#/booking/' + ref + '?tab=messages'); await page.fill('[data-chat-form] input', 'Can I check in early?'); await page.click('[data-chat-form] button'); await page.waitForSelector('.msg.property:not(.typing) >> nth=1', { timeout: 4000 }); ok(true, 'chat auto-reply arrives');
  await page.goto(URL + '#/booking/SOC-DEMO02?tab=extend'); await page.waitForSelector('[data-ext-result] .note');
  ok((await page.locator('[data-ext-result]').innerText()).includes('free until'), 'extend +2 nights available');
  await page.click('[data-ext="5"]'); ok((await page.locator('[data-ext-result]').innerText()).includes('booked by another guest'), 'extend +5 nights shows conflict + alternatives');
  await page.goto(URL + '#/booking/SOC-DEMO02?tab=extend'); await page.click('[data-ext-confirm]'); await page.waitForSelector('.bk-head'); 
  // feedback
  await page.goto(URL + '#/booking/SOC-DEMO01?tab=feedback'); await page.click('[data-feedback-form] button[type=submit]'); ok(await page.locator('[data-err=fb]:visible').count() === 1, 'feedback requires star rating');
  await page.click('[data-star="5"]'); await page.fill('[data-feedback-form] textarea', 'Loved it'); await page.click('[data-feedback-form] button[type=submit]'); await page.waitForSelector('text=Thanks for your feedback');
  await page.goto(URL + '#/property/natura'); ok((await page.locator('.reviews').innerText()).includes('Loved it'), 'review appears on property page');
  await page.goto(URL + '#/booking/' + ref); await page.click('[data-cancel]'); await page.click('[data-cancel-yes]'); await page.waitForSelector('.bk'); ok(true, 'cancel flow works');
  await page.goto(URL + '#/host'); await page.waitForSelector('.grid-cal'); ok(true, 'host view renders');
  // mobile
  const m = await browser.newContext({ viewport: { width: 390, height: 844 } }); const mp = await m.newPage(); mp.on('pageerror', (e) => errors.push(e.message)); await mp.goto(URL); await mp.waitForSelector('.hero');
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2); ok(!overflow, 'no horizontal overflow on mobile home');
  ok(errors.length === 0, 'no console/page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
