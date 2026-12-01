import { Link, Navigate, Route, Routes } from 'react-router-dom';
import BoardList from './pages/BoardList.jsx';
import PostView from './pages/PostView.jsx';
import PostForm from './pages/PostForm.jsx';
import { resetData } from './api.js';

export default function App() {
  const handleReset = () => {
    if (window.confirm('모든 글을 지우고 샘플 데이터로 초기화할까요?')) {
      resetData();
      window.location.hash = '#/';
      window.location.reload();
    }
  };

  return (
    <div className="app">
      <header className="header">
        <Link to="/" className="logo">📋 React 게시판</Link>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
          데이터 초기화
        </button>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<BoardList />} />
          <Route path="/post/:id" element={<PostView />} />
          <Route path="/write" element={<PostForm mode="write" />} />
          <Route path="/reply/:id" element={<PostForm mode="reply" />} />
          <Route path="/edit/:id" element={<PostForm mode="edit" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">데이터는 이 브라우저의 localStorage에 저장됩니다.</footer>
    </div>
  );
}
