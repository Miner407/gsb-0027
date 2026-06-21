import { Router, type Request, type Response } from 'express';
import { queryAll } from '../db.js';

const router = Router();

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { areaId, date, timeSlotId } = req.query;

    if (!areaId || !date || !timeSlotId) {
      res.status(400).json({ success: false, error: '缺少必要参数 areaId, date, timeSlotId' });
      return;
    }

    const seats = queryAll(
      `SELECT s.id, s.area_id, s.row_num, s.col_num, s.label,
              CASE WHEN r.id IS NOT NULL THEN r.status ELSE 'available' END AS status
       FROM seats s
       LEFT JOIN reservations r ON r.seat_id = s.id
         AND r.date = ?
         AND r.time_slot_id = ?
         AND r.status IN ('pending', 'active')
       WHERE s.area_id = ?
       ORDER BY s.row_num, s.col_num`,
      [date as string, Number(timeSlotId), Number(areaId)]
    );

    res.json({ success: true, data: seats });
  } catch {
    res.status(500).json({ success: false, error: '获取座位信息失败' });
  }
});

export default router;
