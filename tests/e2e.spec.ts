import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('RECLAIM AI End-to-End & Accessibility', () => {
  test('landing page renders cleanly with zero Axe WCAG AA violations across viewports', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /MISSING\?/i })).toBeVisible();

    const axeLanding = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axeLanding.violations).toEqual([]);

    // Verify no horizontal overflow across 1440, 1024, 390, 320
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 390, height: 844 },
      { width: 320, height: 640 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `Horizontal overflow detected at ${vp.width}x${vp.height}`).toBe(false);
    }

    expect(errors).toEqual([]);
  });

  test('completes the full 90s AI Detective demo through Reunited receipt and passes Axe', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. Launch isolated demo
    await page.getByRole('button', { name: /Experience the AI Detective/i }).click();
    await expect(page.getByRole('heading', { name: /The Live Detective Wall/i })).toBeVisible();

    // 2. Inspect Item DNA and Recovery Radar tabs
    await page.getByRole('tab', { name: /Item DNA/i }).click();
    await expect(page.getByText(/Waxed canvas/i).first()).toBeVisible();

    await page.getByRole('tab', { name: /Recovery Radar/i }).click();
    await expect(page.getByText(/SCHEMATIC HAVERSINE RADAR/i)).toBeVisible();

    await page.getByRole('tab', { name: /Evidence Threads/i }).click();

    const axeBoard = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axeBoard.violations).toEqual([]);

    // 3. Start ownership verification
    await page.getByRole('button', { name: /Start Ownership Verification/i }).click();
    await expect(page.getByRole('heading', { name: /Verification & Recovery/i })).toBeVisible();

    const inputs = page.locator('form input[type="text"]');
    const count = await inputs.count();
    for (let i = 0; i < count; i++) {
      await inputs.nth(i).fill('crescent moon enamel pin and green zipper pull stitching');
    }
    await page.getByRole('button', { name: /Submit Answers for Finder Review/i }).click();

    // 4. Switch to finder role and approve claim
    await page.getByRole('button', { name: /Switch Demo Role to finder/i }).click();
    await expect(page.getByText(/PROTECTED FINDER EVIDENCE/i)).toBeVisible();
    await page.getByRole('button', { name: /Approve Ownership Claim/i }).click();

    // 5. Switch back to owner, arrange handover, copy 8-digit code
    await page.getByRole('button', { name: /Switch Demo Role to owner/i }).click();
    await page.getByRole('button', { name: /Arrange Handover/i }).click();
    const codeLocator = page.locator('text=/^\\d{8}$/');
    await expect(codeLocator).toBeVisible();
    const code = (await codeLocator.textContent())!.trim();

    // 6. Switch to finder, enter code, confirm Reunited celebration
    await page.getByRole('button', { name: /Switch Demo Role to finder/i }).click();
    await page.getByLabel(/Enter 8-digit recovery code/i).fill(code);
    await page.getByRole('button', { name: /Verify Code & Complete Recovery/i }).click();

    await expect(page.getByText('CASE CLOSED', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /Print Recovery Receipt/i })).toBeVisible();

    const axeRecovery = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axeRecovery.violations).toEqual([]);

    // 7. Navigate to My Cases & Explore & Report Lost Item
    await page.getByRole('button', { name: /My Cases/i }).click();
    await expect(page.getByRole('heading', { name: /My Case Files/i })).toBeVisible();

    await page.getByRole('button', { name: /Explore/i }).click();
    await expect(page.getByRole('heading', { name: /Explore Case Files/i })).toBeVisible();

    await page.getByRole('button', { name: /Report Item/i }).click();
    await expect(page.getByRole('heading', { name: /Open a Lost Item Case/i })).toBeVisible();
  });
});
