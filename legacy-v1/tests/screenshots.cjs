/* Captures every key screen (desktop + mobile) into docs/screens. */
const { chromium } = require('playwright'); const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html'); const OUT = path.resolve(__dirname, '../docs/screens');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [tag, vp] of [['d', { width: 1280, height: 860 }], ['m', { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: tag === 'm' ? 2 : 1 }); const p = await ctx.newPage();
    const shot = async (n, full) => { await p.waitForTimeout(250); const w = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); if (w[0] > w[1] + 2) console.log('OVERFLOW', tag, n, w); await p.screenshot({ path: `${OUT}/${n}-${tag}.png`, fullPage: !!full }); };
    await p.goto(URL); await p.waitForSelector('.hero'); await shot('01-home', tag === 'd' ? false : false);
    await p.goto(URL + '#/search?dest=Puducherry'); await p.waitForSelector('.prop-card'); await p.goto(URL + '#/search'); await p.waitForSelector('.prop-card'); await p.locator('[data-compare]').nth(0).check(); await p.locator('[data-compare]').nth(2).check(); await shot('02-listing');
    await p.click('[data-compare-open]'); await shot('02b-compare'); await p.keyboard.press('Escape');
    await p.goto(URL + '#/property/natura'); await p.waitForSelector('.room'); await shot('03-property');
    await p.locator('[data-select-room]:not([disabled])').first().click(); await p.waitForSelector('.bedmap'); await p.locator('button.bed.free').nth(0).click(); await shot('04-bed-selection');
    await p.click('[data-continue-select]'); await p.waitForSelector('[data-details-form]');
    await p.fill('input[name=name]', 'Asha Raman'); await p.fill('input[name=email]', 'asha@example.com'); await p.fill('input[name=phone]', '98765 43210'); await p.selectOption('select[name=gender]', 'female'); await p.check('[data-guest-check]'); await p.check('[data-extra=breakfast]'); await p.fill('[data-voucher-input]', 'WELCOME10'); await p.click('[data-apply-voucher]'); await shot('05-booking-details');
    await p.click('[data-details-form] button[type=submit]'); await p.waitForSelector('[data-pay-form]'); await p.click('[data-paytab=card]'); await p.fill('input[name=cardno]', '4000000000000002'); await p.fill('input[name=exp]', '1230'); await p.fill('input[name=cvv]', '123'); await p.click('[data-pay-btn]'); await p.waitForSelector('[data-pay-err]:not([hidden])'); await shot('06-payment-declined');
    await p.fill('input[name=cardno]', '4111111111111111'); await p.click('[data-pay-btn]'); await p.waitForSelector('.confirm'); await shot('07-confirmation');
    await p.goto(URL + '#/dashboard'); await p.waitForSelector('.bk'); await shot('08-my-bookings');
    await p.goto(URL + '#/booking/SOC-DEMO02?tab=messages'); await p.click('[data-quick]'); await p.waitForTimeout(1500); await shot('09-messages');
    await p.goto(URL + '#/booking/SOC-DEMO02?tab=extend'); await p.waitForSelector('[data-ext-result] .note'); await p.click('[data-ext="5"]'); await shot('10-extend-conflict');
    await p.goto(URL + '#/booking/SOC-DEMO01?tab=feedback'); await p.waitForSelector('[data-feedback-form]'); await p.click('[data-star="4"]'); await shot('11-feedback');
    await p.goto(URL + '#/host'); await p.waitForSelector('.grid-cal'); await shot('12-host-concept');
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
