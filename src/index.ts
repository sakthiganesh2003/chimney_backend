import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import webhookRoutes from './routes/webhooks';
import adminRoutes from './routes/admin';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

import { supabase } from './utils/supabase';

app.use(cors());
app.use(express.json());

// Basic welcome route for root
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Welcome to ChimneyCare API. Use /api/health for health check.' });
});

// Basic health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'ChimneyCare API is running' });
});

// Register webhook routes
app.use('/api/webhooks', webhookRoutes);

// Register admin routes
app.use('/api/admin', adminRoutes);

// Example route to fetch services from Supabase
app.get('/api/services', async (req, res) => {
  try {
    const { data, error } = await supabase.from('services').select('*');
    if (error) throw error;
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Only start the server when run directly (not in Vercel serverless context)
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

export default app;

