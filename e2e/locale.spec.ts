import { expect, test } from '@playwright/test';

test('한국어 브라우저는 주소에 언어 없이 한국어 화면을 본다', async ({ page }) => {
    await page.goto('/about');
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
});

test('주소에 언어를 적으면 그 언어의 화면이 열린다', async ({ page }) => {
    await page.goto('/ja/about');
    await expect(page).toHaveURL(/\/ja\/about$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('main')).toBeVisible();
});

test('한국어를 적은 주소는 언어 없는 주소로 옮긴다', async ({ page }) => {
    await page.goto('/ko/about');
    await expect(page).toHaveURL(/\/about$/);
    await expect(page).not.toHaveURL(/\/ko\//);
});

test('없는 주소는 어느 언어에서나 찾을 수 없음 화면이다', async ({ page }) => {
    for (const path of ['/nope', '/en/nope']) {
        const response = await page.goto(path);
        expect(response?.status()).toBe(404);
        await expect(page.getByRole('link', { name: 'Back to Home' })).toBeVisible();
    }
});

// 페이지가 og:image 에 적은 주소로 요청한다. 글의 이미지 주소는 Next 가 정해 직접 적을 수 없다
for (const path of ['/', '/en', '/blog', '/en/blog']) {
    test(`공유 미리보기 이미지가 열린다 ${path}`, async ({ page, request }) => {
        await page.goto(path);
        const src = await page.locator('meta[property="og:image"]').first().getAttribute('content');
        expect(src).not.toBeNull();
        const response = await request.get(new URL(src ?? '').pathname);
        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toContain('image/png');
    });
}

test('글의 공유 미리보기 이미지가 어느 언어에서나 열린다', async ({ page, request }) => {
    for (const prefix of ['', '/en']) {
        await page.goto(`${prefix}/blog`);
        const href = await page.locator('main a[href*="/blog/"]').first().getAttribute('href');
        // 공개한 글이 없으면 볼 이미지가 없다
        test.skip(href === null, '공개한 글이 없다');
        await page.goto(href ?? '');
        const src = await page.locator('meta[property="og:image"]').first().getAttribute('content');
        const response = await request.get(new URL(src ?? '').pathname);
        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toContain('image/png');
    }
});

test('헤더의 언어 버튼으로 지금 페이지의 다른 언어 주소로 간다', async ({ page }) => {
    await page.goto('/about');
    await page.getByRole('button', { name: '언어 바꾸기' }).click();
    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem')).toHaveText(['한국어', 'English', '日本語', '中文']);
    await expect(menu.getByRole('menuitem', { name: '한국어' })).toHaveAttribute(
        'aria-current',
        'true',
    );

    await menu.getByRole('menuitem', { name: '日本語' }).click();
    await expect(page).toHaveURL(/\/ja\/about$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
});

test('언어를 바꿔도 주소의 ? 뒤와 # 뒤가 남는다', async ({ page }) => {
    await page.goto('/?from=test#projects');
    await page.getByRole('button', { name: '언어 바꾸기' }).click();
    await page.getByRole('menuitem', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/en\?from=test#projects$/);
});

test.describe('영어 브라우저', () => {
    test.use({ locale: 'en-US' });

    test('처음 오면 영어 화면으로 한 번 옮기고, 그 뒤로는 주소대로 보여 준다', async ({ page }) => {
        await page.goto('/about');
        await expect(page).toHaveURL(/\/en\/about$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');

        // 한 번 옮긴 뒤에는 언어 없는 주소를 한국어 화면으로 연다
        await page.goto('/about');
        await expect(page).toHaveURL(/\/about$/);
        await expect(page).not.toHaveURL(/\/en\//);
        await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    });

    test('한국어를 적은 주소로 오면 한국어 화면에 머문다', async ({ page }) => {
        await page.goto('/ko/about');
        await expect(page).toHaveURL(/\/about$/);
        await expect(page).not.toHaveURL(/\/en\//);
        await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    });

    test('한국어 항목의 주소를 바로 열어도 한국어 화면에 머문다', async ({ page }) => {
        await page.goto('/en/about');
        await page.getByRole('button', { name: 'Change language' }).click();
        const href = await page.getByRole('menuitem', { name: '한국어' }).getAttribute('href');
        // 새 탭으로 열 때처럼 클릭 처리를 거치지 않고 연다
        await page.goto(href ?? '');
        await expect(page).toHaveURL(/\/about$/);
        await expect(page).not.toHaveURL(/\/(en|ko)\//);
        await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    });

    test('한국어를 고르면 영어 화면으로 되돌아가지 않는다', async ({ page }) => {
        // 주소에 언어를 적어 들어와 쿠키가 없다
        await page.goto('/en/about');
        await page.getByRole('button', { name: 'Change language' }).click();
        await page.getByRole('menuitem', { name: '한국어' }).click();
        await expect(page).toHaveURL(/\/about$/);
        await expect(page).not.toHaveURL(/\/en\//);
        await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    });

    test('영어 화면의 링크는 영어 화면으로 간다', async ({ page, isMobile }) => {
        await page.goto('/en');
        // 좁은 화면에서는 헤더의 메뉴가 패널 안에 있다. 어느 화면에나 있는 푸터의 메뉴로 본다
        const nav = page.getByRole('navigation', { name: isMobile ? 'Footer menu' : 'Main menu' });
        await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/en/about');
        await nav.getByRole('link', { name: 'About' }).click();
        await expect(page).toHaveURL(/\/en\/about$/);
        // 지금 메뉴는 헤더만 나타낸다. 주소에 언어가 있어도 메뉴를 찾는다
        if (!isMobile) {
            await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute(
                'aria-current',
                'page',
            );
        }
    });
});

test('영어 화면은 문구를 영어로 그리고, 한국어 화면은 한국어로 그린다', async ({ page }) => {
    await page.goto('/en/guestbook');
    await expect(page.getByRole('button', { name: 'Leave a note' })).toBeVisible();
    await expect(page).toHaveTitle(/Guestbook/);

    await page.goto('/guestbook');
    await expect(page.getByRole('button', { name: '낙서 남기기' })).toBeVisible();
    await expect(page).toHaveTitle(/방명록/);
});

test('영어 화면에서도 작성한 글은 한국어로 표시한다', async ({ page }) => {
    await page.goto('/en/about');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    // 경력의 글은 번역하지 않는다. 그 요소에 한국어라고 적는다
    await expect(page.locator('main [lang="ko"]').first()).toBeAttached();
});

test('공유 미리보기의 언어 값은 화면의 언어를 따른다', async ({ page }) => {
    const ogLocale = page.locator('meta[property="og:locale"]');
    await page.goto('/en');
    await expect(ogLocale).toHaveAttribute('content', 'en_US');
    await page.goto('/');
    await expect(ogLocale).toHaveAttribute('content', 'ko_KR');
});

test('일본어 화면은 문구를 일본어로 그린다', async ({ page }) => {
    await page.goto('/ja/guestbook');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('button', { name: '落書きを残す' })).toBeVisible();
    await expect(page).toHaveTitle(/ゲストブック/);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'ja_JP');
});

test('중국어 화면은 문구를 중국어로 그린다', async ({ page }) => {
    await page.goto('/zh/guestbook');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh');
    await expect(page.getByRole('button', { name: '留下涂鸦' })).toBeVisible();
    await expect(page).toHaveTitle(/留言板/);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'zh_CN');
});

test('제목 아래 한 줄은 한국어 화면에서 영어로, 일본어 · 중국어 화면에서 그 언어로 그린다', async ({
    page,
}) => {
    await page.goto('/');
    await expect(page.getByText('Here are some of my recent projects.')).toBeVisible();
    await page.goto('/ja');
    await expect(page.getByText('最近のプロジェクトをいくつかご紹介します。')).toBeVisible();
    await page.goto('/zh');
    await expect(page.getByText('这里是我最近做的一些项目。')).toBeVisible();
});
