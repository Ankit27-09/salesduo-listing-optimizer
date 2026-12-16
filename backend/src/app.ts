import cors from 'cors';
import express from 'express';
import { env } from './config/env.ts';
import { errorHandler, notFound } from './middleware/errorHandler.ts';
import { listingRoutes } from './routes/listing.routes.ts';

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1); // the host's load balancer, so rate limiting sees real client IPs

app.use(cors({ origin: env.FRONTEND_ORIGIN }));
app.use(express.json({ limit: '10kb' }));

app.use('/api', listingRoutes);

app.use(notFound);
app.use(errorHandler);
