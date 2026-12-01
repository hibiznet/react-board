// 게시판 데이터 계층 — 브라우저 localStorage에 저장합니다.
// 모든 함수가 Promise를 반환하므로, 나중에 실제 서버(REST API)로 바꿀 때
// 이 파일만 fetch 호출로 교체하면 화면 코드는 그대로 쓸 수 있습니다.

const STORAGE_KEY = 'react-board.posts.v1';

function now() {
  return new Date().toISOString();
}

function seed() {
  const t = (minAgo) => new Date(Date.now() - minAgo * 60000).toISOString();
  return [
    { id: 1, parentId: null, author: '관리자', password: '1234', title: '게시판 이용 안내', content: '로컬에서 테스트하는 React 게시판입니다.\n\n- 글쓰기 / 수정 / 삭제 (비밀번호 확인)\n- 답변(계층형 답글)\n- 검색 (제목·내용·작성자)\n\n샘플 글의 비밀번호는 모두 1234 입니다.', views: 12, createdAt: t(3000), updatedAt: null, deleted: false },
    { id: 2, parentId: null, author: '홍길동', password: '1234', title: 'React 상태 관리 질문드립니다', content: 'useState와 useReducer는 언제 나눠서 쓰는 게 좋을까요?', views: 7, createdAt: t(1500), updatedAt: null, deleted: false },
    { id: 3, parentId: 2, author: '김개발', password: '1234', title: 'RE: React 상태 관리 질문드립니다', content: '상태 전환 규칙이 여러 개로 얽히면 useReducer가 읽기 편합니다.', views: 4, createdAt: t(1400), updatedAt: null, deleted: false },
    { id: 4, parentId: 3, author: '홍길동', password: '1234', title: 'RE: RE: React 상태 관리 질문드립니다', content: '감사합니다! 참고하겠습니다.', views: 2, createdAt: t(1300), updatedAt: null, deleted: false },
    { id: 5, parentId: null, author: '이영희', password: '1234', title: 'Vite 개발 서버 포트 변경 방법', content: 'vite.config.js 의 server.port 값을 바꾸면 됩니다.', views: 3, createdAt: t(600), updatedAt: null, deleted: false },
    { id: 6, parentId: null, author: '박철수', password: '1234', title: '검색 기능 테스트용 글', content: '검색창에 "테스트"를 입력해 보세요.', views: 1, createdAt: t(60), updatedAt: null, deleted: false },
  ];
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* 저장소 오류 시 샘플 데이터로 시작 */
  }
  const data = seed();
  save(data);
  return data;
}

function save(posts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch {
    /* 저장 실패는 무시 (시크릿 모드 등) */
  }
}

const delay = (v) => new Promise((r) => setTimeout(() => r(v), 50));

// 비밀번호는 밖으로 내보내지 않습니다.
function strip(p) {
  if (!p) return p;
  const { password, ...rest } = p;
  return rest;
}

// 원글은 최신순, 답변은 작성순으로 트리를 펼쳐 depth와 함께 반환
function threaded(posts) {
  const children = new Map();
  for (const p of posts) {
    const key = p.parentId ?? 0;
    if (!children.has(key)) children.set(key, []);
    children.get(key).push(p);
  }
  const out = [];
  const walk = (parentKey, depth, rootId) => {
    const list = children.get(parentKey) || [];
    list.sort((a, b) => (depth === 0 ? b.id - a.id : a.id - b.id));
    for (const p of list) {
      out.push({ ...p, depth, rootId: rootId ?? p.id, replyCount: (children.get(p.id) || []).length });
      walk(p.id, depth + 1, rootId ?? p.id);
    }
  };
  walk(0, 0, null);
  return out;
}

/**
 * 목록 조회 (검색 + 페이지)
 * @param {{ field?: 'title'|'content'|'author'|'title_content', keyword?: string, page?: number, pageSize?: number }} opts
 */
