import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { listPosts } from '../api.js';
import { formatDate, Highlight } from '../utils.jsx';

const FIELDS = [
  { value: 'title_content', label: '제목+내용' },
  { value: 'title', label: '제목' },
  { value: 'content', label: '내용' },
  { value: 'author', label: '작성자' },
];

export default function BoardList() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const field = params.get('field') || 'title_content';
  const keyword = params.get('q') || '';
  const page = Number(params.get('page') || 1);

  const [data, setData] = useState(null);
  const [form, setForm] = useState({ field, q: keyword });

  useEffect(() => {
    setForm({ field, q: keyword });
    listPosts({ field, keyword, page }).then(setData);
  }, [field, keyword, page]);

  const onSearch = (e) => {
    e.preventDefault();
    const next = {};
    if (form.q.trim()) {
      next.field = form.field;
      next.q = form.q.trim();
    }
    setParams(next);
  };

  const goPage = (p) => {
    const next = {};
    if (keyword) {
      next.field = field;
      next.q = keyword;
    }
    if (p > 1) next.page = String(p);
    setParams(next);
  };

  // 상세 → 목록 복귀 시 검색 조건 유지
  const listQuery = params.toString();

  if (!data) return <div className="loading">불러오는 중…</div>;

  return (
    <section>
      <div className="list-head">
        <h1>자유게시판</h1>
        <span className="count">
          {keyword ? (
            <>
              ‘<strong>{keyword}</strong>’ 검색 결과 {data.total}건 ·{' '}
              <button type="button" className="link-btn" onClick={() => setParams({})}>
                전체 보기
              </button>
            </>
          ) : (
            <>전체 {data.total}건</>
          )}
        </span>
      </div>

      <table className="board">
        <colgroup>
          <col className="c-no" />
          <col />
          <col className="c-author" />
          <col className="c-date" />
          <col className="c-views" />
        </colgroup>
        <thead>
          <tr>
            <th>번호</th>
            <th>제목</th>
            <th>작성자</th>
            <th>작성일</th>
            <th>조회</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 && (
            <tr>
              <td colSpan={5} className="empty">
                {keyword ? '검색 결과가 없습니다.' : '등록된 글이 없습니다.'}
              </td>
            </tr>
          )}
          {data.items.map((p) => (
            <tr key={p.id} className={p.depth > 0 ? 'is-reply' : ''}>
              <td className="center muted">{p.no ?? ''}</td>
              <td className="title-cell">
                <span style={{ paddingLeft: `${Math.min(p.depth, 6) * 18}px` }} className="title-wrap">
                  {p.depth > 0 && <span className="reply-mark">↳</span>}
                  {p.deleted ? (
                    <span className="deleted">{p.title}</span>
                  ) : (
                    <Link to={`/post/${p.id}${listQuery ? `?from=${encodeURIComponent(listQuery)}` : ''}`}>
                      <Highlight
                        text={p.title}
                        keyword={field === 'title' || field === 'title_content' ? keyword : ''}
                      />
                    </Link>
                  )}
                  {p.replyCount > 0 && <span className="badge">답변 {p.replyCount}</span>}
                </span>
              </td>
              <td className="center">
                <Highlight text={p.author} keyword={field === 'author' ? keyword : ''} />
              </td>
              <td className="center muted">{formatDate(p.createdAt)}</td>
              <td className="center muted">{p.views}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="list-foot">
        <Pagination page={data.page} totalPages={data.totalPages} onChange={goPage} />
        <button type="button" className="btn btn-primary" onClick={() => navigate('/write')}>
          글쓰기
        </button>
      </div>

      <form className="search" onSubmit={onSearch}>
        <select value={form.field} onChange={(e) => setForm({ ...form, field: e.target.value })}>
          {FIELDS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <input
          type="search"
          placeholder="검색어를 입력하세요"
          value={form.q}
          onChange={(e) => setForm({ ...form, q: e.target.value })}
        />
        <button type="submit" className="btn">검색</button>
      </form>
    </section>
  );
}

function Pagination({ page, totalPages, onChange }) {
  const blockSize = 5;
  const start = Math.floor((page - 1) / blockSize) * blockSize + 1;
  const end = Math.min(start + blockSize - 1, totalPages);
  const pages = [];
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <nav className="pagination">
      <button type="button" disabled={page === 1} onClick={() => onChange(1)}>«</button>
      <button type="button" disabled={start === 1} onClick={() => onChange(start - 1)}>‹</button>
      {pages.map((p) => (
        <button
          type="button"
          key={p}
          className={p === page ? 'active' : ''}
          onClick={() => onChange(p)}
        >
          {p}
        </button>
      ))}
      <button type="button" disabled={end === totalPages} onClick={() => onChange(end + 1)}>›</button>
      <button type="button" disabled={page === totalPages} onClick={() => onChange(totalPages)}>»</button>
    </nav>
  );
}
