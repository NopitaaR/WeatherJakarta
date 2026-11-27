import { expect, test } from '@playwright/test';

test('shows the Jakarta hourly forecast', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('ion-title').first()).toContainText('Cuaca Jakarta');
  await expect(page.locator('#forecast ion-item').first()).toContainText('°C');
});
