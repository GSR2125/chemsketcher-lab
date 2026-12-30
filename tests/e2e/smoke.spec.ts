import { test, expect } from '@playwright/test';

test('loads ChemSketcher Lab shell, Ketcher, and RDKit.js completely offline', async ({ page }) => {
  const externalRequests: string[] = [];
  page.on('request', (req) => {
    const url = req.url();
    if (url.startsWith('http://') || url.startsWith('https://')) {
      if (!url.startsWith('http://127.0.0.1:4173')) {
        externalRequests.push(url);
      }
    }
  });

  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  const notFoundUrls: string[] = [];
  page.on('response', (res) => {
    if (res.status() >= 400) {
      notFoundUrls.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.goto('/');

  await expect(page.getByText('ChemSketcher Lab')).toBeVisible();
  await expect(page.getByTestId('ketcher-status')).toContainText('Ketcher: ready', { timeout: 30000 });
  await expect(page.getByTestId('rdkit-status')).toContainText('RDKit: v', { timeout: 30000 });

  // Verify view toggles work in the top toolbar
  const viewToolbar = page.getByRole('toolbar', { name: 'View overlays' });
  await viewToolbar.getByRole('button', { name: 'Crosshair' }).click();
  await viewToolbar.getByRole('button', { name: 'Grid' }).click();
  await viewToolbar.getByRole('button', { name: 'Analysis' }).click();
  await expect(page.getByRole('complementary', { name: 'Analysis Panel' })).toBeHidden();
  await viewToolbar.getByRole('button', { name: 'Analysis' }).click();
  await expect(page.getByRole('complementary', { name: 'Analysis Panel' })).toBeVisible();

  // Verify zero external network requests at runtime
  expect(externalRequests).toEqual([]);
  // Verify no missing non-favicon resources
  expect(notFoundUrls.filter((u) => !/favicon\.ico/i.test(u))).toEqual([]);
  // Verify zero JS console errors (ignore browser favicon 404 message)
  expect(
    consoleErrors.filter((e) => !/favicon/i.test(e) && !/status of 404/i.test(e)),
  ).toEqual([]);
});
