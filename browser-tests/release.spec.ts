import {test,expect} from '@playwright/test';
test('frozen judge views: equal-cost $250 case, scoring-draw loss and unequal-depth comparison',async({page})=>{
  await page.goto('/');const gap=page.locator('#gap');
  await expect(page.locator('#size')).toHaveValue('500');await expect(gap.locator('h2')).toHaveText('If canceled before kickoff');await expect(gap.locator('.leg-value')).toHaveText(['−$163.35','+$86.65']);await expect(gap.locator('.gap-number')).toHaveText('$250.00');await expect(page.locator('.clause mark')).toHaveText(['resolve 50-50','resolve to "0-0"','resolve to "No"']);
  await expect(page.locator('[data-row="other"] td')).toHaveText(['−$399.99','−$413.35','−$413.35']);
  await page.getByRole('button',{name:'5,000',exact:true}).click();
  await expect(gap.locator('.delta-label')).toHaveText('Net P&L difference if canceled:');await expect(gap.locator('.gap-number')).toHaveText('+$3,550.92');
  await expect(gap.locator('.outcome-leg').first()).toContainText('Estimated fill: 2,769.93');await expect(gap.locator('.outcome-leg').last()).toContainText('Estimated fill: 5,000');
  await expect(page.locator('[data-row="cancel"] td')).toHaveText(['−$399.99','+$910.61','+$4,461.53']);await expect(page.locator('[data-row="other"] td')).toHaveText(['−$399.99','−$474.35','−$538.47']);
  await page.getByRole('button',{name:'1,000',exact:true}).click();await expect(gap.locator('.delta-label')).toHaveText('Net P&L difference if canceled:');await expect(gap.locator('.est-fill')).toHaveText([/^Estimated fill: 1,000/,/^Estimated fill: 1,000/]);
});
