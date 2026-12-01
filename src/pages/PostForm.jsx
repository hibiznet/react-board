import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { createPost, getPost, updatePost } from '../api.js';

const EMPTY = { author: '', password: '', title: '', content: '' };

export default function PostForm({ mode }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const from = params.get('from') || '';
  const fromSuffix = from ? `?from=${encodeURIComponent(from)}` : '';
  const editPassword = location.state?.password;

  const [form, setForm] = useState(EMPTY);
  const [parent, setParent] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(mode === 'write');

  useEffect(() => {
    if (mode === 'write') {
      setForm(EMPTY);
      setReady(true);
      return;
    }
    // 수정 화면은 비밀번호 확인을 거쳐서만 들어올 수 있음
    if (mode === 'edit' && !editPassword) {
      navigate(`/post/${id}${fromSuffix}`, { replace: true });
      return;
    }
    getPost(id).then((p) => {
      if (!p || p.deleted) {
        alert('글을 찾을 수 없습니다.');
        navigate('/', { replace: true });
        return;
      }
      if (mode === 'reply') {
        setParent(p);
        const quoted = p.content
          .split('\n')
          .map((l) => `> ${l}`)
          .join('\n');
        setForm({
          ...EMPTY,
          title: `RE: ${p.title}`.slice(0, 100),
          content: `\n\n----- 원글 -----\n${quoted}`,
        });
      } else {
        setForm({ author: p.author, password: '', title: p.title, content: p.content });
      }
      setReady(true);
    });
  }, [mode, id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const validate = () => {
    const e = {};
    if (!form.author.trim()) e.author = '작성자를 입력하세요.';
    if (mode !== 'edit' && form.password.length < 4) e.password = '비밀번호는 4자 이상 입력하세요.';
    if (!form.title.trim()) e.title = '제목을 입력하세요.';
    else if (form.title.length > 100) e.title = '제목은 100자 이내로 입력하세요.';
    if (!form.content.trim()) e.content = '내용을 입력하세요.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      let saved;
      if (mode === 'edit') {
        saved = await updatePost(id, editPassword, form);
      } else {
        saved = await createPost({ ...form, parentId: mode === 'reply' ? id : null });
      }
      navigate(`/post/${saved.id}${fromSuffix}`, { replace: true });
    } catch (err) {
      alert(err.message);
      setSaving(false);
    }
  };

  if (!ready) return <div className="loading">불러오는 중…</div>;

  const heading = { write: '글쓰기', reply: '답변 쓰기', edit: '글 수정' }[mode];
  const cancelTo = mode === 'write' ? (from ? `/?${from}` : '/') : `/post/${id}${fromSuffix}`;

  return (
    <section className="form-page">
      <h1>{heading}</h1>
      {parent && (
        <div className="parent-ref">
          원글: <strong>{parent.title}</strong> <span className="muted">({parent.author})</span>
        </div>
      )}
      <form onSubmit={onSubmit} className="post-form" noValidate>
        <div className="row two">
          <label>
            작성자
            <input value={form.author} onChange={set('author')} maxLength={20} />
            {errors.author && <span className="error">{errors.author}</span>}
          </label>
          {mode !== 'edit' && (
            <label>
              비밀번호
              <input type="password" value={form.password} onChange={set('password')} />
              {errors.password && <span className="error">{errors.password}</span>}
            </label>
          )}
        </div>
        <label>
          제목
          <input value={form.title} onChange={set('title')} maxLength={100} />
          {errors.title && <span className="error">{errors.title}</span>}
        </label>
        <label>
          내용
          <textarea rows={14} value={form.content} onChange={set('content')} />
          {errors.content && <span className="error">{errors.content}</span>}
        </label>
        <div className="form-actions">
          <Link to={cancelTo} className="btn">취소</Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {mode === 'edit' ? '수정 완료' : '등록'}
          </button>
        </div>
      </form>
    </section>
  );
}
