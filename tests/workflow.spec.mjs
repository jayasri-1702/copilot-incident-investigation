import { test, expect } from '@playwright/test';

test.beforeEach(async ({ request }) => {
  const response = await request.post('/api/reset', { headers: { 'x-signaldesk-client': 'local-ui' }, data: {} });
  expect(response.ok()).toBeTruthy();
});

test('desktop investigation, approval gate, recovery and export', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'From signal to a safer decision.' })).toBeVisible();
  await expect(page.getByText('Synthetic replay', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: /^HTTP 5xx:/ })).toBeVisible();
  await page.screenshot({ path: 'artifacts/screenshots/01-workspace-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Investigate alert', exact: true }).click();
  await expect(page.getByText('Investigation complete', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Prepare proposal', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Roll back checkout-api to 2.8.0' })).toBeVisible();
  await page.screenshot({ path: 'artifacts/screenshots/02-proposal-desktop.png', fullPage: true });
  await page.getByRole('tabpanel').getByRole('button', { name: 'Review proposal' }).click();
  await expect(page.getByRole('button', { name: 'Accept demo proposal' })).toBeDisabled();
  await page.getByPlaceholder('Review confirmation').fill('APPROVE INC-1042');
  await page.getByRole('button', { name: 'Accept demo proposal' }).click();
  await page.getByRole('button', { name: 'Run recovery replay' }).click();
  await expect(page.getByText('Recovery replay complete', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'artifacts/screenshots/03-recovery-desktop.png', fullPage: true });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export incident evidence', exact: true }).click();
  const downloaded = await downloadPromise;
  expect(downloaded.suggestedFilename()).toBe('INC-1042-evidence.json');
  await page.getByRole('button', { name: 'Audit trail', exact: true }).click();
  await expect(page.getByText('review.approved', { exact: true })).toBeVisible();
  await expect(page.getByText('recovery.replayed', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'artifacts/screenshots/04-audit-desktop.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('pause, duplicate suppression and owner escalation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('switch', { name: 'Workflow enabled' }).click();
  await expect(page.getByRole('button', { name: 'Investigate alert', exact: true })).toBeDisabled();
  await page.getByRole('switch', { name: 'Workflow enabled' }).click();
  await page.getByRole('button', { name: /Replay incoming alert/ }).click();
  await page.getByRole('button', { name: /Replay incoming alert/ }).click();
  await expect(page.getByText('Duplicate alert suppressed.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /INC-1043.*Autoscaler/ }).click();
  await page.getByRole('button', { name: 'Investigate alert', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare owner ticket', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Owner review: Autoscaler at its configured ceiling' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export ticket', exact: true })).toBeVisible();
});

test('mobile and narrow desktop remain usable without overflow', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Alert inbox' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
    if (viewport.width === 390) {
      await page.screenshot({ path: 'artifacts/screenshots/05-mobile-inbox.png', fullPage: true });
      await page.getByRole('button', { name: /INC-1042.*Error rate/ }).click();
      await page.getByRole('button', { name: 'Investigate alert', exact: true }).click();
      await page.getByRole('button', { name: 'Prepare proposal', exact: true }).click();
      await page.screenshot({ path: 'artifacts/screenshots/06-mobile-proposal.png', fullPage: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
    }
    await page.getByRole('button', { name: 'System map', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'One workflow. Clear boundaries.' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  }
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.screenshot({ path: 'artifacts/screenshots/07-system-map.png', fullPage: true });
});