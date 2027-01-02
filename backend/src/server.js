import './config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { clerkMiddleware } from '@clerk/express';
import { connectDatabase } from './config/db.js';
import { createRequestSupabase } from './config/supabase.js';
import { requireTrustedOrigin } from './middleware/csrf.js';
import { getPublicBusinessProfile } from './controllers/adminController.js';
import adminRoutes from './routes/adminRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();
if (!process.env.CLERK_SECRET_KEY || !process.env.CLERK_PUBLISHABLE_KEY) {
  throw new Error('CLERK_SECRET_KEY and CLERK_PUBLISHABLE_KEY must be configured in backend/.env.');
}
const configuredOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    ...configuredOrigins,
    'https://rds-computer.vercel.app',
    'http://localhost:5173',
  ])
);

const corsOptions = {
  origin(origin, callback) {
    const normalizedOrigin = typeof origin === 'string' ? origin.replace(/\/+$/, '') : origin;
    if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }
    callback(Object.assign(new Error('Origin is not allowed by CORS.'), { status: 403 }));
  },
  credentials: true,
};

app.disable('x-powered-by');
app.use(helmet());
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(clerkMiddleware({
  secretKey: process.env.CLERK_SECRET_KEY,
  publishableKey: process.env.CLERK_PUBLISHABLE_KEY
}));
app.use((req, res, next) => {
  const token = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '')?.[1];
  req.supabase = createRequestSupabase(token);
  next();
});
app.use('/api', requireTrustedOrigin(allowedOrigins));
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'RDS COMPUTER Backend is running' });
});
app.get('/api/business-profile', getPublicBusinessProfile);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/uploads', uploadRoutes);
app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT) || 5000;
connectDatabase().then(() => {
  app.listen(port, () => console.log(`RDS Computer API listening on port ${port}`));
}).catch((error) => {
  console.error('Unable to start API:', error.message);
  process.exit(1);
});
