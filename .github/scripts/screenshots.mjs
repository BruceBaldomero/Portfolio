// Monthly: re-shoots the ISKO Studio and Mukha Face Yoga homepages used in the Projects section.
// A file is only replaced when the site has visibly changed, so an unchanged month opens no pull request.
// Sets the GitHub Actions step output changed=true/false.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';

const sites = [
	{ url: 'https://iskostudio.com/', file: 'images/iskostudio.jpg' },
	// .hero-notice is Mukha's dated booking announcement ("January is the only month..."), which would date the image
	{ url: 'https://mukhafaceyoga.com/', file: 'images/mukhafaceyoga.jpg', hide: ['.hero-notice'] },
];
const cookieButton = /^(decline|no thanks|reject|reject all)$/i; // say no to analytics before capturing
const THRESHOLD = 1; // % of pixels that must differ noticeably to count as a real change

const browser = await chromium.launch();
const changed = [];

for (const site of sites) {
	// 1440×900 CSS pixels at a 2000/1440 device scale gives exactly 2000×1250, matching the current images
	const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2000 / 1440 });
	await page.goto(site.url, { waitUntil: 'networkidle', timeout: 60000 });
	await page.waitForTimeout(1500);
	const decline = page.getByRole('button', { name: cookieButton });
	if (await decline.count()) await decline.first().click();
	for (const selector of site.hide || []) {
		await page.locator(selector).evaluateAll(els => els.forEach(el => { el.style.display = 'none'; }));
	}
	await page.mouse.move(0, 0);
	await page.waitForTimeout(1500);
	const shot = await page.screenshot({ type: 'jpeg', quality: 82 });
	await page.close();

	const diff = existsSync(site.file) ? await difference(readFileSync(site.file), shot) : 100;
	console.log(`${site.url}: ${diff.toFixed(2)}% of pixels changed`);
	if (diff > THRESHOLD) { writeFileSync(site.file, shot); changed.push(site.file); }
}
await browser.close();

console.log(changed.length ? `Updated: ${changed.join(', ')}` : 'No visible changes.');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed.length > 0}\n`);

// Compares two JPEGs at thumbnail size (which smooths over compression noise) in a blank page.
async function difference(a, b) {
	const page = await browser.newPage();
	const result = await page.evaluate(async ([srcA, srcB]) => {
		const load = src => new Promise((ok, fail) => { const img = new Image(); img.onload = () => ok(img); img.onerror = fail; img.src = src; });
		const canvas = new OffscreenCanvas(200, 125);
		const ctx = canvas.getContext('2d');
		const pixels = img => { ctx.clearRect(0, 0, 200, 125); ctx.drawImage(img, 0, 0, 200, 125); return ctx.getImageData(0, 0, 200, 125).data; };
		const [pa, pb] = [pixels(await load(srcA)), pixels(await load(srcB))];
		let off = 0;
		for (let i = 0; i < pa.length; i += 4) {
			if (Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]) > 48) off++;
		}
		return (off / (pa.length / 4)) * 100;
	}, [a, b].map(buf => `data:image/jpeg;base64,${buf.toString('base64')}`));
	await page.close();
	return result;
}
