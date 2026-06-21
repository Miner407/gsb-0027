import { Router, type Request, type Response } from 'express';
import { queryAll } from '../db.js';

const router = Router();

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    interface FloorRow {
      floor_id: number;
      floor_name: string;
      order_num: number;
      area_id: number | null;
      area_name: string | null;
      row_count: number | null;
      col_count: number | null;
    }

    interface Floor {
      id: number;
      name: string;
      order_num: number;
      areas: Area[];
    }

    interface Area {
      id: number;
      name: string;
      row_count: number;
      col_count: number;
    }

    const floors = queryAll<FloorRow>(
      `SELECT f.id AS floor_id, f.name AS floor_name, f.order_num,
              a.id AS area_id, a.name AS area_name, a.row_count, a.col_count
       FROM floors f
       LEFT JOIN areas a ON a.floor_id = f.id
       ORDER BY f.order_num, a.id`
    );

    const result: Floor[] = [];
    const floorMap = new Map<number, number>();

    for (const row of floors) {
      if (!floorMap.has(row.floor_id)) {
        const floor: Floor = {
          id: row.floor_id,
          name: row.floor_name,
          order_num: row.order_num,
          areas: [],
        };
        result.push(floor);
        floorMap.set(row.floor_id, result.length - 1);
      }

      if (row.area_id && row.area_name && row.row_count && row.col_count) {
        const floorIdx = floorMap.get(row.floor_id)!;
        result[floorIdx].areas.push({
          id: row.area_id,
          name: row.area_name,
          row_count: row.row_count,
          col_count: row.col_count,
        });
      }
    }

    res.json({ success: true, data: result });
  } catch {
    res.status(500).json({ success: false, error: '获取楼层信息失败' });
  }
});

export default router;
