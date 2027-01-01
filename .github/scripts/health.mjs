// Weekly health check, in the spirit of the status board: every external link on the pages,
// and the HTTPS certificate of each domain the site uses (valid for its name, complete chain, not about to expire).
// Writes health-report.md and exits 1 when something is wrong; the workflow turns that into a GitHub issue.
import { readFileSync, writeFileSync } from 'node:fs';
import tls from 'node:tls';

const pages = ['index.html', 'status-board.html'];
const domains = ['brucebaldomero.com', 'www.brucebaldomero.com', 'iskostudio.com', 'mukhafaceyoga.com'];
const skipHosts = ['fonts.googleapis.com', 'fonts.gstatic.com']; // preconnect hints, not links
const expectedStatus = { 'formspree.io': [405] }; // the form endpoint only accepts POST, so a GET answering 405 means it exists
const blocksBots = ['www.linkedin.com', 'www.instagram.com']; // these refuse automated requests; a refusal isn't a broken link
const WARN_DAYS = 14; // GitHub Pages and most hosts renew at 30 days left, so under 14 means renewal has failed

const problems = [];
const notes = [];

const links = new Set();
for (const page of pages) {
	for (const [, url] of readFileSync(page, 'utf8').matchAll(/href="(https?:\/\/[^"]+)"/g)) {
		const clean = url.replaceAll('&amp;', '&');
		if (!skipHosts.includes(new URL(clean).hostname)) links.add(clean);
	}
}

await Promise.all([...links].map(async url => {
	const host = new URL(url).hostname;
	let status;
	try {
		const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (site health check)' }, signal: AbortSignal.timeout(20000) });
		status = res.status;
	} catch (e) {
		status = e.cause?.code || e.name;
	}
	if (typeof status === 'number' && (status < 400 || expectedStatus[host]?.includes(status))) return;
	if (blocksBots.includes(host)) { notes.push(`${url}: couldn't check (${status}); this site blocks automated checks`); return; }
	problems.push(`Link ${url} answered ${status}`);
}));

const certificate = host => new Promise(resolve => {
	const socket = tls.connect({ host, port: 443, servername: host, timeout: 15000 }, () => {
		const cert = socket.getPeerCertificate();
		socket.end();
		resolve({ days: Math.floor((new Date(cert.valid_to) - Date.now()) / 864e5) });
	});
	socket.on('error', e => resolve({ error: e.code || e.message }));
	socket.on('timeout', () => { socket.destroy(); resolve({ error: 'timed out' }); });
});

const explain = {
	ERR_TLS_CERT_ALTNAME_INVALID: 'the certificate is not issued for this name (browsers show a security warning)',
	UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'incomplete certificate chain (the intermediate certificate is missing)',
	CERT_HAS_EXPIRED: 'the certificate has expired',
};
for (const host of domains) {
	const result = await certificate(host);
	if (result.error) problems.push(`Certificate for ${host}: ${explain[result.error] || result.error} (${result.error})`);
	else if (result.days < WARN_DAYS) problems.push(`Certificate for ${host} expires in ${result.days} days and hasn't renewed`);
}

const date = new Date().toISOString().slice(0, 10);
const report = [
	`Checked ${links.size} links and ${domains.length} certificates on ${date}.`,
	'',
	problems.length ? `**${problems.length} problem(s):**\n\n${problems.map(p => `- ${p}`).join('\n')}` : 'Everything passed.',
	notes.length ? `\nNot checkable automatically:\n\n${notes.map(n => `- ${n}`).join('\n')}` : '',
	'',
	'This issue closes itself when a weekly check passes. Run it now from Actions → Site health → Run workflow.',
].join('\n');
writeFileSync('health-report.md', report);
console.log(report);
process.exit(problems.length ? 1 : 0);
