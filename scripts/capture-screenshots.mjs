import { chromium } from 'playwright';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

function findPlaywrightChrome() {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return undefined;
  const msPlaywright = path.join(localAppData, 'ms-playwright');
  if (!existsSync(msPlaywright)) return undefined;
  const dirs = readdirSync(msPlaywright).filter((d) => d.startsWith('chromium-')).sort().reverse();
  for (const dir of dirs) {
    const exe = path.join(msPlaywright, dir, 'chrome-win64', 'chrome.exe');
    if (existsSync(exe)) return exe;
  }
  return undefined;
}

const outDir =
  process.argv[2] ||
  'C:\\Users\\Pratik\\.gemini\\antigravity\\brain\\0e8a9469-6b0c-47f9-8324-2cde57ae507b\\scratch\\screenshots';

await mkdir(outDir, { recursive: true });

const server = spawn('node', ['dist/server/index.js'], {
  env: { ...process.env, PORT: '8095' },
  stdio: 'inherit',
});

async function waitForHealth(url) {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Server did not become healthy');
}

try {
  await waitForHealth('http://127.0.0.1:8095/healthz');
  const executablePath = findPlaywrightChrome();
  const browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  await page.goto('http://127.0.0.1:8095/', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(outDir, '01-landing-desktop.png') });

  await page.evaluate(() => window.scrollTo(0, 950));
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(outDir, '02-story-desktop.png') });

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: /Experience the AI Detective/i }).click();
  await page.getByRole('heading', { name: /The Live Detective Wall/i }).waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '03-detective-wall.png') });

  await page.getByRole('tab', { name: /Item DNA/i }).click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(outDir, '04-item-dna.png') });

  await page.getByRole('tab', { name: /Recovery Radar/i }).click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(outDir, '05-recovery-radar.png') });

  await page.getByRole('button', { name: /My Cases/i }).click();
  await page.getByRole('heading', { name: /My Case Files/i }).waitFor();
  await page.screenshot({ path: path.join(outDir, '06-my-cases.png') });

  // Complete recovery flow to capture Reunited state
  await page.getByRole('button', { name: /AI Detective/i }).click();
  await page.getByRole('tab', { name: /Evidence Threads/i }).click();
  await page.getByRole('button', { name: /Start Ownership Verification/i }).click();
  await page.getByRole('heading', { name: /Verification & Recovery/i }).waitFor();
  const inputs = page.locator('form input[type="text"]');
  const cnt = await inputs.count();
  for (let i = 0; i < cnt; i++) {
    await inputs.nth(i).fill('crescent moon enamel pin and green zipper pull stitching');
  }
  await page.getByRole('button', { name: /Submit Answers for Finder Review/i }).click();
  await page.getByRole('button', { name: /Switch Demo Role to finder/i }).click();
  await page.getByRole('button', { name: /Approve Ownership Claim/i }).click();
  await page.getByRole('button', { name: /Switch Demo Role to owner/i }).click();
  await page.getByRole('button', { name: /Arrange Handover/i }).click();
  const code = (await page.locator('text=/^\\d{8}$/').textContent()).trim();
  await page.getByRole('button', { name: /Switch Demo Role to finder/i }).click();
  await page.getByLabel(/Enter 8-digit recovery code/i).fill(code);
  await page.getByRole('button', { name: /Verify Code & Complete Recovery/i }).click();
  await page.getByText('CASE CLOSED', { exact: true }).waitFor();
  await page.screenshot({ path: path.join(outDir, '07-reunited-desktop.png') });

  // Mobile 390x844 check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://127.0.0.1:8095/', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(outDir, '08-landing-mobile.png') });

  await page.goto('http://127.0.0.1:8095/#detective', { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(outDir, '09-detective-mobile.png') });

  console.log('Screenshots captured. Console errors:', JSON.stringify(consoleErrors));
  await browser.close();
} finally {
  server.kill('SIGTERM');
}
