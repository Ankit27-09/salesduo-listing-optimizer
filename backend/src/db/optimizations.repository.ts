import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type { FetchedListing, OptimizationRun, OptimizedCopy } from '../types.ts';
import { query } from './pool.ts';

/** A row of `listing_optimizations`. The driver parses JSON and timestamp columns. */
interface RunRow extends RowDataPacket {
  id: number;
  asin: string;
  served_asin: string;
  marketplace: string;
  brand: string | null;
  category: string | null;
  image_url: string | null;
  product_attributes: Record<string, string>;
  original_title: string;
  original_bullets: string[];
  original_description: string;
  optimized_title: string;
  optimized_bullets: string[];
  optimized_description: string;
  suggested_keywords: string[];
  llm_model: string;
  created_at: Date;
}

interface NewRun {
  listing: FetchedListing;
  optimized: OptimizedCopy;
  model: string;
}

function toRun(row: RunRow): OptimizationRun {
  return {
    id: row.id,
    asin: row.asin,
    servedAsin: row.served_asin,
    marketplace: row.marketplace,
    brand: row.brand,
    category: row.category,
    imageUrl: row.image_url,
    attributes: row.product_attributes,
    model: row.llm_model,
    createdAt: row.created_at,
    original: {
      title: row.original_title,
      bullets: row.original_bullets,
      description: row.original_description,
    },
    optimized: {
      title: row.optimized_title,
      bullets: row.optimized_bullets,
      description: row.optimized_description,
      keywords: row.suggested_keywords,
    },
  };
}

export async function saveRun({ listing, optimized, model }: NewRun): Promise<OptimizationRun> {
  const { insertId } = await query<ResultSetHeader>(
    `INSERT INTO listing_optimizations (
      asin, served_asin, marketplace,
      brand, category, image_url, product_attributes,
      original_title, original_bullets, original_description,
      optimized_title, optimized_bullets, optimized_description, suggested_keywords,
      llm_model
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      listing.asin,
      listing.servedAsin,
      listing.marketplace,
      listing.brand,
      listing.category,
      listing.imageUrl,
      JSON.stringify(listing.attributes),
      listing.title,
      JSON.stringify(listing.bullets),
      listing.description,
      optimized.title,
      JSON.stringify(optimized.bullets),
      optimized.description,
      JSON.stringify(optimized.keywords),
      model,
    ],
  );

  const [row] = await query<RunRow[]>('SELECT * FROM listing_optimizations WHERE id = ?', [insertId]);
  if (!row) throw new Error(`Run ${insertId} was saved but could not be read back`);
  return toRun(row);
}

/** Every stored run for an ASIN, newest first. */
export async function findRunsByAsin(asin: string): Promise<OptimizationRun[]> {
  const rows = await query<RunRow[]>(
    'SELECT * FROM listing_optimizations WHERE asin = ? ORDER BY created_at DESC, id DESC',
    [asin],
  );
  return rows.map(toRun);
}

export async function pingDatabase(): Promise<void> {
  await query<RowDataPacket[]>('SELECT 1');
}
