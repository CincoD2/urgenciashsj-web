import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

import type { ReviewStatus } from './types';

// Aggregate in PostgreSQL so the event history never has to be loaded into the browser.
export const incidents = Prisma.sql`
  WITH events AS (
    SELECT 'internal' AS kind, path AS target, COALESCE(referrer, '') AS source,
      '404' AS error, "createdAt" AS detected FROM "BrokenLinkHit"
    UNION ALL
    SELECT 'external', "targetUrl", COALESCE("sourcePath", ''),
      COALESCE("statusCode"::text, error, 'Error de conexión'), "createdAt"
    FROM "ExternalLinkCheck" WHERE "isError" = true
  ), grouped AS (
    SELECT md5(jsonb_build_array(kind, target, source)::text) AS key,
      kind, target, source, COUNT(*)::int AS hits, MAX(detected) AS latest,
      (array_agg(error ORDER BY detected DESC, error))[1] AS error
    FROM events GROUP BY kind, target, source
  ), reviewed AS (
    SELECT g.*, COALESCE(r.note, '') AS note,
      CASE WHEN r.status = 'resolved' AND g.latest > r."reviewedAt" THEN 'pending'
        ELSE COALESCE(r.status, 'pending') END AS status
    FROM grouped g LEFT JOIN "LinkReview" r ON r.key = g.key
  )`;

export type Incident = {
  key: string; kind: string; target: string; source: string; hits: number;
  latest: Date; error: string; note: string; status: ReviewStatus;
};

export async function getIncidents(kind: string, status: string, days: number, query: string, page: number) {
  const since = days ? new Date(Date.now() - days * 86400000) : new Date(0);
  const where = Prisma.sql`WHERE kind = ${kind} AND (${status} = 'all' OR status = ${status})
    AND latest >= ${since} AND (strpos(lower(target), lower(${query})) > 0 OR strpos(lower(source), lower(${query})) > 0)`;
  const [rows, count] = await Promise.all([
    prisma.$queryRaw<Incident[]>`${incidents} SELECT * FROM reviewed ${where}
      ORDER BY latest DESC, key LIMIT 25 OFFSET ${(page - 1) * 25}`,
    prisma.$queryRaw<{ total: number }[]>`${incidents} SELECT COUNT(*)::int AS total FROM reviewed ${where}`,
  ]);
  return { rows, total: count[0].total };
}
