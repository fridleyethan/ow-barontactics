import { Router, Request, Response } from 'express';
import { pool } from '../db/connection';

const router = Router();

interface Recording {
  id: string;
  filePath: string;
  thumbnailPath?: string;
  timestamp: number;
  duration: number;
  placement?: number;
  gameMode?: string;
  isFavorite: boolean;
}

// Transform database row to API response format
function toRecording(row: any): Recording {
  return {
    id: row.id,
    filePath: row.file_path,
    thumbnailPath: row.thumbnail_path,
    timestamp: parseInt(row.timestamp, 10),
    duration: row.duration,
    placement: row.placement,
    gameMode: row.game_mode,
    isFavorite: row.is_favorite
  };
}

// GET /api/recordings - Get all recordings
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM recordings ORDER BY timestamp DESC'
    );
    const recordings = result.rows.map(toRecording);
    res.json(recordings);
  } catch (error) {
    console.error('[API] Error fetching recordings:', error);
    res.status(500).json({ error: 'Failed to fetch recordings' });
  }
});

// GET /api/recordings/:id - Get a single recording
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM recordings WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Recording not found' });
    }

    res.json(toRecording(result.rows[0]));
  } catch (error) {
    console.error('[API] Error fetching recording:', error);
    res.status(500).json({ error: 'Failed to fetch recording' });
  }
});

// POST /api/recordings - Create a new recording
router.post('/', async (req: Request, res: Response) => {
  try {
    const { id, filePath, thumbnailPath, timestamp, duration, placement, gameMode, isFavorite } = req.body;

    const result = await pool.query(
      `INSERT INTO recordings (id, file_path, thumbnail_path, timestamp, duration, placement, game_mode, is_favorite)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [id, filePath, thumbnailPath, timestamp, duration, placement, gameMode, isFavorite || false]
    );

    res.status(201).json(toRecording(result.rows[0]));
  } catch (error) {
    console.error('[API] Error creating recording:', error);
    res.status(500).json({ error: 'Failed to create recording' });
  }
});

// PATCH /api/recordings/:id - Update a recording
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Build dynamic update query
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.filePath !== undefined) {
      fields.push(`file_path = $${paramIndex++}`);
      values.push(updates.filePath);
    }
    if (updates.thumbnailPath !== undefined) {
      fields.push(`thumbnail_path = $${paramIndex++}`);
      values.push(updates.thumbnailPath);
    }
    if (updates.duration !== undefined) {
      fields.push(`duration = $${paramIndex++}`);
      values.push(updates.duration);
    }
    if (updates.placement !== undefined) {
      fields.push(`placement = $${paramIndex++}`);
      values.push(updates.placement);
    }
    if (updates.gameMode !== undefined) {
      fields.push(`game_mode = $${paramIndex++}`);
      values.push(updates.gameMode);
    }
    if (updates.isFavorite !== undefined) {
      fields.push(`is_favorite = $${paramIndex++}`);
      values.push(updates.isFavorite);
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    values.push(id);
    const query = `UPDATE recordings SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Recording not found' });
    }

    res.json(toRecording(result.rows[0]));
  } catch (error) {
    console.error('[API] Error updating recording:', error);
    res.status(500).json({ error: 'Failed to update recording' });
  }
});

// DELETE /api/recordings/:id - Delete a recording
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM recordings WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Recording not found' });
    }

    res.json({ message: 'Recording deleted', recording: toRecording(result.rows[0]) });
  } catch (error) {
    console.error('[API] Error deleting recording:', error);
    res.status(500).json({ error: 'Failed to delete recording' });
  }
});

// POST /api/recordings/:id/favorite - Toggle favorite status
router.post('/:id/favorite', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'UPDATE recordings SET is_favorite = NOT is_favorite WHERE id = $1 RETURNING is_favorite',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Recording not found' });
    }

    res.json({ isFavorite: result.rows[0].is_favorite });
  } catch (error) {
    console.error('[API] Error toggling favorite:', error);
    res.status(500).json({ error: 'Failed to toggle favorite' });
  }
});

export default router;
