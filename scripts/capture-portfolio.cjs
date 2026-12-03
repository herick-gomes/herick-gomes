const { chromium } = require('playwright');
const fs = require('node:fs/promises');

const dir = 'assets/portfolio';
const desktop = { width: 1440, height: 1000 };
const mobile = { width: 390, height: 844 };
const timeout = 180000;

async function ready(page, selector) {
    await page.locator(selector).first().waitFor({ state: 'visible', timeout });
}
async function shot(page, name, viewport = desktop) {
    await page.setViewportSize(viewport);
    await page.evaluate(async () => {
        window.scrollTo(0, 0);
        await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 4000))]);
        const imgs = [...document.images].filter(i => {
            const b = i.getBoundingClientRect();
            return b.top < innerHeight && b.bottom > 0;
        });
        await Promise.race([Promise.allSettled(imgs.map(i => i.decode())), new Promise(r => setTimeout(r, 6000))]);
    });
    await page.screenshot({ path: dir + '/' + name + '.jpg', type: 'jpeg', quality: 86, animations: 'disabled', timeout: 30000 });
}
async function visit(browser, url, run) {
    const context = await browser.newContext({ viewport: desktop, locale: 'en-US', reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(timeout);
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout });
        await run(page);
    } finally {
        await context.close();
    }
}
(async () => {
    await fs.mkdir(dir, { recursive: true });
    const browser = await chromium.launch();
    try {
        await visit(browser, 'https://booking-portfolio-demo-gsy8.onrender.com/', async page => {
            await ready(page, '.business-choice');
            await page.getByLabel('Language / Idioma').selectOption('en');
            await shot(page, 'booking-desktop');
            await shot(page, 'booking-mobile', mobile);
        });
        await visit(browser, 'https://efood-kappa-three.vercel.app/', async page => {
            await ready(page, 'a[href^="/perfil/"]');
            await page.getByLabel('Language / Idioma').selectOption('en-US');
            await shot(page, 'efood-desktop');
            await shot(page, 'efood-mobile', mobile);
            await page.setViewportSize(desktop);
            await page.locator('a[href^="/perfil/"]').first().click();
            await page.getByText('Explore the menu', { exact: true }).waitFor({ timeout });
            await shot(page, 'efood-menu');
        });
        await visit(browser, 'https://lista-contatos-silk.vercel.app/', async page => {
            await page.getByText('alex@example.com', { exact: true }).waitFor({ timeout });
            await page.getByLabel('Language / Idioma').selectOption('en-US');
            await shot(page, 'contacts-desktop');
            await shot(page, 'contacts-mobile', mobile);
            await page.setViewportSize(desktop);
            await page.goto('https://lista-contatos-silk.vercel.app/novo', { waitUntil: 'domcontentloaded', timeout });
            await ready(page, '#name');
            await shot(page, 'contacts-form');
        });
        await visit(browser, 'https://pixel-kingdom-gamma.vercel.app/', async page => {
            await ready(page, '#realm-language');
            await page.locator('#realm-language').selectOption('en-US');
            await shot(page, 'pixel-desktop');
            await shot(page, 'pixel-mobile', mobile);
            await page.setViewportSize(desktop);
            await page.locator('[data-preview-pass]').nth(1).click();
            await ready(page, '#preview-dialog');
            await page.screenshot({ path: dir + '/pixel-preview.jpg', type: 'jpeg', quality: 86, animations: 'disabled' });
        });
        await visit(browser, 'https://rota-private-showcase-6yg8.onrender.com/entrar/', async page => {
            await page.getByRole('button', { name: /Explore Live Demo/ }).waitFor({ timeout });
            await shot(page, 'rota-login');
            await page.getByRole('button', { name: /Explore Live Demo/ }).click();
            await page.waitForFunction(() => document.querySelector('#count')?.textContent === '12', { timeout }, { timeout });
            await shot(page, 'rota-desktop');
            await shot(page, 'rota-mobile', mobile);
        });
        console.log('Captured 14 real live-demo screenshots in English.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
