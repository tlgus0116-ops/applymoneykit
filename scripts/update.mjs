import { writeFile } from 'node:fs/promises';
import { convert } from './lib.mjs';

const key = process.env.YOUTH_CENTER_KEY;
const SIZE = 100;

async function page(number) {
  const query = new URLSearchParams({ apiKeyNm: key, pageNum: String(number), pageSize: String(SIZE), pageType: '1', rtnType: 'json' });
  const response = await fetch(`https://www.youthcenter.go.kr/go/ythip/getPlcy?${query}`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { result } = await response.json();
  if (!Array.isArray(result?.youthPolicyList)) throw new Error('응답 형식이 달라요.');
  return { list: result.youthPolicyList, total: Number(result.pagging?.totCount) || 0 };
}

if (!key) {
  console.warn('::warning::YOUTH_CENTER_KEY가 없어 지역 정책을 업데이트하지 않았어요.');
} else {
  const list = [];
  for (let number = 1; number <= 100; number += 1) {
    const { list: rows, total } = await page(number);
    list.push(...rows);
    if (rows.length === 0 || list.length >= total) break;
  }
  const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const items = convert(list, today);
  if (items.length === 0) throw new Error('정책이 0건이라 기존 파일을 유지해요.');
  await writeFile('public-data/policies.json', `${JSON.stringify({ updated: today, items })}\n`);
  console.log(`전체 ${list.length}건 중 신청할 수 있는 정책 ${items.length}건`);
}
