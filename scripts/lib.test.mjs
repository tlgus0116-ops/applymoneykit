import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convert, lastDay, sidos } from './lib.mjs';

test('신청 기간', () => {
  assert.equal(lastDay('20260101 ~ 20261231'), '2026-12-31');
  assert.equal(lastDay('        '), '');
});

test('지역 코드', () => {
  assert.deepEqual(sidos('11110,11140,41110'), ['11', '41']);
  assert.deepEqual(sidos(Array.from({ length: 17 }, (_, i) => `${i + 11}110`).join()), []);
});

test('마감된 정책 제외', () => {
  const row = { plcyNo: '1', plcyNm: '이사비 지원', aplyPrdSeCd: '0057001', aplyYmd: '20270101 ~ 20270131', sprtTrgtAgeLmtYn: 'N', sprtTrgtMinAge: '19', sprtTrgtMaxAge: '39', zipCd: '11110', aplyUrlAddr: 'javascript:alert(1)' };
  const [item] = convert([row, { ...row, plcyNo: '2', aplyPrdSeCd: '0057003' }], '2027-01-10');
  assert.equal(item.max, 39);
  assert.match(item.url, /^https:\/\/www\.youthcenter/);
  assert.equal(convert([row, { ...row, plcyNo: '2', aplyPrdSeCd: '0057003' }], '2027-01-10').length, 1);
  assert.equal(convert([row], '2027-02-01').length, 0);
});
