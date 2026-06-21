import { Router, type Request, type Response } from 'express';
import { queryAll, queryOne, run, getDB, saveDB } from '../db.js';

const router = Router();

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.query;
    if (!userId) {
      res.status(400).json({ success: false, error: '缺少 userId 参数' });
      return;
    }

    const reservations = queryAll(
      `SELECT r.id, r.user_id, r.seat_id, r.time_slot_id, r.date, r.status,
              r.created_at, r.checkin_at, r.checkout_at, r.cancelled_at, r.expire_reason,
              s.label AS seat_label, s.row_num, s.col_num,
              a.name AS area_name, a.id AS area_id,
              ts.start_time, ts.end_time, ts.label AS time_slot_label
       FROM reservations r
       JOIN seats s ON s.id = r.seat_id
       JOIN areas a ON a.id = s.area_id
       JOIN time_slots ts ON ts.id = r.time_slot_id
       WHERE r.user_id = ?
       ORDER BY r.date DESC, ts.start_time`,
      [Number(userId)]
    );

    res.json({ success: true, data: reservations });
  } catch {
    res.status(500).json({ success: false, error: '获取预约信息失败' });
  }
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, seatId, timeSlotId, date } = req.body;

    if (!userId || !seatId || !timeSlotId || !date) {
      res.status(400).json({ success: false, error: '缺少必要参数' });
      return;
    }

    const expiredCount = queryOne(
      `SELECT COUNT(*) as count FROM reservations
       WHERE user_id = ? AND date = ? AND status = 'expired'`,
      [userId, date]
    );
    if ((expiredCount?.count as number) >= 2) {
      res.status(403).json({
        success: false,
        error: '今日累计超时失效2次，已被限制预约，请明日再试',
        code: 'BLACKLISTED'
      });
      return;
    }

    const existingUser = queryOne(
      `SELECT id FROM reservations
       WHERE user_id = ? AND date = ? AND time_slot_id = ?
         AND status IN ('pending', 'active')`,
      [userId, date, timeSlotId]
    );
    if (existingUser) {
      res.status(409).json({ success: false, error: '您已在该时间段有预约' });
      return;
    }

    const existingSeat = queryOne(
      `SELECT id FROM reservations
       WHERE seat_id = ? AND date = ? AND time_slot_id = ?
         AND status IN ('pending', 'active')`,
      [seatId, date, timeSlotId]
    );
    if (existingSeat) {
      res.status(409).json({ success: false, error: '该座位已被预约' });
      return;
    }

    const db = getDB();
    db.run(
      `INSERT INTO reservations (user_id, seat_id, time_slot_id, date, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [userId, seatId, timeSlotId, date]
    );

    const lastIdResult = db.exec('SELECT last_insert_rowid() as id');
    const lastId = lastIdResult[0].values[0][0] as number;
    saveDB();

    const reservation = queryOne('SELECT * FROM reservations WHERE id = ?', [lastId]);

    res.json({ success: true, data: reservation });
  } catch {
    res.status(500).json({ success: false, error: '创建预约失败' });
  }
});

router.put('/:id/checkin', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const reservation = queryOne('SELECT * FROM reservations WHERE id = ?', [Number(id)]);

    if (!reservation) {
      res.status(404).json({ success: false, error: '预约不存在' });
      return;
    }

    if (reservation.status !== 'pending') {
      res.status(400).json({ success: false, error: '只能签到待处理的预约' });
      return;
    }

    interface TimeSlot {
      id: number;
      start_time: string;
      end_time: string;
      label: string;
    }
    const timeSlot = queryOne<TimeSlot>('SELECT * FROM time_slots WHERE id = ?', [reservation.time_slot_id as number]);
    const slotStart = new Date(`${reservation.date as string}T${timeSlot?.start_time as string}:00`);
    const now = new Date();
    const fifteenMin = 15 * 60 * 1000;

    if (now < new Date(slotStart.getTime() - fifteenMin) || now > new Date(slotStart.getTime() + fifteenMin)) {
      res.status(400).json({ success: false, error: '不在签到时间范围内（开课前15分钟至开课后15分钟）' });
      return;
    }

    run(
      `UPDATE reservations SET status = 'active', checkin_at = datetime('now') WHERE id = ?`,
      [Number(id)]
    );

    const updated = queryOne('SELECT * FROM reservations WHERE id = ?', [Number(id)]);
    res.json({ success: true, data: updated });
  } catch {
    res.status(500).json({ success: false, error: '签到失败' });
  }
});

router.put('/:id/checkout', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const reservation = queryOne('SELECT * FROM reservations WHERE id = ?', [Number(id)]);

    if (!reservation) {
      res.status(404).json({ success: false, error: '预约不存在' });
      return;
    }

    if (reservation.status !== 'active') {
      res.status(400).json({ success: false, error: '只能签退使用中的预约' });
      return;
    }

    run(
      `UPDATE reservations SET status = 'completed', checkout_at = datetime('now') WHERE id = ?`,
      [Number(id)]
    );

    const updated = queryOne('SELECT * FROM reservations WHERE id = ?', [Number(id)]);
    res.json({ success: true, data: updated });
  } catch {
    res.status(500).json({ success: false, error: '签退失败' });
  }
});

router.put('/:id/cancel', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const reservation = queryOne('SELECT * FROM reservations WHERE id = ?', [Number(id)]);

    if (!reservation) {
      res.status(404).json({ success: false, error: '预约不存在' });
      return;
    }

    if (reservation.status !== 'pending') {
      res.status(400).json({ success: false, error: '只能取消待处理的预约' });
      return;
    }

    run(
      `UPDATE reservations SET status = 'cancelled', cancelled_at = datetime('now') WHERE id = ?`,
      [Number(id)]
    );

    const updated = queryOne('SELECT * FROM reservations WHERE id = ?', [Number(id)]);
    res.json({ success: true, data: updated });
  } catch {
    res.status(500).json({ success: false, error: '取消预约失败' });
  }
});

router.post('/expire-expired', async (req: Request, res: Response): Promise<void> => {
  try {
    interface PendingReservation {
      id: number;
      date: string;
      start_time: string;
    }
    const pendingReservations = queryAll<PendingReservation>(
      `SELECT r.id, r.date, ts.start_time
       FROM reservations r
       JOIN time_slots ts ON ts.id = r.time_slot_id
       WHERE r.status = 'pending'`
    );

    const now = new Date();
    const fifteenMin = 15 * 60 * 1000;
    let expiredCount = 0;

    for (const r of pendingReservations) {
      const slotStart = new Date(`${r.date}T${r.start_time}:00`);
      if (new Date(slotStart.getTime() + fifteenMin) < now) {
        run(
          `UPDATE reservations SET status = 'expired', expire_reason = '超时未签到自动失效' WHERE id = ?`,
          [r.id]
        );
        expiredCount++;
      }
    }

    res.json({ success: true, data: { expiredCount } });
  } catch {
    res.status(500).json({ success: false, error: '过期处理失败' });
  }
});

export default router;
