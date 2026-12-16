import type { Request, Response } from 'express';
import { findRunsByAsin, pingDatabase, saveRun } from '../db/optimizations.repository.ts';
import { fetchListing } from '../services/amazonFetcher.ts';
import { reviewCopy, reviewOptimizedCopy } from '../services/listingPolicy.ts';
import { optimizeListing } from '../services/llmOptimizer.ts';
import type { Issue, ListingCopy, OptimizationRun, OptimizedCopy, SourceListing } from '../types.ts';
import { parseAsin } from '../utils/asin.ts';

type Reviewed<Copy> = Copy & { issues: Issue[] };

interface ReviewedRun extends OptimizationRun {
  original: Reviewed<ListingCopy>;
  optimized: Reviewed<OptimizedCopy>;
}

/** Adds policy findings to a stored run. They are derived from the saved copy, never stored. */
function withReview(run: OptimizationRun): ReviewedRun {
  const { brand, category, attributes } = run;
  const listing: SourceListing = { ...run.original, brand, category, attributes };
  return {
    ...run,
    original: { ...run.original, issues: reviewCopy(run.original) },
    optimized: { ...run.optimized, issues: reviewOptimizedCopy(run.optimized, listing) },
  };
}

export async function createOptimization(req: Request, res: Response): Promise<void> {
  const asin = parseAsin(req.body?.asin);
  const listing = await fetchListing(asin);
  const { optimized, model } = await optimizeListing(listing);
  const run = await saveRun({ listing, optimized, model });

  res.status(201).json({ run: withReview(run) });
}

export async function getHistory(req: Request, res: Response): Promise<void> {
  const asin = parseAsin(req.params.asin);
  const runs = await findRunsByAsin(asin);

  res.json({ asin, runs: runs.map(withReview) });
}

export async function getHealth(_req: Request, res: Response): Promise<void> {
  await pingDatabase();
  res.json({ status: 'ok', database: 'connected' });
}
