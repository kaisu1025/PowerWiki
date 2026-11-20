import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

// Sources are evidence for editorial review, never automatically published.
// Keep candidates outside content/docs so search, MDX and LLM routes cannot load them.
const productRoot = resolve(process.argv[2] ?? '../PowerXI');
const reviewRoot = resolve('tmp/reference-review');
const { references } = JSON.parse(await readFile(new URL('../docs/content-sources.json', import.meta.url), 'utf8'));

// Read everything first: a missing source must not leave a partial review batch.
const candidates = await Promise.all(references.map(async ({ source: sourcePath, page: target }) => {
  const file = sourcePath.slice('docs/'.length);
  const source = await readFile(resolve(productRoot, 'docs', file), 'utf8');
  return { file, target, source, sha256: createHash('sha256').update(source).digest('hex') };
}));
let revision;
try { revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: productRoot, encoding: 'utf8' }).trim(); } catch { revision = null; }
await mkdir(reviewRoot, { recursive: true });
for (const { file, source } of candidates) await writeFile(resolve(reviewRoot, file), source);
await writeFile(resolve(reviewRoot, 'manifest.json'), JSON.stringify({
  product: 'PowerXI', revision,
  status: 'review-required',
  publicationPolicy: 'Review framework contracts and capabilities; exclude consumer repositories, UI flows, legacy routes and historical product acceptance reports. Do not copy entire source files into published content.',
  references: candidates.map(({ file, target, sha256 }) => ({ source: `docs/${file}`, target, sha256 })),
}, null, 2) + '\n');
console.log(`Prepared ${candidates.length} reference candidates in tmp/reference-review.`);
console.log('Published content and its provenance are unchanged. Review and adapt framework-relevant sections manually.');
