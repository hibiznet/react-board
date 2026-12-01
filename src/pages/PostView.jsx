import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { checkPassword, deletePost, getPost, increaseViews } from '../api.js';
import { formatDate } from '../utils.jsx';
import PasswordDialog from '../PasswordDialog.jsx';

export default function PostView() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const from = params.get('from') || '';
  const listUrl = from ? `/?${from}` : '/';
  const fromSuffix = from ? `?from=${encodeURIComponent(from)}` : '';

  const [post, setPost] = useState(undefined);
  const [dialog, setDialog] = useState(null); // 'edit' | 'delete' | null

  useEffect(() => {
    let alive = true;
    setPost(undefined); // 다른 글로 이동하면 이전 글 정보를 즉시 비움
    setDialog(null);
    increaseViews(id)
      .then(() => getPost(id))
      .then((p) => alive && setPost(p));
    return () => {
      alive = false;
    };
  }, [id]);

  if (post === undefined) return <div className="loading">불러오는 중…</div>;
  if (post === null || post.deleted) {
    return (
      <div className="notice">
        <p>{post?.deleted ? '삭제된 글입니다.' : '존재하지 않는 글입니다.'}</p>
        <Link to={listUrl} className="btn">목록으로</Link>
      </div>
    );
  }

  const onConfirm = async (password) => {
    if (dialog === 'edit') {
      const ok = await checkPassword(post.id, password);
      if (!ok) throw new Error('비밀번호가 일치하지 않습니다.');
      navigate(`/edit/${post.id}${fromSuffix}`, { state: { password } });
    } else if (dialog === 'delete') {
      await deletePost(post.id, password);
      navigate(listUrl);
    }
  };

  return (
    <article className="view">
      {post.parent && (
        <div className="parent-ref">
          원글:{' '}
          {post.parent.deleted ? (
            <span className="deleted">삭제된 글입니다.</span>
          ) : (
            <Link to={`/post/${post.parent.id}${fromSuffix}`}>{post.parent.title}</Link>
          )}
        </div>
      )}

      <header className="view-head">
        <h1>{post.title}</h1>
        <div className="meta">
          <span>{post.author}</span>
          <span>{formatDate(post.createdAt, true)}</span>
          {post.updatedAt && <span>(수정 {formatDate(post.updatedAt, true)})</span>}
          <span>조회 {post.views}</span>
        </div>
      </header>

      <div className="view-body">{post.content}</div>

      <div className="view-actions">
        <Link to={listUrl} className="btn">목록</Link>
        <div className="spacer" />
        <button type="button" className="btn" onClick={() => setDialog('edit')}>수정</button>
        <button type="button" className="btn btn-danger" onClick={() => setDialog('delete')}>삭제</button>
        <Link to={`/reply/${post.id}${fromSuffix}`} className="btn btn-primary">답변</Link>
      </div>

      <section className="replies">
        <h2>
          이 글의 답변 <span className="count">{post.replies.length}</span>
        </h2>
        {post.replies.length === 0 ? (
          <p className="muted">아직 답변이 없습니다. 첫 답변을 남겨 보세요.</p>
        ) : (
          <ul>
            {post.replies.map((r) => (
              <li key={r.id}>
                <span className="reply-mark">↳</span>
                {r.deleted ? (
                  <span className="deleted">{r.title}</span>
                ) : (
                  <Link to={`/post/${r.id}${fromSuffix}`}>{r.title}</Link>
                )}
                <span className="muted small">
                  {r.author} · {formatDate(r.createdAt)}
                  {r.replyCount > 0 && ` · 답변 ${r.replyCount}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {dialog && (
        <PasswordDialog
          title={dialog === 'edit' ? '글 수정' : '글 삭제'}
          message={
            dialog === 'delete'
              ? '삭제하려면 비밀번호를 입력하세요. 답변이 달린 글은 "삭제된 글"로 표시됩니다.'
              : '수정하려면 글 작성 시 입력한 비밀번호를 입력하세요.'
          }
          confirmLabel={dialog === 'edit' ? '확인' : '삭제'}
          danger={dialog === 'delete'}
          onConfirm={onConfirm}
          onClose={() => setDialog(null)}
        />
      )}
    </article>
  );
}
