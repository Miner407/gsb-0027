import { Router, type Request, type Response } from 'express';
import { queryAll, queryOne, run } from '../db.js';

const router = Router();

const ADMIN_USERNAMES = ['admin'];

function isAdmin(req: Request): boolean {
  const authHeader = req.headers['x-admin-username'];
  const username = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  return username !== undefined && ADMIN_USERNAMES.includes(username);
}

function adminAuth(req: Request, res: Response): boolean {
  if (!isAdmin(req)) {
    res.status(403).json({ success: false, error: '需要管理员权限' });
    return false;
  }
  return true;
}

router.get('/reservations', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!adminAuth(req, res)) return;

    const { date, floorId, areaId, status, username } = req.query;

    let sql = `SELECT r.id, r.user_id, r.seat_id, r.time_slot_id, r.date, r.status,
                      r.created_at, r.checkin_at, r.checkout_at, r.cancelled_at, r.expire_reason,
                      s.label AS seat_label, s.row_num, s.col_num,
                      a.name AS area_name, a.id AS area_id,
                      f.name AS floor_name, f.id AS floor_id,
                      ts.start_time, ts.end_time, ts.label AS time_slot_label,
                      u.username
               FROM reservations r
               JOIN seats s ON s.id = r.seat_id
               JOIN areas a ON a.id = s.area_id
               JOIN floors f ON f.id = a.floor_id
               JOIN time_slots ts ON ts.id = r.time_slot_id
               JOIN users u ON u.id = r.user_id
               WHERE 1=1`;

    const params: (string | number)[] = [];

    if (date) {
      sql += ' AND r.date = ?';
      params.push(date as string);
    }
    if (floorId) {
      sql += ' AND f.id = ?';
      params.push(Number(floorId));
    }
    if (areaId) {
      sql += ' AND a.id = ?';
      params.push(Number(areaId));
    }
    if (status) {
      sql += ' AND r.status = ?';
      params.push(status as string);
    }
    if (username) {
      sql += ' AND u.username LIKE ?';
      params.push(`%${username}%`);
    }

    sql += ' ORDER BY r.date DESC, ts.start_time DESC, r.created_at DESC';

    const reservations = queryAll(sql, params);

    res.json({ success: true, data: reservations });
  } catch {
    res.status(500).json({ success: false, error: '获取预约记录失败' });
  }
});

router.put('/reservations/:id/expire', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!adminAuth(req, res)) return;

    const { id } = req.params;
    const reservation = queryOne('SELECT * FROM reservations WHERE id = ?', [Number(id)]);

    if (!reservation) {
      res.status(404).json({ success: false, error: '预约不存在' });
      return;
    }

    if (reservation.status !== 'pending') {
      res.status(400).json({ success: false, error: '只能标记待处理的预约为过期' });
      return;
    }

    run(
      `UPDATE reservations SET status = 'expired', expire_reason = '管理员手动标记过期' WHERE id = ?`,
      [Number(id)]
    );

    const updated = queryOne('SELECT * FROM reservations WHERE id = ?', [Number(id)]);
    res.json({ success: true, data: updated });
  } catch {
    res.status(500).json({ success: false, error: '标记过期失败' });
  }
});

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!adminAuth(req, res)) return;

    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const totalReservations = queryOne(
      'SELECT COUNT(*) as count FROM reservations WHERE date = ?',
      [targetDate as string]
    );

    const statusStats = queryAll(
      'SELECT status, COUNT(*) as count FROM reservations WHERE date = ? GROUP BY status',
      [targetDate as string]
    );

    const expiredUsers = queryAll(
      `SELECT u.id, u.username, COUNT(*) as expired_count
       FROM reservations r
       JOIN users u ON u.id = r.user_id
       WHERE r.date = ? AND r.status = 'expired'
       GROUP BY r.user_id
       HAVING COUNT(*) >= 2`,
      [targetDate as string]
    );

    res.json({
      success: true,
      data: {
        total: totalReservations?.count || 0,
        byStatus: statusStats,
        blacklistedUsers: expiredUsers,
      },
    });
  } catch {
    res.status(500).json({ success: false, error: '获取统计数据失败' });
  }
});

router.get('/floors', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!adminAuth(req, res)) return;

    const floors = queryAll(
      `SELECT f.id, f.name, f.order_num
       FROM floors f
       ORDER BY f.order_num`
    );

    const areas = queryAll(
      `SELECT a.id, a.name, a.floor_id
       FROM areas a
       ORDER BY a.id`
    );

    const floorsWithAreas = floors.map((f) => ({
      ...f,
      areas: areas.filter((a) => a.floor_id === f.id).map((a) => ({
        id: a.id,
        name: a.name,
      })),
    }));

    res.json({ success: true, data: floorsWithAreas });
  } catch {
    res.status(500).json({ success: false, error: '获取楼层信息失败' });
  }
});

export default router;
