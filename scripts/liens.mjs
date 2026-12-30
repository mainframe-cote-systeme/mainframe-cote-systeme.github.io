// Vérifie les liens du site compilé : `npm run build`, puis `npm run liens`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const site = 'https://mainframe-cote-systeme.github.io';
const pages = readdirSync('dist', { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
const internes = new Set();
const externes = new Set();
for (const page of pages) {
	for (const [, brut] of readFileSync(join('dist', page), 'utf8').matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
		const url = brut.replaceAll('&amp;', '&').replaceAll('&#38;', '&').split('#')[0];
		if (url.startsWith('/')) internes.add(url);
		else if (/^https?:/.test(url) && !url.startsWith(site)) externes.add(url);
	}
}

const erreurs = [...internes].filter((u) => !existsSync(join('dist', decodeURI(u)))).map((u) => `absent  ${u}`);

async function tester(url) {
	try {
		const r = await fetch(url, { headers: { range: 'bytes=0-1000' }, signal: AbortSignal.timeout(20000) });
		await r.body?.cancel();
		if (!r.ok) erreurs.push(`${r.status}  ${url}`);
	} catch (e) {
		erreurs.push(`${e.name}  ${url}`);
	}
}
const file = [...externes];
await Promise.all(Array.from({ length: 8 }, async () => { while (file.length) await tester(file.pop()); }));

console.log(`${internes.size} liens internes, ${externes.size} liens externes, ${erreurs.length} en erreur`);
erreurs.forEach((e) => console.log(e));
process.exitCode = erreurs.length ? 1 : 0;
