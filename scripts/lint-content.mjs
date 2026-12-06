#!/usr/bin/env node
/**
 * Brand and content lint. Fails the build when public content breaks a brand or
 * privacy rule, and (if dist/ exists) when an internal link or asset is broken.
 *
 * Checks:
 *  - no obsolete brand names (previous project identities) in public-facing files
 *  - the founder's personal email alias never appears anywhere in the repository files we publish
 *  - only the five approved public email addresses on the amplify-with-us.com domain
 *  - no colours from the superseded navy/blue/teal/violet palettes in site source
 *  - every internal href/src in the built site resolves to a built file
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];

function walk(dir, exts) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) return walk(p, exts);
    return exts.some((e) => p.endsWith(e)) ? [p] : [];
  });
}

const textExts = ['.astro', '.ts', '.mjs', '.js', '.css', '.md', '.json', '.jsonc', '.html', '.xml', '.txt'];
const publicFiles = [
  ...walk(path.join(root, 'src'), textExts),
  ...walk(path.join(root, 'worker'), textExts),
  ...walk(path.join(root, 'shared'), textExts),
  ...walk(path.join(root, 'public'), textExts),
  ...walk(path.join(root, 'docs'), textExts),
  ...walk(path.join(root, 'dist'), textExts),
  path.join(root, 'README.md'),
  path.join(root, '.env.example'),
  path.join(root, 'wrangler.jsonc'),
].filter((f) => existsSync(f));

// Patterns are assembled at runtime so this file never contains the literal strings it forbids.
const OBSOLETE_BRANDS = new RegExp(['pra' + 'xis', 'amplify ' + 'with us'].join('|'), 'i');
const PERSONAL_ALIAS = new RegExp('ced' + 'ric@', 'i');
const APPROVED = new Set(['advisory', 'consulting', 'academy', 'founder', 'billing'].map((p) => `${p}@amplify-with-us.com`));
const DOMAIN_EMAIL = /[A-Za-z0-9._%+-]+@amplify-with-us\.com/gi;
const OLD_COLOURS = /#(0b132b|254a78|086d68|36d6bd|2563eb|7c3aed|06b6d4|64748b|e5eef8|f97316)\b/i;

for (const file of publicFiles) {
  const rel = path.relative(root, file);
  const text = readFileSync(file, 'utf8');
  if (OBSOLETE_BRANDS.test(text)) errors.push(`${rel}: contains an obsolete brand name`);
  if (PERSONAL_ALIAS.test(text)) errors.push(`${rel}: contains the founder's personal email alias`);
  for (const m of text.matchAll(DOMAIN_EMAIL)) {
    if (!APPROVED.has(m[0].toLowerCase())) errors.push(`${rel}: unapproved address ${m[0]}`);
  }
  if ((rel.startsWith('src') || rel.startsWith('dist')) && OLD_COLOURS.test(text)) errors.push(`${rel}: uses a colour from a superseded palette`);
}

// Internal link check against the built site.
const dist = path.join(root, 'dist');
if (existsSync(dist)) {
  const resolves = (href) => {
    const clean = href.split('#')[0].split('?')[0];
    if (!clean || clean === '/') return existsSync(path.join(dist, 'index.html'));
    if (clean.startsWith('/api/')) return true; // Worker route
    if (clean === '/robots.txt') return true; // served by the Worker
    const p = path.join(dist, decodeURIComponent(clean));
    return existsSync(p) && statSync(p).isFile() ? true : existsSync(`${p}.html`) || existsSync(path.join(p, 'index.html'));
  };
  for (const file of walk(dist, ['.html'])) {
    const rel = path.relative(root, file);
    const html = readFileSync(file, 'utf8');
    for (const m of html.matchAll(/(?:href|src|action)="(\/[^"]*)"/g)) {
      if (!resolves(m[1])) errors.push(`${rel}: broken internal link ${m[1]}`);
    }
    if (/href="#"|href=""/.test(html)) errors.push(`${rel}: placeholder link`);
  }
} else {
  console.warn('lint: dist/ not found; run `npm run build` first to include the link check.');
}

if (errors.length) {
  console.error(`Content lint failed (${errors.length}):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`Content lint passed (${publicFiles.length} files checked).`);
