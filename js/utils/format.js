// 숫자 → 천단위 콤마
function formatNumber(n) {
  if (!n && n !== 0) return '';
  return Number(n).toLocaleString('ko-KR');
}

// 금액 → "000,000원"
function formatWon(n) {
  return formatNumber(n) + '원';
}

// 날짜 → "2025-03-31"
function formatDate(d) {
  if (!d) return '';
  if (typeof d === 'string') return d;
  return d.toISOString().split('T')[0];
}

// 날짜 → "2025년 03월 31일(월)"
function formatDateKR(str) {
  if (!str) return '';
  const d = new Date(str);
  const days = ['일','월','화','수','목','금','토'];
  return `${d.getFullYear()}년 ${String(d.getMonth()+1).padStart(2,'0')}월 ${String(d.getDate()).padStart(2,'0')}일(${days[d.getDay()]})`;
}

// 위험도 등급 색상
function riskColor(score) {
  if (score >= 12) return { bg: '#fecaca', text: '#991b1b', label: '고위험' };
  if (score >= 8) return { bg: '#fef08a', text: '#854d0e', label: '중위험' };
  if (score >= 4) return { bg: '#bbf7d0', text: '#166534', label: '저위험' };
  return { bg: '#e0e7ff', text: '#3730a3', label: '허용' };
}

// UUID 생성
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
