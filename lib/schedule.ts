/**
 * KST(UTC+9) 기준 운영 스케줄 유틸리티
 *
 * - 실시간 알림: 평일(월~금) 08:00~22:00 KST
 * - 야간/주말: 수집만, 알림은 모닝 리포트로 일괄
 */

function getKSTNow(): Date {
  const now = new Date();
  // UTC → KST (+9시간)
  return new Date(now.getTime() + 9 * 60 * 60 * 1000);
}

/**
 * 현재 시간이 알림 가능 시간인지 판단
 * 평일(월~금) 08:00~22:00 KST만 true
 */
export function isAlertTime(): boolean {
  const kst = getKSTNow();
  const day = kst.getUTCDay(); // 0=일, 1=월, ..., 6=토
  const hour = kst.getUTCHours();

  const isWeekday = day >= 1 && day <= 5;
  const isBusinessHour = hour >= 8 && hour < 22;

  return isWeekday && isBusinessHour;
}

/**
 * 모닝 리포트 조회 시작 시간 계산
 * - 월요일: 금요일 22시 KST
 * - 화~금: 전날 22시 KST
 */
export function getMorningReportStartTime(): Date {
  const kst = getKSTNow();
  const day = kst.getUTCDay();

  const start = new Date(kst);
  start.setUTCHours(22, 0, 0, 0);

  if (day === 1) {
    // 월요일 → 금요일 22시 (3일 전)
    start.setUTCDate(start.getUTCDate() - 3);
  } else {
    // 화~금 → 전날 22시
    start.setUTCDate(start.getUTCDate() - 1);
  }

  // KST → UTC 변환 (-9시간)
  return new Date(start.getTime() - 9 * 60 * 60 * 1000);
}
