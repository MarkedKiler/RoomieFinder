import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, MapPin, Plus, Trash2 } from 'lucide-react';
import roommateApi from '../../api/roommate.api';
import { formatPrice } from '../../utils/roomHelpers';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';

export default function MyRoommatesPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState('');

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await roommateApi.getMyPosts();
      setPosts(res.data || []);
    } catch (err) {
      setError(err.message || 'Không tải được danh sách tin ở ghép của bạn');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleDelete = async (post) => {
    if (!window.confirm(`Xóa tin "${post.title}"? Thao tác này không thể hoàn tác.`)) {
      return;
    }

    setBusyId(post.id);
    setError('');
    setMessage('');
    try {
      await roommateApi.deletePost(post.id);
      setPosts((list) => list.filter((item) => item.id !== post.id));
      setMessage('Đã xóa tin tìm bạn ở ghép.');
    } catch (err) {
      setError(err.message || 'Không thể xóa tin');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <section className="hero-header">
        <h1 className="hero-title">Tin tìm bạn ở ghép của tôi</h1>
        <p className="hero-subtitle">
          Xem lại và quản lý các tin tìm bạn ở ghép mà bạn đã đăng.
        </p>
        <Link className="btn btn-primary" to="/o-ghep">
          <Plus size={16} />
          Đăng tin ở ghép mới
        </Link>
      </section>

      {message && (
        <p role="status" className="alert alert-success">
          {message}
        </p>
      )}

      {error && (
        <div role="alert" className="alert alert-error">
          {error}{' '}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setError('')}>
            Đóng
          </button>
        </div>
      )}

      {loading ? (
        <Loading message="Đang tải tin ở ghép của bạn..." />
      ) : error && posts.length === 0 ? (
        <ErrorState message={error} onRetry={loadPosts} />
      ) : posts.length === 0 ? (
        <div className="card saved-empty">
          <h3>Bạn chưa đăng tin tìm bạn ở ghép nào</h3>
          <p>Đăng tin ngay để kết nối với những bạn ở ghép phù hợp.</p>
          <Link className="btn btn-primary" to="/o-ghep">
            Đi tới Tìm bạn ở ghép
          </Link>
        </div>
      ) : (
        <div className="my-room-list">
          {posts.map((post) => (
            <div className="card my-room-row" key={post.id}>
              <div>
                <Link to={`/o-ghep?postId=${post.id}`} state={{ selectedPost: post }}>
                  <strong>{post.title}</strong>
                </Link>
                <p style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span>
                    {post.post_type === 'has_room' ? 'Đã có phòng' : 'Đang tìm phòng'}
                  </span>
                  <span>·</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <MapPin size={13} />
                    {post.location}
                  </span>
                  <span>·</span>
                  <span>{formatPrice(post.price)}</span>
                </p>
              </div>
              <div className="my-room-actions">
                <Link
                  className="btn btn-outline btn-sm"
                  to={`/o-ghep?postId=${post.id}`}
                  state={{ selectedPost: post }}
                >
                  <Eye size={14} />
                  Xem chi tiết
                </Link>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busyId === post.id}
                  onClick={() => handleDelete(post)}
                >
                  <Trash2 size={14} />
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
