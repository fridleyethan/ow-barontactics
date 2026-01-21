import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './db/connection';
import recordingsRouter from './routes/recordings';
import statsRouter from './routes/stats';

// Load environment variables from parent directory
dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.SERVER_PORT || 3000;

// Middleware
app.use(cors({
  origin: '*', // Allow all origins for Overwolf app
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));
app.use(express.json());

// Request logging in development
if (process.env.APP_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/recordings', recordingsRouter);
app.use('/api/stats', statsRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Server] Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
async function start() {
  console.log('[Server] Starting BaronTactics API server...');

  // Test database connection
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.error('[Server] Failed to connect to database. Please check your configuration.');
    console.error('[Server] Make sure PostgreSQL is running and the database exists.');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`[Server] API server running on http://localhost:${PORT}`);
    console.log(`[Server] Health check: http://localhost:${PORT}/api/health`);
  });
}

start();
