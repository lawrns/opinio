import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import pg from 'pg';
import { spawnSync } from 'node:child_process';

const ROOT = process.env.OPINIO_REVIEW_ROOT || '/opt/opinio-review-publisher';
const RESERVOIR = `${ROOT}/ops/review-reservoir.json`;
const STATE = `${ROOT}/ops/.reservoir-state.json`;
const MAX_QUEUED = 12;

const log = (msg) => process.stdout.write(`${new Date().toISOString()} ${msg}\n`);

function loadJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return fallback;
  }
}

function normalize(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'user-agent': 'OpinioReviewEvidence/1.0 (+https://opinio.mx)' },
    });
    if (!res.ok) return null;
    const html = await res.text();
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function excerptAround(text, claim) {
  const target = normalize(claim);
  const flat = text.replace(/\s+/g, ' ');
  const normalized = normalize(flat);
  const at = normalized.indexOf(target);
  if (at < 0) return null;
  const start = Math.max(0, at - 180);
  const end = Math.min(flat.length, at + target.length + 180);
  return flat.slice(start, end).trim().slice(0, 1900);
}

const reservoir = loadJson(RESERVOIR, {});
const state = loadJson(STATE, { used: {}, lastBrand: null });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });

try {
  const queued = await pool.query(
    "SELECT count(*)::int AS n FROM review_publication_queue WHERE status IN ('queued','claimed')",
  );
  const queuedCount = queued.rows[0]?.n ?? 0;
  if (queuedCount >= MAX_QUEUED) {
    log(`skip: queue_has_${queuedCount}_pending`);
    process.exit(0);
  }

  const brands = Object.keys(reservoir);
  const rotated = state.lastBrand
    ? [...brands.slice(brands.indexOf(state.lastBrand) + 1), ...brands.slice(0, brands.indexOf(state.lastBrand) + 1)]
    : brands;

  for (const slug of rotated) {
    const brand = reservoir[slug];
    if (!brand) continue;
    const used = state.used[slug] ?? [];
    const candidates = brand.reviews
      .map((review, index) => ({ review, index }))
      .filter(({ review, index }) => !used.includes(index) && typeof review.author_name === 'string' && review.author_name.trim() !== '');
    if (candidates.length === 0) continue;

    const page = await fetchText(brand.origin);
    if (!page) {
      log(`skip: ${slug}_unreachable`);
      continue;
    }

    for (const { review, index } of candidates) {
      let fact = null;
      for (const claim of review.claims) {
        const excerpt = excerptAround(page, claim);
        if (excerpt) {
          fact = { url: brand.origin, claim, source_excerpt: excerpt, checked_at: new Date().toISOString() };
          break;
        }
      }
      if (!fact) continue;

      const payload = {
        business_slug: slug,
        verification_level: 'unverified_experience',
        content_origin: 'automated',
        humanized_at: new Date().toISOString(),
        rating: review.rating,
        title: review.title,
        body: review.body,
        product_name: review.product_name ?? null,
        author_name: review.author_name,
        author_masked_contact: review.author_masked_contact ?? null,
        facts: [fact],
        generation_run_id: `reservoir-${new Date().toISOString().slice(0, 10)}-${slug}-${index}`,
      };

      const run = spawnSync('/usr/local/bin/bun', ['run', 'scripts/enqueue-generated-review.ts'], {
        cwd: ROOT,
        input: JSON.stringify(payload),
        encoding: 'utf8',
        timeout: 60000,
      });

      if (run.status === 0) {
        state.used[slug] = [...used, index];
        state.lastBrand = slug;
        writeFileSync(STATE, JSON.stringify(state, null, 2));
        log(`enqueued ${slug}: ${run.stdout.trim()}`);
        process.exit(0);
      }

      log(`rejected ${slug}/${index}: ${(run.stderr || run.stdout || '').trim().slice(0, 120)}`);
      state.used[slug] = [...used, index];
      writeFileSync(STATE, JSON.stringify(state, null, 2));
      process.exit(0);
    }

    log(`skip: ${slug}_no_verified_claim`);
  }

  log('skip: reservoir_exhausted');
} catch (error) {
  log(`error: ${error instanceof Error ? error.message : 'unknown'}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
