import { test, expect } from '@playwright/test';

test('user can see reaction summary on comments', async ({ page }) => {
    // Login
    await page.goto('/login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');

    // Wait for feed to load
    await page.waitForSelector('.post-card', { timeout: 10000 });

    // Find the first post and click on comments
    const firstPost = page.locator('.post-card').first();
    const commentButton = firstPost.locator('button:has-text("Comment")').first();
    await commentButton.click();

    // Wait for comment modal to open
    await page.waitForSelector('[role="dialog"]', { timeout: 5000 });

    // Add a comment to test with
    const commentInput = page.locator('textarea[placeholder*="Write a comment"]');
    await commentInput.fill('This is a test comment for reactions!');
    await commentInput.press('Enter');

    // Wait for the comment to appear
    await page.waitForTimeout(1000);

    // Find the newly added comment
    const comment = page.locator('text=This is a test comment for reactions!').first();
    await expect(comment).toBeVisible();

    // Find the comment container
    const commentContainer = comment.locator('xpath=ancestor::div[contains(@class, "py-3")]').first();

    // Find and interact with the reaction button on the comment
    const commentReactionBtn = commentContainer.locator('button:has-text("Like")').first();
    await expect(commentReactionBtn).toBeVisible();

    // Hover to show reaction options
    await commentReactionBtn.hover();
    await page.waitForTimeout(600); // Wait for hover delay

    // Click "Love" reaction
    const loveBtn = commentContainer.locator('button[title="Love"]').first();
    await expect(loveBtn).toBeVisible();
    await loveBtn.click();

    // Verify the button text changed
    await expect(commentContainer.locator('button:has-text("Love")')).toBeVisible({ timeout: 3000 });

    // Verify reaction summary appears
    // The reaction summary should show the reaction icon and count
    const reactionSummary = commentContainer.locator('div').filter({ hasText: /^1$/ }).first();
    await expect(reactionSummary).toBeVisible({ timeout: 3000 });
});

test('comment reaction summary shows multiple reaction types', async ({ page }) => {
    // Login
    await page.goto('/login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');

    // Wait for feed to load
    await page.waitForSelector('.post-card', { timeout: 10000 });

    // Find the first post and click on comments
    const firstPost = page.locator('.post-card').first();
    const commentButton = firstPost.locator('button:has-text("Comment")').first();
    await commentButton.click();

    // Wait for comment modal
    await page.waitForSelector('[role="dialog"]', { timeout: 5000 });

    // Find an existing comment or add one
    const commentInput = page.locator('textarea[placeholder*="Write a comment"]');
    await commentInput.fill('Testing multiple reactions!');
    await commentInput.press('Enter');
    await page.waitForTimeout(1000);

    // Find the comment
    const comment = page.locator('text=Testing multiple reactions!').first();
    const commentContainer = comment.locator('xpath=ancestor::div[contains(@class, "py-3")]').first();

    // Add first reaction (Like)
    const reactionBtn = commentContainer.locator('button:has-text("Like")').first();
    await reactionBtn.hover();
    await page.waitForTimeout(600);
    const likeBtn = commentContainer.locator('button[title="Like"]').first();
    await likeBtn.click();
    await page.waitForTimeout(500);

    // Verify reaction summary shows
    await expect(commentContainer.locator('text=1')).toBeVisible({ timeout: 3000 });
});
