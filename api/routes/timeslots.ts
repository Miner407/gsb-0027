import { Router, type Request, type Response } from 'express';
import { queryAll } from '../db.js';

const router = Router();

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const slots = queryAll(
      'SELECT * FROM time_slots ORDER BY start_time'
    );
    res.json({ success: true, data: slots });
  } catch {
    res.status(500).json({ success: false, error: '获取时间段失败' });
  }
});

export default router;
