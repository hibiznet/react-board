export function formatDate(iso, withTime = false) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (withTime) return `${date} ${time}`;
  // 오늘 쓴 글은 시간만 표시
  const today = new Date();
  return d.toDateString() === today.toDateString() ? time : date;
}

// 검색어 강조 표시
export function Highlight({ text, keyword }) {
  const kw = (keyword || '').trim();
  if (!kw) return text;
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = String(text).split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === kw.toLowerCase() ? <mark key={i}>{part}</mark> : part
  );
}
