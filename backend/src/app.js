import { requireAuth } from './middleware/auth.js';
import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import ordersRoutes from './routes/orders.routes.js';
import ridersRoutes from './routes/riders.routes.js';
import storesRoutes from './routes/stores.routes.js';

const app = express();

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json());

// Basic health check endpoint
app.get('/api/health', requireAuth, (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/riders', ridersRoutes);
app.use('/api/stores', storesRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