export async function listPosts({ field = 'title_content', keyword = '', page = 1, pageSize = 10 } = {}) {
  let rows = threaded(load());
  const kw = keyword.trim().toLowerCase();
  if (kw) {
    rows = rows.filter((p) => {
      if (p.deleted) return false;
      const t = p.title.toLowerCase();
      const c = p.content.toLowerCase();
      const a = p.author.toLowerCase();
      if (field === 'title') return t.includes(kw);
      if (field === 'content') return c.includes(kw);
      if (field === 'author') return a.includes(kw);
      return t.includes(kw) || c.includes(kw);
    });
  }
  // 원글에만 번호 부여 (답변은 번호 없이 들여쓰기)
  let no = rows.filter((p) => p.depth === 0).length;
  rows = rows.map((p) => (p.depth === 0 ? { ...p, no: no-- } : p));
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const items = rows.slice((current - 1) * pageSize, current * pageSize).map(strip);
  return delay({ items, total, page: current, totalPages, pageSize });
}

export async function getPost(id) {
  const posts = load();
  const p = posts.find((x) => x.id === Number(id));
  if (!p) return delay(null);
  const replies = threaded(posts).filter((x) => x.parentId === p.id).map(strip);
  const parent = p.parentId ? strip(posts.find((x) => x.id === p.parentId)) : null;
  return delay({ ...strip(p), replies, parent });
}

// 같은 브라우저 세션에서는 한 번만 조회수 증가
export async function increaseViews(id) {
  const key = `react-board.viewed.${id}`;
  try {
    if (sessionStorage.getItem(key)) return delay(false);
    sessionStorage.setItem(key, '1');
  } catch {
    /* ignore */
  }
  const posts = load();
  const p = posts.find((x) => x.id === Number(id));
  if (p) {
    p.views += 1;
    save(posts);
  }
  return delay(true);
}

export async function createPost({ author, password, title, content, parentId = null }) {
  const posts = load();
  if (parentId) {
    const parent = posts.find((x) => x.id === Number(parentId));
    if (!parent || parent.deleted) throw new Error('답변할 원글이 없습니다.');
  }
  const id = posts.reduce((m, p) => Math.max(m, p.id), 0) + 1;
  const post = {
    id,
    parentId: parentId ? Number(parentId) : null,
    author: author.trim(),
    password,
    title: title.trim(),
    content,
    views: 0,
    createdAt: now(),
    updatedAt: null,
    deleted: false,
  };
  posts.push(post);
  save(posts);
  return delay(strip(post));
}

export async function checkPassword(id, password) {
  const p = load().find((x) => x.id === Number(id));
  return delay(!!p && p.password === password);
}

export async function updatePost(id, password, { title, content, author }) {
  const posts = load();
  const p = posts.find((x) => x.id === Number(id));
  if (!p || p.deleted) throw new Error('글을 찾을 수 없습니다.');
  if (p.password !== password) throw new Error('비밀번호가 일치하지 않습니다.');
  p.title = title.trim();
  p.content = content;
  p.author = author.trim();
  p.updatedAt = now();
  save(posts);
  return delay(strip(p));
}

/**
 * 삭제: 답변이 달린 글은 "삭제된 글입니다"로만 표시하고,
 * 답변이 없는 글은 완전히 지웁니다. 이후 남은 답변이 없어진 '삭제 표시 글'도 정리합니다.
 */
export async function deletePost(id, password) {
  let posts = load();
  const p = posts.find((x) => x.id === Number(id));
  if (!p || p.deleted) throw new Error('글을 찾을 수 없습니다.');
  if (p.password !== password) throw new Error('비밀번호가 일치하지 않습니다.');

  const hasChildren = posts.some((x) => x.parentId === p.id);
  if (hasChildren) {
    p.deleted = true;
    p.title = '삭제된 글입니다.';
    p.content = '';
  } else {
    posts = posts.filter((x) => x.id !== p.id);
    let parentId = p.parentId;
    while (parentId) {
      const parent = posts.find((x) => x.id === parentId);
      if (!parent || !parent.deleted || posts.some((x) => x.parentId === parent.id)) break;
      posts = posts.filter((x) => x.id !== parent.id);
      parentId = parent.parentId;
    }
  }
  save(posts);
  return delay(true);
}

export function resetData() {
  localStorage.removeItem(STORAGE_KEY);
  load();
}
