/** Mirrors the JSON returned by the backend. */
export interface Issue {
  field: 'title' | 'bullets' | 'description' | 'keywords';
  message: string;
}

/** Listing text with the problems the backend found in it. Amazon never shows keywords publicly. */
export interface ReviewedCopy {
  title: string;
  bullets: string[];
  description: string;
  keywords?: string[];
  issues: Issue[];
}

export interface OptimizationRun {
  id: number;
  asin: string;
  servedAsin: string;
  marketplace: string;
  brand: string | null;
  category: string | null;
  imageUrl: string | null;
  model: string;
  createdAt: string;
  original: ReviewedCopy;
  optimized: ReviewedCopy;
}
