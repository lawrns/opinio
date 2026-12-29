import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const stamp = new Date().toISOString();

try {
  const queue = await pool.query(
    `SELECT count(*) FILTER (WHERE status = 'queued')::int AS queued,
            count(*) FILTER (WHERE status = 'claimed')::int AS claimed,
            count(*) FILTER (WHERE status = 'failed')::int AS failed,
            min(publish_after) FILTER (WHERE status = 'queued') AS next_due,
            max(published_at) AS last_published
       FROM review_publication_queue`,
  );
  const reviews = await pool.query(
    `SELECT count(*)::int AS automated,
            max(created_at) AS last_automated
       FROM reviews WHERE content_origin = 'automated'`,
  );
  const row = queue.rows[0] ?? {};
  const lastPublished = row.last_published ? new Date(row.last_published) : null;
  const lastAutomated = reviews.rows[0]?.last_automated ? new Date(reviews.rows[0].last_automated) : null;
  const nextDue = row.next_due ? new Date(row.next_due) : null;
  const daysSincePublished = lastPublished ? (Date.now() - lastPublished.getTime()) / 86_400_000 : null;
  const daysSinceAutomated = lastAutomated ? (Date.now() - lastAutomated.getTime()) / 86_400_000 : null;

  const warnings = [];
  if ((row.queued ?? 0) === 0) warnings.push('queue_empty');
  if (nextDue != null && nextDue.getTime() < Date.now() - 60 * 60 * 1000) warnings.push('queued_row_overdue');
  if ((row.claimed ?? 0) > 0) warnings.push(`claimed_rows_${row.claimed}`);
  if (daysSincePublished != null && daysSincePublished > 21) warnings.push(`no_publication_${daysSincePublished.toFixed(1)}d`);
  if (daysSinceAutomated != null && daysSinceAutomated > 21) warnings.push(`no_automated_review_${daysSinceAutomated.toFixed(1)}d`);
  if ((row.failed ?? 0) > 0) warnings.push(`failed_rows_${row.failed}`);

  process.stdout.write(`${stamp} ${JSON.stringify({
    queued: row.queued ?? 0,
    claimed: row.claimed ?? 0,
    failed: row.failed ?? 0,
    nextDue: nextDue?.toISOString() ?? null,
    automatedReviews: reviews.rows[0]?.automated ?? 0,
    lastPublished: lastPublished?.toISOString() ?? null,
    daysSincePublished: daysSincePublished == null ? null : Number(daysSincePublished.toFixed(2)),
    status: warnings.length === 0 ? 'healthy' : 'attention',
    warnings,
  })}\n`);
} catch (error) {
  process.stdout.write(`${stamp} ${JSON.stringify({ status: 'error', error: error instanceof Error ? error.message : 'unknown' })}\n`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
