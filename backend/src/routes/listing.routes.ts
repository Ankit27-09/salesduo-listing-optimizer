import { Router } from 'express';
import { createOptimization, getHealth, getHistory } from '../controllers/listing.controller.ts';
import { optimizeLimiter } from '../middleware/rateLimiter.ts';

export const listingRoutes = Router();

listingRoutes.post('/optimize', optimizeLimiter, createOptimization);
listingRoutes.get('/history/:asin', getHistory);
listingRoutes.get('/health', getHealth);
