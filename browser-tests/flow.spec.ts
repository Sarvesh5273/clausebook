import {test,expect} from '@playwright/test';
import sources from '../src/data/sources.json' with {type:'json'};

test('judge flow works with all remote requests blocked, including receipts, depth and both fixtures',async({page})=>{
  const remote:string[]=[],errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>{if(!r.request().url().startsWith('http://127.0.0.1:4182')){remote.push(r.request().url());return r.abort()}return r.continue()});
  await page.goto('/');const row=page.locator('[data-row="cancel"]');await expect(row).toContainText('+$86.65');await expect(row).toContainText('−$163.35');await expect(page.locator('.gap-number')).toHaveText('$250.00');
  await row.getByRole('button').click();await expect(page.locator('.clause').nth(0)).toContainText('will resolve 50-50');await expect(page.locator('.clause').nth(1)).toContainText('will resolve to "0-0"');
  await page.getByRole('button',{name:'Wallet evidence'}).click();await expect(page.getByRole('dialog')).toContainText('4c2drmqWqT5uva3UDPJ5gUR2AvyKfkFVVr1j7jwbBJgg');await page.keyboard.press('Escape');
  await page.locator('#size').fill('1000');await page.getByRole('button',{name:'Inspect quote depth'}).click();await expect(page.getByRole('dialog')).toContainText('463.32');await page.keyboard.press('Escape');
  await page.locator('#size').fill('5000');await expect(page.locator('.cost-item').first()).toContainText('2,230.07 unfilled');await expect(page.locator('[data-row="win"]')).toContainText('Difference from cost / depth');
  await page.locator('#fixture').selectOption('paris');await expect(row).toContainText('+$78.65');await expect(page.locator('.position')).toContainText('780.79');
  await page.getByRole('button',{name:'More states'}).click();await page.locator('[data-row="abandon"]').getByRole('button',{name:'Ruling required'}).click();await expect(page.locator('#rule-content')).toContainText('If a result is awarded');await expect(page.locator('[data-row="abandon"]')).not.toContainText('$');expect(errors).toEqual([]);expect(remote).toEqual([]);
});
test('live rule drift identifies the blocking clause and removes old comparison numbers',async({page})=>{
  const ms=sources.fixtures.napoli.markets;await page.route('https://api.jup.ag/**',r=>{const url=r.request().url();if(url.includes('/orderbook/'))return r.fulfill({json:{no_dollars:[['0.9750',800]]}});const m=ms.find(m=>url.endsWith(m.id))!;return r.fulfill({json:{marketId:m.id,provider:m.provider,status:'open',conditionId:m.conditionId,rulesPrimary:m.id===ms[1].id?'If canceled, refund the entry stake.':m.rules,rulesSecondary:m.secondary}})});
  await page.goto('/');await expect(page.locator('.gap-number')).toHaveText('$250.00');await page.getByRole('button',{name:'Live read'}).click();await expect(page.getByRole('alert')).toContainText('refund the entry stake');await expect(page.locator('[data-row="cancel"]')).toHaveCount(0);await page.getByRole('button',{name:'Use recorded replay'}).click();await expect(page.locator('.gap-number')).toHaveText('$250.00');
});
test('mobile size editor handles invalid values and below-minimum inputs without stale payouts',async({page})=>{
  await page.setViewportSize({width:360,height:780});await page.goto('/');await expect(page.locator('.gap-number')).toHaveText('$250.00');await page.locator('#size').fill('1e3');await expect(page.locator('#size')).toHaveAttribute('aria-invalid','true');await expect(page.locator('[data-row="cancel"]')).toHaveCount(0);await page.locator('#size').fill('25');await expect(page.locator('.cost-item').first()).toContainText('Below $5 minimum');await expect(page.locator('.gap-number')).toHaveText('$0.00');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
