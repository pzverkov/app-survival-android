import { test, expect } from '@playwright/test';

test('preset switching updates coverage threshold', async ({ page }) => {
  await page.goto('/');

  await page.selectOption('#presetSelect', 'STAFF');
  await page.waitForTimeout(500);

  const hint = await page.locator('#coverageHint').innerText();
  expect(hint).toContain('75');
});

test('profile modal opens and closes', async ({ page }) => {
  await page.goto('/');

  // Open profile
  await page.click('#btnProfile');
  await expect(page.locator('#profileModal')).toBeVisible();

  // Close with close button
  await page.click('#btnCloseProfile');
  await expect(page.locator('#profileModal')).toBeHidden();
});

test('budget decreases while game is running', async ({ page }) => {
  await page.goto('/');

  const before = await page.locator('#budget').innerText();
  await page.click('#btnStart');
  await page.waitForTimeout(3200);
  await page.click('#btnPause');
  const after = await page.locator('#budget').innerText();

  const parseBudget = (s: string) => parseInt(s.replace(/[$,]/g, ''), 10);
  expect(parseBudget(after)).toBeLessThan(parseBudget(before));
});

test('tab buttons toggle selection state', async ({ page }) => {
  await page.goto('/');

  await page.click('#tabBtnSignals');
  await expect(page.locator('#tabBtnSignals')).toHaveClass(/is-selected/);
  await expect(page.locator('#tabBtnOverview')).not.toHaveClass(/is-selected/);

  await page.click('#tabBtnHistory');
  await expect(page.locator('#tabBtnHistory')).toHaveClass(/is-selected/);
  await expect(page.locator('#tabBtnSignals')).not.toHaveClass(/is-selected/);
});

test('daily seed button fills seed input', async ({ page }) => {
  await page.goto('/');

  await page.click('#btnDailySeed');
  const seedVal = await page.locator('#seedInput').inputValue();
  expect(seedVal).not.toBe('');
  expect(parseInt(seedVal, 10)).toBeGreaterThan(0);
});

test('score increases after running for a few ticks', async ({ page }) => {
  await page.goto('/');

  await page.click('#btnStart');
  await page.waitForTimeout(4200); // ~4 ticks
  await page.click('#btnPause');

  const score = parseInt(await page.locator('#score').innerText(), 10);
  expect(score).toBeGreaterThan(0);
});

test('end-run modal does not dismiss on backdrop click', async ({ page }) => {
  await page.goto('/');

  // Open the end-run modal directly — we're testing the backdrop-click
  // guard, not the run-ended trigger logic. Setting .hidden = false mirrors
  // what openModal() does for visibility purposes.
  await page.evaluate(() => {
    document.getElementById('endRunModal')!.hidden = false;
  });
  await expect(page.locator('#endRunModal')).toBeVisible();

  // Click the backdrop in a corner — the center of the backdrop is covered
  // by the modal panel. The modal must remain visible after the click.
  await page.locator('#endRunBackdrop').click({ position: { x: 10, y: 10 } });
  await expect(page.locator('#endRunModal')).toBeVisible();

  // The explicit Close button still dismisses as expected.
  await page.click('#endRunDismiss');
  await expect(page.locator('#endRunModal')).toBeHidden();
});

test('a new player gets a tip, can hide it and sees why a shift failed', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#coach')).toContainText('Press Start');
  await page.click('#btnCoachHide');
  await expect(page.locator('#coach')).toBeHidden();
  await page.evaluate(() => { (window as any).__SIM__.budget = -1000; });
  await page.click('#btnStart');
  await expect(page.locator('#endRunAdvice')).toContainText('budget ran out');
});

test('a finished daily shift can be copied as a short result', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.locator('#welcomeDismiss').click({ timeout: 2000 }).catch(() => {});
  await page.click('#btnStartDaily');
  await page.evaluate(() => { (window as any).__SIM__.budget = -1000; });
  await page.click('#btnStart');
  await page.click('#endRunShare');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('daily shift');
});

test('the end screen starts the daily shift in one press, once', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { (window as any).__SIM__.budget = -1000; });
  await page.click('#btnStart');
  await page.click('#endRunDaily');
  await expect(page.locator('#btnStart')).toBeDisabled();
  await page.evaluate(() => { (window as any).__SIM__.budget = -1000; });
  await expect(page.locator('#endRunModal')).toBeVisible();
  await expect(page.locator('#endRunDaily')).toBeHidden();
});
