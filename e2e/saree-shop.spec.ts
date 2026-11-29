import { test, expect } from '@playwright/test';

test('GVB visitors can open the Saree Shop and find separated storefront and admin destinations', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Saree Shop' }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await expect(page.getByRole('heading', { name: 'GVB Saree Store.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open saree collection' })).toHaveAttribute('href', 'https://gvb-saree-store.satinycornbread2.chatgpt.site/');
  await expect(page.getByRole('link', { name: 'Admin sign-in' })).toHaveAttribute('href', 'https://saree-finder-by-gvb.satinycornbread2.chatgpt.site/shop-admin.html');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
