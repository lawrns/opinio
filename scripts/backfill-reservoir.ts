/**
 * One-off catch-up for the generated-review lane.
 *
 * Takes unused reservoir candidates and publishes them at explicit past slots
 * through the normal enqueue + publish path, so spacing, dedup, evidence and
 * queue audit rules all hold. `--dry-run` computes the same slots and prints
 * which candidate would land where without writing anything.
 *
 * Usage (on machine 82, from /opt/opinio-review-publisher):
 *   bun run scripts/backfill-reservoir.ts --dry-run \
 *     --slots=barri:2026-12-22T19:40:00Z,gogym:2026-12-24T15:25:00Z
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { getReviewBrand } from '../src/lib/review-brands';
import { enqueueGeneratedReview } from '../src/lib/review-enqueue';
import { validateGenerationInput } from '../src/lib/review-generation';
import { publishDueReviews } from '../src/lib/review-publisher';

interface ReservoirReview {
  rating: number;
  title: string;
  body: string;
  product_name?: string | null;
  author_name?: string;
  author_masked_contact?: string | null;
  claims: string[];
}

interface ReservoirBrand {
  origin: string;
  reviews: ReservoirReview[];
}

interface ReservoirState {
  used: Record<string, number[]>;
  lastBrand: string | null;
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

async function fetchText(url: string): Promise<string | null> {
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

function excerptAround(text: string, claim: string): string | null {
  const target = normalize(claim);
  const flat = text.replace(/\s+/g, ' ');
  const normalized = normalize(flat);
  const at = normalized.indexOf(target);
  if (at < 0) return null;
  const start = Math.max(0, at - 180);
  const end = Math.min(flat.length, at + target.length + 180);
  return flat.slice(start, end).trim().slice(0, 1900);
}

function parseSlots(argv: string[]): Array<{ slug: string; at: Date }> {
  const raw = argv.find((arg) => arg.startsWith('--slots='))?.slice('--slots='.length);
  if (!raw) throw new Error('missing --slots=slug:ISO[,slug:ISO]');
  return raw.split(',').map((part) => {
    const trimmed = part.trim();
    const separator = trimmed.indexOf(':');
    const slug = trimmed.slice(0, separator);
    const at = new Date(trimmed.slice(separator + 1));
    if (!slug || Number.isNaN(at.getTime())) throw new Error(`bad slot: ${part}`);
    return { slug, at };
  });
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('database_unavailable');
  const dryRun = process.argv.includes('--dry-run');
  const slots = parseSlots(process.argv.slice(2));
  const root = process.env.OPINIO_REVIEW_ROOT || process.cwd();
  const reservoir = JSON.parse(readFileSync(path.join(root, 'ops/review-reservoir.json'), 'utf8')) as Record<string, ReservoirBrand>;
  const statePath = path.join(root, 'ops/.reservoir-state.json');
  const state = JSON.parse(readFileSync(statePath, 'utf8')) as ReservoirState;
  state.used ??= {};

  const pool = new pg.Pool({ connectionString: databaseUrl, max: 2 });
  try {
    for (const { slug, at } of slots) {
      const brand = reservoir[slug];
      const config = getReviewBrand(slug);
      if (!brand) throw new Error(`unknown reservoir slug ${slug}`);
      const used = state.used[slug] ?? [];
      const candidates = brand.reviews
        .map((review, index) => ({ review, index }))
        .filter(({ review, index }) => !used.includes(index) && typeof review.author_name === 'string' && review.author_name.trim() !== '');
      if (candidates.length === 0) throw new Error(`no candidates left for ${slug}`);

      const page = await fetchText(brand.origin);
      if (!page) throw new Error(`unreachable origin for ${slug}`);

      let landed = false;
      for (const { review, index } of candidates) {
        let fact: { url: string; claim: string; source_excerpt: string; checked_at: string } | null = null;
        for (const claim of review.claims) {
          const excerpt = excerptAround(page, claim);
          if (excerpt) {
            fact = { url: brand.origin, claim, source_excerpt: excerpt, checked_at: at.toISOString() };
            break;
          }
        }
        if (!fact) continue;

        const generationRunId = `backfill-${at.toISOString().slice(0, 10)}-${slug}-${index}`;
        const payload = {
          verification_level: 'unverified_experience',
          content_origin: 'automated',
          humanized_at: at.toISOString(),
          rating: review.rating,
          title: review.title,
          body: review.body,
          product_name: review.product_name ?? null,
          author_name: review.author_name,
          author_masked_contact: review.author_masked_contact ?? null,
          facts: [fact],
        };
        const accepted = validateGenerationInput(payload, config);

        if (dryRun) {
          process.stdout.write(`${JSON.stringify({
            dry_run: true,
            slug,
            index,
            at: at.toISOString(),
            rating: accepted.rating,
            title: accepted.title,
            author_name: accepted.author_name,
          })}\n`);
          landed = true;
          break;
        }

        const found = await pool.query('SELECT id FROM businesses WHERE slug = $1 LIMIT 1', [slug]);
        const business = found.rows[0];
        if (!business) throw new Error(`business ${slug} not found`);
        const businessId = Number(business.id);

        const client = await pool.connect();
        let queueId: number;
        try {
          const queued = await enqueueGeneratedReview({
            client,
            now: at,
            publishAfter: at,
            input: {
              business_id: businessId,
              business_slug: slug,
              brand: config,
              rating: accepted.rating,
              title: accepted.title,
              body: accepted.body,
              product_name: accepted.product_name,
              author_name: accepted.author_name,
              author_masked_contact: accepted.author_masked_contact,
              verification_level: accepted.verification_level,
              content_origin: accepted.content_origin,
              source_facts: accepted.facts,
              generation_run_id: generationRunId,
              humanized_at: accepted.humanized_at,
            },
          });
          queueId = queued.id;
        } finally {
          client.release();
        }

        const placed = await publishDueReviews({ pool, now: at, batchLimit: 1 });
        const published = placed.published.find((item) => item.queueId === queueId);
        if (!published) {
          throw new Error(`queue row ${queueId} did not publish: ${JSON.stringify(placed)}`);
        }
        state.used[slug] = [...used, index];
        state.lastBrand = slug;
        writeFileSync(statePath, JSON.stringify(state, null, 2));
        process.stdout.write(`${JSON.stringify({
          slug,
          index,
          at: at.toISOString(),
          queue_id: queueId,
          review_id: published.reviewId,
        })}\n`);
        landed = true;
        break;
      }
      if (!landed) throw new Error(`no verified claim for ${slug}`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'backfill_failed'}\n`);
  process.exit(1);
});
