import { pool } from './connection';

/**
 * Initialize the database schema
 * Run this script to create the necessary tables
 */
async function initDatabase(): Promise<void> {
  console.log('[Database] Initializing database schema...');

  const createTableQuery = `
    -- Create recordings table
    CREATE TABLE IF NOT EXISTS recordings (
      id VARCHAR(50) PRIMARY KEY,
      file_path TEXT NOT NULL,
      thumbnail_path TEXT,
      timestamp BIGINT NOT NULL,
      duration INTEGER NOT NULL DEFAULT 0,
      placement INTEGER,
      game_mode VARCHAR(50),
      is_favorite BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Create index for faster queries
    CREATE INDEX IF NOT EXISTS idx_recordings_timestamp ON recordings(timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_recordings_favorite ON recordings(is_favorite);

    -- Create function to update updated_at timestamp
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = CURRENT_TIMESTAMP;
      RETURN NEW;
    END;
    $$ language 'plpgsql';

    -- Create trigger for updated_at
    DROP TRIGGER IF EXISTS update_recordings_updated_at ON recordings;
    CREATE TRIGGER update_recordings_updated_at
      BEFORE UPDATE ON recordings
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();

    -- Create settings table for app configuration
    CREATE TABLE IF NOT EXISTS settings (
      key VARCHAR(100) PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Insert default settings if not exists
    INSERT INTO settings (key, value)
    VALUES
      ('recording', '{"resolution": 1080, "fps": 30, "bitrate": 8000, "storageQuotaGb": 50}')
    ON CONFLICT (key) DO NOTHING;
  `;

  try {
    await pool.query(createTableQuery);
    console.log('[Database] Schema initialized successfully');
  } catch (error) {
    console.error('[Database] Failed to initialize schema:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run if called directly
initDatabase()
  .then(() => {
    console.log('[Database] Initialization complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('[Database] Initialization failed:', error);
    process.exit(1);
  });
