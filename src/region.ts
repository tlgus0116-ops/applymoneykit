export const REGIONS: { id: string; name: string; codes: string[] }[] = [
  { id: 'seoul', name: '서울', codes: ['11'] },
  { id: 'gyeonggi', name: '경기', codes: ['41'] },
  { id: 'incheon', name: '인천', codes: ['28'] },
  { id: 'busan', name: '부산', codes: ['26'] },
  { id: 'daegu', name: '대구', codes: ['27'] },
  { id: 'gwangju', name: '광주·전남', codes: ['12', '29', '46'] },
  { id: 'daejeon', name: '대전', codes: ['30'] },
  { id: 'ulsan', name: '울산', codes: ['31'] },
  { id: 'sejong', name: '세종', codes: ['36'] },
  { id: 'gangwon', name: '강원', codes: ['42', '51'] },
  { id: 'chungbuk', name: '충북', codes: ['43'] },
  { id: 'chungnam', name: '충남', codes: ['44'] },
  { id: 'jeonbuk', name: '전북', codes: ['45', '52'] },
  { id: 'gyeongbuk', name: '경북', codes: ['47'] },
  { id: 'gyeongnam', name: '경남', codes: ['48'] },
  { id: 'jeju', name: '제주', codes: ['50'] },
];

const METRO = ['seoul', 'gyeonggi', 'incheon'];

export const areaOf = (region: string): string => (region === '' ? '' : METRO.includes(region) ? 'metro' : 'local');

export const regionName = (region: string): string => REGIONS.find((r) => r.id === region)?.name ?? '';

export function inRegion(codes: string[], region: string): boolean {
  if (codes.length === 0 || region === '') return true;
  return REGIONS.find((r) => r.id === region)?.codes.some((c) => codes.includes(c)) ?? false;
}
