import { test, expect } from '@playwright/test';

test('user can react to a post', async ({ page }) => {
    // Login
    await page.goto('/login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');

    // Wait for feed to load
    await page.waitForSelector('.post-card');

    // Find the first post's reaction button
    const firstPost = page.locator('.post-card').first();
    const reactionBtn = firstPost.locator('button:has-text("Like")').first();

    // Hover to show popup
    await reactionBtn.hover();
    await page.waitForTimeout(600); // Wait for hover delay

    // Click "Love" reaction
    const loveBtn = firstPost.locator('button[title="Love"]');
    await expect(loveBtn).toBeVisible();
    await loveBtn.click();

    // Verify button updates
    await expect(firstPost.locator('button:has-text("Love")')).toBeVisible();
    
    // Verify count updates (assuming it was 0 or checking increment might be hard without knowing initial state)
    // But we can check if the icon changed color/text
    
    // Reload to verify persistence
    await page.reload();
    await expect(firstPost.locator('button:has-text("Love")')).toBeVisible();
});
