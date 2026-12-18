import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots');

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test.describe('KARMEY Critical Mobile & Desktop Flows', () => {
  test('Worker 5-step flow (register -> voice onboarding -> confirm -> available -> interest) + screenshots', async ({
    page,
  }, testInfo) => {
    const projectName = testInfo.project.name;

    await page.goto('/');
    await expect(page.getByText('KARMEY').first()).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `landing-${projectName}.png`),
      fullPage: true,
    });

    if (projectName === 'desktop') {
      return;
    }

    // 1. Register as Worker via OTP
    await page.goto('/login?role=worker');
    await page.getByPlaceholder('98200 11101').fill('9820011101');
    await page.getByRole('button', { name: /SMS/i }).click();
    await expect(page.getByPlaceholder('123456')).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `login-otp-${projectName}.png`),
      fullPage: true,
    });
    await page.getByPlaceholder('123456').fill('123456');
    await page.getByRole('button', { name: /Verify|कोड पक्का|कोड तपासा/i }).click();

    // 2. Voice onboarding
    await page.waitForURL('**/worker/onboarding');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `worker-onboarding-step1-${projectName}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: /Next|आगे|पुढे/i }).click();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `worker-onboarding-voice-${projectName}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: /Sample Voice|नमूना|नमुना/i }).click();

    // 3. Confirm extracted profile
    await expect(page.getByRole('button', { name: /Confirm|पक्का|नक्की/i })).toBeVisible({
      timeout: 10000,
    });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `worker-onboarding-confirm-${projectName}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: /Confirm|पक्का|नक्की/i }).click();

    await expect(page.getByText(/KARMEY/i).first()).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `worker-onboarding-done-${projectName}.png`),
      fullPage: true,
    });

    // 4. Worker home: mark available + express interest
    await page.goto('/worker');
    const availBtn = page.getByRole('button', { name: /उपलब्ध|व्यस्त|Available/i });
    await expect(availBtn).toBeVisible();
    await availBtn.click();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `worker-home-${projectName}.png`),
      fullPage: true,
    });

    const interestBtn = page.getByRole('button', { name: /interested|चाहिए|करायचे/i }).first();
    if (await interestBtn.isVisible()) {
      await interestBtn.click();
    }

    // 5. Worker Profile + Public Shareable Card (no phone exposed)
    await page.goto('/worker/profile');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `worker-profile-${projectName}.png`),
      fullPage: true,
    });

    await page.goto('/card/ramesh-electrician-andheri');
    await expect(page.getByText(/Ramesh/i).first()).toBeVisible();
    await expect(page.getByText('+919820011101')).toHaveCount(0);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `karmey-card-${projectName}.png`),
      fullPage: true,
    });
  });

  test('Hirer 5-step flow (register -> post job -> shortlist -> buy credits -> unlock) + reduced motion + admin', async ({
    page,
  }, testInfo) => {
    const projectName = testInfo.project.name;

    await page.emulateMedia({ reducedMotion: 'reduce' });

    // 1. Register as Hirer via OTP
    await page.goto('/login?role=hirer');
    await page.getByPlaceholder('98200 11101').fill('9820022201');
    await page.getByRole('button', { name: /SMS/i }).click();
    await page.getByPlaceholder('123456').fill('123456');
    await page.getByRole('button', { name: /Verify|कोड पक्का|कोड तपासा/i }).click();

    await page.waitForURL('**/hirer');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `hirer-home-${projectName}.png`),
      fullPage: true,
    });

    // 2. Post Job wizard
    await page.goto('/hirer/post-job');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `hirer-post-job-${projectName}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: /Next|आगे|पुढे/i }).click();
    await page.getByRole('button', { name: /Next|आगे|पुढे/i }).click();
    await page.getByRole('button', { name: /Next|आगे|पुढे/i }).click();
    await page.getByRole('button', { name: /Find Matched Workers/i }).click();

    // 3. Shortlist view
    await page.waitForURL('**/hirer/jobs**');
    await expect(page.getByText(/Ramesh/i).first()).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `hirer-shortlist-${projectName}.png`),
      fullPage: true,
    });

    // 4. Buy Credits (UPI intent + server verify)
    await page.goto('/hirer/credits');
    await page.getByRole('button', { name: /Pay ₹79/i }).click();
    await expect(page.getByRole('button', { name: /Verify Payment/i })).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `hirer-credits-${projectName}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: /Verify Payment/i }).click();
    await expect(page.getByText(/Payment verified/i)).toBeVisible();

    // 5. Unlock Contact 3-step sheet
    await page.goto('/hirer/jobs');
    const unlockBtn = page.getByRole('button', { name: /Unlock|खोलें|उघडा/i }).first();
    await unlockBtn.click();
    await page.getByRole('button', { name: /Next|आगे|पुढे/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Unlock|खोलें|उघडा/i }).click();
    await expect(page.getByRole('dialog').getByText('+919820011101')).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `hirer-unlock-revealed-${projectName}.png`),
      fullPage: true,
    });

    // 6. Admin console (desktop screenshot)
    if (projectName === 'desktop') {
      await page.goto('/login?role=admin&next=/admin');
      await page.getByPlaceholder('98200 11101').fill('9999900000');
      await page.getByRole('button', { name: /SMS/i }).click();
      await page.getByPlaceholder('123456').fill('123456');
      await page.getByRole('button', { name: /Verify|कोड पक्का|कोड तपासा/i }).click();
      await page.waitForURL('**/admin');
      await expect(page.getByText('KARMEY ADMIN')).toBeVisible();
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `admin-dashboard-desktop.png`),
        fullPage: true,
      });
    }
  });
});
