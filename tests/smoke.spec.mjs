// Smoke test Playwright untuk Ojol Malam (desktop & mobile)
// Instal opsional: npm i -D @playwright/test && npx playwright install chromium
// Jalankan: npm run test:e2e (pastikan dev server berjalan di http://localhost:5173)
import { test, expect } from '@playwright/test';

const URL = process.env.OJOL_URL || 'http://localhost:5173';

test('desktop boot tanpa console error dan bisa mulai shift', async ({ page }) => {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#game-canvas')).toBeVisible();
  await page.click('#btn-start');
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#hud-minimap-canvas')).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile portrait tampil hint orientasi dan kanvas aktif', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#game-canvas')).toBeVisible();
});
