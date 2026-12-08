import fs from 'node:fs';
import path from 'node:path';

/**
 * Google Search & SERP Indexability Auditor over dist/ for portfolio pages.
 * Exits with code 1 if crawlability artifacts or indexable page metadata fail.
 */
function walk(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  for (const file of fs.readdirSync(dir)) {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) results = results.concat(walk(full));
    else if (file.endsWith('.html')) results.push(full);
  }
  return results;
}

console.log('====================================================');
console.log('   GOOGLE SEARCH & SERP READINESS AUDIT             ');
console.log('====================================================\n');

const robotsPath = path.join('dist', 'robots.txt');
const sitemapPath = path.join('dist', 'sitemap.xml');
const sitemapIndexPath = path.join('dist', 'sitemap-index.xml');

let crawlScore = 0;
if (fs.existsSync(robotsPath)) {
  const robotsContent = fs.readFileSync(robotsPath, 'utf8');
  console.log('  [PASS] dist/robots.txt is present');
  if (/^Sitemap:\s*https?:\/\//im.test(robotsContent)) {
    console.log('  [PASS] robots.txt contains Sitemap directive');
    crawlScore += 50;
  } else {
    console.log('  [FAIL] robots.txt missing valid Sitemap directive');
  }
} else {
  console.log('  [FAIL] dist/robots.txt not found');
}

let totalIndexedUrls = 0;
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  totalIndexedUrls = (xml.match(/<loc>/g) || []).length;
} else if (fs.existsSync(sitemapIndexPath)) {
  const indexContent = fs.readFileSync(sitemapIndexPath, 'utf8');
  const childLocs = Array.from(indexContent.matchAll(/<loc>([^<]+)<\/loc>/gi)).map(m => m[1].trim());
  for (const loc of childLocs) {
    const filename = path.basename(loc.replace(/\/+$/, ''));
    const childPath = path.join('dist', filename);
    if (fs.existsSync(childPath)) {
      const childXml = fs.readFileSync(childPath, 'utf8');
      totalIndexedUrls += (childXml.match(/<loc>/g) || []).length;
    }
  }
}

if (totalIndexedUrls > 0) {
  console.log(`  [PASS] Sitemap resolved (${totalIndexedUrls} indexed URL(s))`);
  crawlScore += 50;
} else {
  console.log('  [FAIL] Sitemap missing or contains 0 URLs');
}

console.log(`  Crawlability Health: ${crawlScore}%\n`);

const htmlFiles = walk('dist');
const indexablePages = htmlFiles.filter(file => {
  const html = fs.readFileSync(file, 'utf8');
  if (/<meta\s+http-equiv=["']refresh["']/i.test(html)) return false;
  if (/<meta\s+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) return false;
  return true;
});

const fatalErrors = [];
const warnings = [];

for (const file of indexablePages) {
  const content = fs.readFileSync(file, 'utf8');
  const rel = path.relative('dist', file).replace(/\\/g, '/');

  const titleMatch = content.match(/<title>([^<]*)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';
  const titleLen = title.length;
  const titleOk = titleLen >= 20 && titleLen <= 75;

  const descMatch = content.match(/<meta\s+name=["']description["']\s+content=(?:"([^"]*)"|'([^']*)')/i);
  const desc = (descMatch?.[1] ?? descMatch?.[2] ?? '').trim();
  const descLen = desc.length;
  const descOk = descLen >= 60 && descLen <= 180;

  const canonMatch = content.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']*)["']/i);
  const canonical = canonMatch ? canonMatch[1].trim() : '';

  if (!title) fatalErrors.push(`/${rel}: missing <title>`);
  if (!desc) fatalErrors.push(`/${rel}: missing <meta name="description">`);
  if (!/^https:\/\//i.test(canonical)) {
    fatalErrors.push(`/${rel}: missing HTTPS <link rel="canonical"> (found: ${canonical || 'None'})`);
  }
  if (title && !titleOk) {
    warnings.push(`/${rel}: title length ${titleLen} chars outside recommended 20-75 range`);
  }
  if (desc && !descOk) {
    warnings.push(`/${rel}: description length ${descLen} chars outside recommended 60-180 range`);
  }

  console.log(`Page: /${rel}`);
  console.log(`  Title (${titleLen} chars): "${title}"`);
  console.log(`  Description (${descLen} chars): "${desc.slice(0, 80)}${desc.length > 80 ? '...' : ''}"`);
  console.log(`  Canonical: ${canonical || 'None'}`);
}

console.log('\n====================================================');
console.log(`Crawlability:       ${crawlScore}% (${totalIndexedUrls} URL(s))`);
console.log(`Indexable Pages:    ${indexablePages.length}`);
console.log(`SERP Warnings:      ${warnings.length}`);
console.log(`Blocking Errors:    ${fatalErrors.length}`);
console.log('====================================================\n');

if (warnings.length > 0) {
  console.log('Editorial SERP Warnings (non-blocking):');
  warnings.forEach(w => console.log(`  [WARN] ${w}`));
  console.log('');
}

if (crawlScore < 100 || indexablePages.length === 0 || fatalErrors.length > 0) {
  console.log('SEO Blocking Errors:');
  fatalErrors.forEach(e => console.log(`  [FAIL] ${e}`));
  process.exitCode = 1;
}
