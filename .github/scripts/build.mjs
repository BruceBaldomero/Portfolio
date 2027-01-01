// Runs before every deploy, and as a check on pull requests (with --check).
// 1. Fails if any page references a local file that doesn't exist.
// 2. Stamps the dates that would otherwise go stale, from git history and today's date:
//    sitemap <lastmod>, JSON-LD "dateModified", and the no-JS fallbacks for the
//    footer year and the years-at-work tile (the page's own JS updates those for everyone else).
// With --check it only checks and changes no files.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, normalize } from 'node:path';

const checkOnly = process.argv.includes('--check');
const today = new Date();
const year = String(today.getUTCFullYear());
const pages = readdirSync('.').filter(f => f.endsWith('.html'));
const problems = [];
const stamped = [];

// Date of the last commit that touched a file, e.g. 2027-01-01 (needs full history: fetch-depth 0).
const lastChanged = file => execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { encoding: 'utf8' }).trim();

// 1. Every local src/href/url() must exist. (main.css is the untouched template and is skipped.)
for (const file of [...pages, 'site.webmanifest', 'assets/css/custom.css']) {
	const text = readFileSync(file, 'utf8');
	const refs = [...text.matchAll(/(?:src|href)="([^"]+)"|url\(["']?([^"')]+)["']?\)|"src":\s*"([^"]+)"/g)]
		.map(m => m[1] || m[2] || m[3]);
	for (const ref of refs) {
		if (/^(https?:|mailto:|data:|#|\/\/)/.test(ref)) continue;
		const clean = ref.split(/[?#]/)[0];
		const path = clean.startsWith('/') ? clean.slice(1) : normalize(join(dirname(file), clean));
		if (path && path !== '.' && !existsSync(path)) problems.push(`${file}: missing file ${ref}`);
	}
}

// 2a. Sitemap: each page's <lastmod> is the date that page last changed.
const sitemap = readFileSync('sitemap.xml', 'utf8').replace(
	/<loc>https:\/\/brucebaldomero\.com\/([^<]*)<\/loc>(\s*)<lastmod>([^<]*)<\/lastmod>/g,
	(all, path, gap, old) => {
		const file = path || 'index.html';
		if (!existsSync(file)) { problems.push(`sitemap.xml lists ${path || '/'}, but ${file} doesn't exist`); return all; }
		const date = lastChanged(file);
		if (date !== old) stamped.push(`sitemap ${path || '/'}: ${old} -> ${date}`);
		return `<loc>https://brucebaldomero.com/${path}</loc>${gap}<lastmod>${date}</lastmod>`;
	});

// 2b. Pages: JSON-LD dateModified, footer year, years-at-work tile.
const updated = {};
for (const file of pages) {
	const before = readFileSync(file, 'utf8');
	const html = before
		.replace(/("dateModified":\s*")[^"]*"/, (all, open) => `${open}${lastChanged(file)}"`)
		.replace(/(<span class="copyright-year">)\d{4}(<\/span>)/g, `$1${year}$2`)
		.replace(/(data-years-since="([\d-]+)"[^>]*>)\d+\+/g,
			(all, open, since) => `${open}${Math.floor((today - new Date(since)) / 31557600000)}+`);
	if (html !== before) { updated[file] = html; stamped.push(`${file}: dates refreshed`); }
}

if (!checkOnly) {
	writeFileSync('sitemap.xml', sitemap);
	for (const [file, html] of Object.entries(updated)) writeFileSync(file, html);
}

console.log(stamped.length ? `${checkOnly ? 'Would stamp' : 'Stamped'}:\n  ${stamped.join('\n  ')}` : 'All dates already current.');
if (problems.length) {
	console.error(`\n${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
	process.exit(1);
}
console.log(`Checked ${pages.length} pages: every local file they use exists.`);
