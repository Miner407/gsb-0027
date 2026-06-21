import { Router, type Request, type Response } from 'express';
import { queryOne, run } from '../db.js';

const router = Router();

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username } = req.body;
    if (!username) {
      res.status(400).json({ success: false, error: '用户名不能为空' });
      return;
    }

    let user = queryOne('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) {
      run('INSERT INTO users (username) VALUES (?)', [username]);
      user = queryOne('SELECT * FROM users WHERE username = ?', [username]);
    }

    res.json({ success: true, data: user });
  } catch {
    res.status(500).json({ success: false, error: '登录失败' });
  }
});

export default router;
