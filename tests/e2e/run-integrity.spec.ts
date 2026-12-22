import { test, expect } from '@playwright/test';

test('buying while paused is not flagged and the preset is locked mid-run', async ({ page }) => {
  await page.goto('/');
  await page.locator('#btnStart').click();
  await expect(page.locator('#presetSelect')).toBeDisabled();
  await page.waitForTimeout(2500);
  await page.locator('#btnPause').click();
  await page.locator('#btnCapHire').click();
  await page.waitForTimeout(500);
  await expect(page.locator('#integrityBadge')).toBeHidden();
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
