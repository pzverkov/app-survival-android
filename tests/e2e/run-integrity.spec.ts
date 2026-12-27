import { test, expect } from '@playwright/test';

test('buying while paused is not flagged and the preset is locked mid-run', async ({ page }) => {
  await page.goto('/');
  await page.locator('#btnStart').click();
  await expect(page.locator('#presetSelect')).toBeDisabled();
  await page.waitForTimeout(2500);
  await page.locator('#btnPause').click();
  await page.locator('.capMore summary').click();
  await page.locator('#btnCapHire').click();
  await page.waitForTimeout(500);
  await expect(page.locator('#integrityBadge')).toHaveJSProperty('hidden', true);
  await page.locator('#btnReset').click();
  await expect(page.locator('#presetSelect')).toBeEnabled();
});

test('a finished run cannot be restarted without a reset', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { (window as any).__SIM__.budget = -1000; });
  await page.locator('#btnStart').click();
  await page.locator('#endRunDismiss').click();
  await expect(page.locator('#btnStart')).toBeDisabled();
  await page.locator('#btnReset').click();
  await expect(page.locator('#btnStart')).toBeEnabled();
});

test('deleting an upgraded component still fails the no-upgrades challenge', async ({ page }) => {
  // A date whose weekly challenge is the no-upgrades one.
  await page.clock.setFixedTime(new Date('2026-01-10T12:00:00Z'));
  await page.goto('/');
  await page.locator('#btnStartWeekly').click();
  await expect(page.locator('#challengeWeekly')).toContainText('Base Tier Only');
  await page.evaluate(() => {
    const sim = (window as any).__SIM__;
    sim.selectedId = sim.components[1].id;
    sim.upgradeSelected();
    sim.deleteSelected();
    sim.timeSec = 100_000;
  });
  await page.locator('#btnStart').click();
  await expect(page.locator('#challengeResults')).toContainText('FAILED');
});

test('a short run with large rewards is not flagged', async ({ page }) => {
  // The score check loads lazily, so wait for it before ending a run.
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    const sim = (window as any).__SIM__;
    sim.applyReward(0, 1660);
    sim.budget = -1000;
  });
  await page.locator('#btnStart').click();
  await expect(page.locator('#endRunDismiss')).toBeVisible();
  // The badge refreshes on the next one-second tick.
  await page.waitForTimeout(1500);
  await expect(page.locator('#integrityBadge')).toHaveJSProperty('hidden', true);
});

test('a run that ends before the score check loads is still checked', async ({ page }) => {
  await page.route(/assets\/integrity-.*\.js$/, async (route) => {
    await new Promise((done) => setTimeout(done, 3000));
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const sim = (window as any).__SIM__;
    sim.applyReward(0, 100_000);
    sim.budget = -1000;
  });
  await page.locator('#btnStart').click();
  await expect(page.locator('#integrityBadge')).toHaveJSProperty('hidden', false, { timeout: 10_000 });
});

test('reset says when it drops a challenge', async ({ page }) => {
  await page.goto('/');
  await page.locator('#btnStartDaily').click();
  await page.locator('#btnReset').click();
  await expect(page.locator('#toast-host')).toContainText('ended without a result');
});
