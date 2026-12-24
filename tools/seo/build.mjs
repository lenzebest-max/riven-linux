// Makes the RIVEN website ready for search engines: guides, sitemap, structured data and addresses.
// Runs in the Pages workflow and by hand: node tools/seo/build.mjs   To move to another domain, change tools/seo/site.json.
import { readFileSync as R, writeFileSync as W, mkdirSync, rmSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { guides } from './guides.mjs';
const root = new URL('../../', import.meta.url), at = p => new URL(p, root), read = p => R(at(p), 'utf8'), out = (p, s) => { mkdirSync(new URL('.', at('website/' + p)), { recursive: true }); W(at('website/' + p), s) };
const URL_ = (process.env.RIVEN_SITE_URL || JSON.parse(read('tools/seo/site.json')).url).replace(/\/$/, ''), rel = JSON.parse(read('website/release.json')), r = { ...rel, gb: (rel.iso.bytes / 1e9).toFixed(2) };
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), plain = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(), day = s => { const d = new Date(s + ' UTC'); if (isNaN(d)) throw new Error('Bad date ' + s); return d.toISOString().slice(0, 10) };
const ld = o => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`, org = { '@type': 'Organization', '@id': URL_ + '/#org', name: 'RIVEN Linux', url: URL_ + '/', logo: URL_ + '/riven-mark.svg' };
let home = read('website/index.html'); const old = /<link rel="canonical" href="([^"]+?)\/?">/.exec(home)[1]; home = home.replaceAll(`"${old}/`, `"${URL_}/`);
const faq = [...home.matchAll(/<details><summary>(.*?)<\/summary>(.*?)<\/details>/gs)].map(m => [plain(m[1]), plain(m[2])]);
const data = [ld({ '@graph': [org, { '@type': 'WebSite', name: 'RIVEN Linux', alternateName: 'RIVEN', url: URL_ + '/', publisher: { '@id': org['@id'] } }, { '@type': 'SoftwareApplication', name: 'RIVEN Linux', applicationCategory: 'OperatingSystem', operatingSystem: 'RIVEN Linux (Debian 13)', softwareVersion: rel.version, datePublished: day(rel.published), fileSize: r.gb + ' GB', downloadUrl: rel.iso.url, releaseNotes: rel.notesUrl, isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, screenshot: URL_ + '/img/desktop-moonwake.webp', publisher: { '@id': org['@id'] } }] }), ld({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })].join('\n');
const between = (s, name, body) => { const re = new RegExp(`<!-- seo:${name} -->[\\s\\S]*?<!-- /seo:${name} -->`); if (!re.test(s)) throw new Error('No place for ' + name); return s.replace(re, () => `<!-- seo:${name} -->\n${body}\n<!-- /seo:${name} -->`) };
home = between(home, 'data', data); home = between(home, 'guides', guides.map(g => `<li><a href="guides/${g.slug}/">${g.title}</a></li>`).join('\n')); W(at('website/index.html'), home);
const brand = /<svg viewBox="0 0 120 24"[\s\S]*?<\/svg>/.exec(home)[0], csp = "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'";
const page = (g, depth, body, head) => { const up = '../'.repeat(depth); return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${esc(g.title)} | RIVEN Linux</title>
<meta name="description" content="${esc(g.description)}">
<meta name="theme-color" content="#09090F">
${head}<link rel="icon" href="${up}riven-mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top solid">
  <a class="brand" href="${up}" aria-label="RIVEN Linux, home"><img src="${up}riven-mark.svg" width="34" height="34" alt="">${brand}</a>
  <nav aria-label="Main"><a href="${up}#windows">From Windows</a><a href="${up}#gaming">Gaming</a><a href="${up}#faq">Questions</a><a href="${up}guides/">Guides</a></nav>
  <a class="btn small" href="${up}#download">Download</a>
</header>
<main id="main" class="guide-page wrap">
${body}
</main>
<footer class="wrap"><p>RIVEN is an independent project based on Debian. It is not made or endorsed by Debian, Microsoft, Valve or NVIDIA, and their names belong to them. This site has no cookies and no trackers.</p></footer>
</body>
</html>
` };
const social = (g, path) => `<link rel="canonical" href="${URL_}/${path}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="RIVEN Linux">
<meta property="og:title" content="${esc(g.title)}">
<meta property="og:description" content="${esc(g.description)}">
<meta property="og:url" content="${URL_}/${path}">
<meta property="og:image" content="${URL_}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
`, crumbs = (...l) => ld({ '@type': 'BreadcrumbList', itemListElement: [['RIVEN Linux', ''], ...l].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${URL_}/${p}` })) });
rmSync(at('website/guides'), { recursive: true, force: true });
for (const g of guides) { const p = `guides/${g.slug}/`, others = guides.filter(x => x !== g);
  out(p + 'index.html', page(g, 2, `<article>\n<h1>${g.h1}</h1>\n<p class="fine">Updated <time datetime="${g.date}">${new Date(g.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time></p>\n${g.body(r)}\n</article>\n<aside><h2>More guides</h2><ul>${others.map(x => `<li><a href="../${x.slug}/">${x.title}</a></li>`).join('')}</ul><p class="actions"><a class="btn" href="../../#download">Download RIVEN</a></p></aside>`, social(g, p) + ld({ '@type': 'Article', headline: g.title, description: g.description, datePublished: g.date, dateModified: g.date, author: org, publisher: org, image: URL_ + '/og.jpg', mainEntityOfPage: `${URL_}/${p}` }) + '\n' + crumbs(['Guides', 'guides/'], [g.title, p]) + '\n')) }
const idx = { title: 'Linux guides for people coming from Windows', description: 'Plain guides to trying Linux from a USB stick, installing it next to Windows, running Windows apps and games, and what to do after Windows 10.' };
out('guides/index.html', page(idx, 1, `<h1>Linux guides for people coming from Windows</h1>\n<div class="guide-list">${guides.map(g => `<section><h2><a href="${g.slug}/">${g.title}</a></h2><p>${g.description}</p></section>`).join('\n')}</div>`, social(idx, 'guides/') + crumbs(['Guides', 'guides/']) + '\n'));
const nf = { title: 'Page not found', description: 'This page does not exist.' }; out('404.html', page(nf, 0, `<h1>This page does not exist</h1><p class="actions"><a class="btn" href="${new URL(URL_).pathname.replace(/\/$/, '')}/">Go to the start page</a></p>`, '<meta name="robots" content="noindex">\n').replaceAll('href="site.css"', `href="${URL_}/site.css"`).replace(/(href|src)="(riven-mark\.svg|#(?!main)[^"]*|guides\/|)"/g, `$1="${URL_}/$2"`).replaceAll("'self'", `'self' ${new URL(URL_).origin}`));
const newest = guides.map(g => g.date).sort().at(-1), homeDay = [day(rel.published), newest].sort().at(-1);
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[['', homeDay], ['guides/', newest], ...guides.map(g => [`guides/${g.slug}/`, g.date])].map(([p, d]) => `<url><loc>${URL_}/${p}</loc><lastmod>${d}</lastmod></url>`).join('\n')}\n</urlset>\n`);
out('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${URL_}/sitemap.xml\n`); const key = createHash('sha256').update('indexnow riven').digest('hex').slice(0, 32); out(key + '.txt', key);
console.log(`${guides.length} guides, ${faq.length} questions, ${URL_}`);
