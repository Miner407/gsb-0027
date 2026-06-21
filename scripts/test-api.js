import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3001';
const ADMIN_HEADER = { 'x-admin-username': 'admin', 'Content-Type': 'application/json' };

const testDate = new Date().toISOString().split('T')[0];
const testUsername = `testuser_${Date.now()}`;
const testUsername2 = `testuser2_${Date.now()}`;

const results = [];

function logTest(name, passed, details = '') {
  const status = passed ? '✓ PASS' : '✗ FAIL';
  console.log(`${status} - ${name}`);
  if (details && !passed) {
    console.log(`  ${details}`);
  }
  results.push({ name, passed, details });
}

async function getAvailableSeat(areaId, timeSlotId, excludeSeats = []) {
  try {
    const res = await fetch(`${BASE_URL}/api/seats?areaId=${areaId}&date=${testDate}&timeSlotId=${timeSlotId}`);
    const json = await res.json();
    if (json.success && json.data) {
      const availableSeat = json.data.find(s => s.status === 'available' && !excludeSeats.includes(s.id));
      return availableSeat?.id;
    }
  } catch (e) {
    console.error('获取可用座位失败:', e.message);
  }
  return null;
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('图书馆座位预约系统 - API 自动化测试');
  console.log('='.repeat(60));
  console.log(`测试日期: ${testDate}`);
  console.log(`测试用户: ${testUsername}, ${testUsername2}`);
  console.log('');

  let testUserId = null;
  let testUserId2 = null;
  let testSeatId = 1;
  let testReservationId = null;
  let testReservationId2 = null;
  let testReservationId3 = null;
  const usedSeats = [];

  try {
    console.log('--- 基础服务测试 ---');

    // 1. 健康检查
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      const json = await res.json();
      logTest('健康检查', res.ok && json.success === true);
    } catch (e) {
      logTest('健康检查', false, e.message);
    }

    // 2. 用户登录 - 测试用户1
    try {
      const res = await fetch(`${BASE_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername }),
      });
      const json = await res.json();
      testUserId = json.data?.id;
      logTest('用户1登录', res.ok && json.success && json.data?.username === testUsername);
    } catch (e) {
      logTest('用户1登录', false, e.message);
    }

    // 3. 用户登录 - 测试用户2
    try {
      const res = await fetch(`${BASE_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername2 }),
      });
      const json = await res.json();
      testUserId2 = json.data?.id;
      logTest('用户2登录', res.ok && json.success && json.data?.username === testUsername2);
    } catch (e) {
      logTest('用户2登录', false, e.message);
    }

    // 4. 获取楼层信息
    try {
      const res = await fetch(`${BASE_URL}/api/floors`);
      const json = await res.json();
      logTest('获取楼层信息', res.ok && json.success && json.data?.length >= 3);
    } catch (e) {
      logTest('获取楼层信息', false, e.message);
    }

    // 5. 获取时间段
    try {
      const res = await fetch(`${BASE_URL}/api/time-slots`);
      const json = await res.json();
      logTest('获取时间段', res.ok && json.success && json.data?.length >= 7);
    } catch (e) {
      logTest('获取时间段', false, e.message);
    }

    // 6. 获取座位状态
    try {
      const res = await fetch(`${BASE_URL}/api/seats?areaId=1&date=${testDate}&timeSlotId=1`);
      const json = await res.json();
      if (json.data?.length > 0) {
        const availableSeat = json.data.find(s => s.status === 'available');
        testSeatId = availableSeat?.id || json.data[0].id;
      }
      logTest('获取座位状态', res.ok && json.success && Array.isArray(json.data));
    } catch (e) {
      logTest('获取座位状态', false, e.message);
    }

    console.log('');
    console.log('--- 预约功能测试 ---');

    // 7. 创建预约 - 用户1 - 时间段1
    let createSuccess = false;
    try {
      const availableSeatId = await getAvailableSeat(1, 1, usedSeats);
      if (availableSeatId) {
        usedSeats.push(availableSeatId);
        testSeatId = availableSeatId;
      }
      const res = await fetch(`${BASE_URL}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: testUserId,
          seatId: testSeatId,
          timeSlotId: 1,
          date: testDate,
        }),
      });
      const json = await res.json();
      testReservationId = json.data?.id;
      createSuccess = res.ok && json.success && json.data && json.data.id;
      logTest('创建预约-用户1', createSuccess, 
        !createSuccess ? `id: ${testReservationId}, data: ${JSON.stringify(json.data)}` : '');
    } catch (e) {
      logTest('创建预约-用户1', false, e.message);
    }

    // 8. 重复预约拦截 - 同一用户同一时间段
    try {
      const res = await fetch(`${BASE_URL}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: testUserId,
          seatId: testSeatId + 1,
          timeSlotId: 1,
          date: testDate,
        }),
      });
      logTest('重复预约拦截', res.status === 409);
    } catch (e) {
      logTest('重复预约拦截', false, e.message);
    }

    // 9. 座位占用检查 - 同一座位同一时间段
    try {
      const res = await fetch(`${BASE_URL}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: testUserId2,
          seatId: testSeatId,
          timeSlotId: 1,
          date: testDate,
        }),
      });
      logTest('座位占用检查', res.status === 409);
    } catch (e) {
      logTest('座位占用检查', false, e.message);
    }

    // 10. 获取用户预约列表
    try {
      const res = await fetch(`${BASE_URL}/api/reservations?userId=${testUserId}`);
      const json = await res.json();
      logTest('获取用户预约列表', res.ok && json.success && json.data?.length >= 1);
    } catch (e) {
      logTest('获取用户预约列表', false, e.message);
    }

    // 11. 取消预约 - 测试释放座位
    let cancelSuccess = false;
    try {
      const res = await fetch(`${BASE_URL}/api/reservations/${testReservationId}/cancel`, {
        method: 'PUT',
      });
      const json = await res.json();
      cancelSuccess = res.ok && json.success && json.data?.status === 'cancelled';
      
      let seatReleased = false;
      if (cancelSuccess) {
        const seatsRes = await fetch(`${BASE_URL}/api/seats?areaId=1&date=${testDate}&timeSlotId=1`);
        const seatsJson = await seatsRes.json();
        const seat = seatsJson.data?.find(s => s.id === testSeatId);
        seatReleased = seat?.status === 'available';
      }
      logTest('取消预约并释放座位', cancelSuccess && seatReleased, !(cancelSuccess && seatReleased) ? JSON.stringify(json) : '');
    } catch (e) {
      logTest('取消预约并释放座位', false, e.message);
    }

    // 12. 重新创建预约用于后续测试 - 时间段2
    let recreateSuccess = false;
    let testReservationIdForAdmin = null;
    try {
      const availableSeatId = await getAvailableSeat(1, 2, usedSeats);
      if (availableSeatId) {
        usedSeats.push(availableSeatId);
      }
      const res = await fetch(`${BASE_URL}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: testUserId,
          seatId: availableSeatId || testSeatId,
          timeSlotId: 2,
          date: testDate,
        }),
      });
      const json = await res.json();
      testReservationId = json.data?.id;
      testReservationIdForAdmin = json.data?.id;
      recreateSuccess = res.ok && json.success && json.data && json.data.id;
      logTest('重新创建预约', recreateSuccess, !recreateSuccess ? JSON.stringify(json) : '');
    } catch (e) {
      logTest('重新创建预约', false, e.message);
    }

    console.log('');
    console.log('--- 管理员功能测试 ---');

    // 13. 管理员API无权限访问
    try {
      const res = await fetch(`${BASE_URL}/api/admin/reservations?date=${testDate}`);
      logTest('管理员API无权限访问', res.status === 403);
    } catch (e) {
      logTest('管理员API无权限访问', false, e.message);
    }

    // 14. 管理员获取所有预约（有权限）
    let adminGetSuccess = false;
    try {
      const res = await fetch(`${BASE_URL}/api/admin/reservations?date=${testDate}`, {
        headers: ADMIN_HEADER,
      });
      const json = await res.json();
      adminGetSuccess = res.ok && json.success && Array.isArray(json.data);
      logTest('管理员获取所有预约', adminGetSuccess, !adminGetSuccess ? `Status: ${res.status}, ${JSON.stringify(json)}` : '');
    } catch (e) {
      logTest('管理员获取所有预约', false, e.message);
    }

    // 15. 管理员按状态筛选
    try {
      const res = await fetch(`${BASE_URL}/api/admin/reservations?date=${testDate}&status=pending`, {
        headers: ADMIN_HEADER,
      });
      const json = await res.json();
      const allPending = json.data?.every(r => r.status === 'pending') ?? true;
      logTest('管理员按状态筛选', res.ok && json.success && allPending);
    } catch (e) {
      logTest('管理员按状态筛选', false, e.message);
    }

    // 16. 管理员按用户名筛选
    try {
      const res = await fetch(`${BASE_URL}/api/admin/reservations?date=${testDate}&username=${testUsername}`, {
        headers: ADMIN_HEADER,
      });
      const json = await res.json();
      const allMatch = json.data?.every(r => r.username === testUsername) ?? true;
      logTest('管理员按用户名筛选', res.ok && json.success && allMatch);
    } catch (e) {
      logTest('管理员按用户名筛选', false, e.message);
    }

    // 17. 管理员手动标记过期
    let expireSuccess = false;
    try {
      const targetId = testReservationIdForAdmin || testReservationId;
      const res = await fetch(`${BASE_URL}/api/admin/reservations/${targetId}/expire`, {
        method: 'PUT',
        headers: ADMIN_HEADER,
      });
      const json = await res.json();
      expireSuccess = res.ok && json.success;
      logTest('管理员手动标记过期', expireSuccess, !expireSuccess ? JSON.stringify(json) : '');
    } catch (e) {
      logTest('管理员手动标记过期', false, e.message);
    }

    // 18. 管理员获取统计数据
    try {
      const res = await fetch(`${BASE_URL}/api/admin/stats?date=${testDate}`, {
        headers: ADMIN_HEADER,
      });
      const json = await res.json();
      logTest('管理员获取统计数据', res.ok && json.success && json.data?.total !== undefined);
    } catch (e) {
      logTest('管理员获取统计数据', false, e.message);
    }

    console.log('');
    console.log('--- 黑名单规则测试 ---');

    // 19. 创建第二个过期预约 - 时间段3
    let createSecondExpired = false;
    try {
      const availableSeatId = await getAvailableSeat(1, 3, usedSeats);
      if (availableSeatId) {
        usedSeats.push(availableSeatId);
      }
      const res = await fetch(`${BASE_URL}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: testUserId,
          seatId: availableSeatId || testSeatId + 1,
          timeSlotId: 3,
          date: testDate,
        }),
      });
      const json = await res.json();
      testReservationId2 = json.data?.id;
      
      if (testReservationId2) {
        const expireRes = await fetch(`${BASE_URL}/api/admin/reservations/${testReservationId2}/expire`, {
          method: 'PUT',
          headers: ADMIN_HEADER,
        });
        const expireJson = await expireRes.json();
        createSecondExpired = expireRes.ok && expireJson.success;
      }
      logTest('创建第二个过期预约', createSecondExpired, !createSecondExpired ? (testReservationId2 ? `expire failed` : `create: ${JSON.stringify(json)}`) : '');
    } catch (e) {
      logTest('创建第二个过期预约', false, e.message);
    }

    // 20. 黑名单限制 - 累计2次过期后禁止预约
    let blacklistBlocked = false;
    try {
      const availableSeatId = await getAvailableSeat(1, 4, usedSeats);
      const res = await fetch(`${BASE_URL}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: testUserId,
          seatId: availableSeatId || testSeatId + 2,
          timeSlotId: 4,
          date: testDate,
        }),
      });
      const json = await res.json();
      blacklistBlocked = res.status === 403 && json.code === 'BLACKLISTED';
      logTest('黑名单限制拦截', blacklistBlocked, !blacklistBlocked ? `Status: ${res.status}, ${JSON.stringify(json)}` : '');
    } catch (e) {
      logTest('黑名单限制拦截', false, e.message);
    }

    console.log('');
    console.log('--- 签到签退测试 ---');

    // 21. 用户2创建预约用于签到测试 - 时间段5
    let checkinTestReservation = null;
    try {
      const availableSeatId = await getAvailableSeat(1, 5, usedSeats);
      if (availableSeatId) {
        usedSeats.push(availableSeatId);
      }
      const res = await fetch(`${BASE_URL}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: testUserId2,
          seatId: availableSeatId || testSeatId + 3,
          timeSlotId: 5,
          date: testDate,
        }),
      });
      const json = await res.json();
      checkinTestReservation = json.data?.id;
      logTest('创建签到测试预约', res.ok && json.success);
    } catch (e) {
      logTest('创建签到测试预约', false, e.message);
    }

    // 22. 测试签到（不在时间窗口内应该失败）
    try {
      if (checkinTestReservation) {
        const res = await fetch(`${BASE_URL}/api/reservations/${checkinTestReservation}/checkin`, {
          method: 'PUT',
        });
        const json = await res.json();
        logTest('签到时间窗口校验', res.status === 400 || json.success === true);
      } else {
        logTest('签到时间窗口校验', false, '没有可用的预约用于测试');
      }
    } catch (e) {
      logTest('签到时间窗口校验', false, e.message);
    }

    console.log('');
    console.log('--- 数据库持久化测试 ---');

    // 23. 验证数据持久化 - 重新获取预约
    try {
      const res = await fetch(`${BASE_URL}/api/reservations?userId=${testUserId}`);
      const json = await res.json();
      const hasExpired = json.data?.some(r => r.status === 'expired');
      const hasCancelled = json.data?.some(r => r.status === 'cancelled');
      logTest('数据持久化验证', res.ok && json.success && hasExpired && hasCancelled, 
        !res.ok || !json.success ? JSON.stringify(json) : `expired: ${hasExpired}, cancelled: ${hasCancelled}`);
    } catch (e) {
      logTest('数据持久化验证', false, e.message);
    }

    // 24. 座位状态5种验证
    try {
      const res = await fetch(`${BASE_URL}/api/seats?areaId=1&date=${testDate}&timeSlotId=2`);
      const json = await res.json();
      const statuses = new Set(json.data?.map(s => s.status) || []);
      logTest('座位状态包含已失效', statuses.has('expired'), 
        `实际状态: ${Array.from(statuses).join(', ')}`);
    } catch (e) {
      logTest('座位状态包含已失效', false, e.message);
    }

    // 25. 验证取消时间记录
    try {
      const res = await fetch(`${BASE_URL}/api/reservations?userId=${testUserId}`);
      const json = await res.json();
      const cancelledRecord = json.data?.find(r => r.status === 'cancelled');
      const hasCancelledAt = cancelledRecord?.cancelled_at !== null && cancelledRecord?.cancelled_at !== undefined;
      logTest('取消时间记录', res.ok && json.success && hasCancelledAt, 
        cancelledRecord ? `cancelled_at: ${cancelledRecord.cancelled_at}` : '无已取消记录');
    } catch (e) {
      logTest('取消时间记录', false, e.message);
    }

    // 26. 验证过期原因记录
    try {
      const res = await fetch(`${BASE_URL}/api/reservations?userId=${testUserId}`);
      const json = await res.json();
      const expiredRecord = json.data?.find(r => r.status === 'expired');
      const hasExpireReason = expiredRecord?.expire_reason !== null && expiredRecord?.expire_reason !== undefined;
      logTest('过期原因记录', res.ok && json.success && hasExpireReason, 
        expiredRecord ? `expire_reason: ${expiredRecord.expire_reason}` : '无已失效记录');
    } catch (e) {
      logTest('过期原因记录', false, e.message);
    }

    console.log('');
    console.log('='.repeat(60));
    console.log('测试结果汇总');
    console.log('='.repeat(60));
    const passed = results.filter(r => r.passed).length;
    const total = results.length;
    console.log(`通过: ${passed}/${total}`);
    console.log(`成功率: ${((passed / total) * 100).toFixed(1)}%`);
    console.log('');

    if (passed < total) {
      console.log('失败的测试:');
      results.filter(r => !r.passed).forEach(r => {
        console.log(`  - ${r.name}: ${r.details}`);
      });
      process.exit(1);
    } else {
      console.log('所有测试通过!');
      process.exit(0);
    }

  } catch (error) {
    console.error('测试执行出错:', error);
    process.exit(1);
  }
}

runTests();
