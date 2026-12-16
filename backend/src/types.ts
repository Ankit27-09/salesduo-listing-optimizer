/** The parts of a listing a shopper reads. */
export interface ListingCopy {
  title: string;
  bullets: string[];
  description: string;
}

export interface OptimizedCopy extends ListingCopy {
  keywords: string[];
}

/** Everything the prompt and the policy checks may treat as fact. */
export interface SourceListing extends ListingCopy {
  brand: string | null;
  category: string | null;
  attributes: Record<string, string>;
}

/** What one product page contains. Amazon does not always state which ASIN it served. */
export interface ProductPage extends SourceListing {
  servedAsin: string | null;
  imageUrl: string | null;
}

/** A product page together with the request that produced it. */
export interface FetchedListing extends ProductPage {
  asin: string;
  servedAsin: string;
  marketplace: string;
}

/** One stored optimization. */
export interface OptimizationRun {
  id: number;
  asin: string;
  servedAsin: string;
  marketplace: string;
  brand: string | null;
  category: string | null;
  imageUrl: string | null;
  attributes: Record<string, string>;
  model: string;
  createdAt: Date;
  original: ListingCopy;
  optimized: OptimizedCopy;
}

/** A policy or grounding problem found in one field of a listing. */
export interface Issue {
  field: keyof OptimizedCopy;
  message: string;
}
