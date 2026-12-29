const text = (value) => String(value ?? '').trim();
const number = (value) => Number(text(value)) || 0;
const date = (value) => `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;

export function lastDay(period) {
  const days = text(period).match(/\d{8}/g) ?? [];
  return days.length === 0 ? '' : date(days.sort().at(-1));
}

export function sidos(zipCd) {
  const codes = [...new Set(text(zipCd).split(',').map((c) => c.trim().slice(0, 2)).filter(Boolean))].sort();
  return codes.length >= 15 ? [] : codes;
}

const safeUrl = (value) => (/^https?:\/\//.test(text(value)) ? text(value) : '');

export function convert(list, today) {
  return list
    .filter((p) => text(p.aplyPrdSeCd) !== '0057003')
    .map((p) => {
      const limited = text(p.sprtTrgtAgeLmtYn) !== 'Y';
      const id = text(p.plcyNo);
      return {
        id,
        name: text(p.plcyNm),
        category: text(p.lclsfNm),
        summary: (text(p.plcySprtCn) || text(p.plcyExplnCn)).replace(/\s+/g, ' ').slice(0, 120),
        min: limited ? number(p.sprtTrgtMinAge) : 0,
        max: limited ? number(p.sprtTrgtMaxAge) : 0,
        regions: sidos(p.zipCd),
        end: lastDay(p.aplyYmd),
        url: safeUrl(p.aplyUrlAddr) || `https://www.youthcenter.go.kr/youthPolicy/ythPlcyTotalSearch/ythPlcyDetail/${id}`,
      };
    })
    .filter((p) => p.id && p.name && (p.end === '' || p.end >= today))
    .sort((a, b) => (a.end || '9').localeCompare(b.end || '9') || a.id.localeCompare(b.id));
}
