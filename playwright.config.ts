import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env['PORT'] ?? 3000);

export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: Boolean(process.env['CI']),
    retries: process.env['CI'] ? 2 : 0,
    reporter: 'list',
    use: {
        baseURL: `http://localhost:${PORT}`,
        // 한국어 브라우저로 본다. 기본값(en-US)이면 처음 여는 주소가 영어 화면으로 옮겨진다 (docs/architecture.md 3.3절)
        locale: 'ko-KR',
        trace: 'on-first-retry',
    },
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        {
            name: 'reduced-motion',
            use: { ...devices['Desktop Chrome'], contextOptions: { reducedMotion: 'reduce' } },
        },
        { name: 'mobile', use: { ...devices['Pixel 7'] } },
    ],
    webServer: {
        command: 'pnpm build && pnpm start',
        port: PORT,
        reuseExistingServer: !process.env['CI'],
        timeout: 180_000,
    },
});
