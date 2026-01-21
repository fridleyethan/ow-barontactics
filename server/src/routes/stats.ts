import { Router, Request, Response } from 'express';
import { pool } from '../db/connection';

const router = Router();

// GET /api/stats/storage - Get storage statistics
router.get('/storage', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) as count,
        COALESCE(SUM(duration), 0) as total_duration
      FROM recordings
    `);

    const { count, total_duration } = result.rows[0];

    res.json({
      count: parseInt(count, 10),
      totalDuration: parseInt(total_duration, 10),
      // Note: Actual file size calculation would need to be done on the client
      // since files are stored locally on the user's machine
      totalSize: 0
    });
  } catch (error) {
    console.error('[API] Error fetching storage stats:', error);
    res.status(500).json({ error: 'Failed to fetch storage stats' });
  }
});

// GET /api/stats/placements - Get placement statistics
router.get('/placements', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT
        placement,
        COUNT(*) as count
      FROM recordings
      WHERE placement IS NOT NULL
      GROUP BY placement
      ORDER BY placement
    `);

    const placements: Record<number, number> = {};
    result.rows.forEach((row) => {
      placements[row.placement] = parseInt(row.count, 10);
    });

    res.json(placements);
  } catch (error) {
    console.error('[API] Error fetching placement stats:', error);
    res.status(500).json({ error: 'Failed to fetch placement stats' });
  }
});

export default router;
