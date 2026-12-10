
import { test, expect } from '@playwright/test';

test('cockpit loads successfully', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/localhost:4010/);

  await expect(page.locator('body')).toBeVisible();

  await expect(
    page.getByText('Create Incident', { exact: false }).first()
  ).toBeVisible();
});
