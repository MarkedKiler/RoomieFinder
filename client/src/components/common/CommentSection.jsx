import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import commentApi from '../../api/comment.api';
import { useAuth } from '../../hooks/useAuth';

const formatTimeAgo = (isoDate) => {
  if (!isoDate) return '';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMins = Math.max(1, Math.floor(diffMs / 60000));
  if (diffMins < 60) return `${diffMins} phút trước`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} ngày trước`;
};

export default function CommentSection({ targetType, targetId }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchComments = useCallback(async () => {
    if (!targetId) return;
    try {
      setLoading(true);
      setError('');
      const res = await commentApi.list(targetType, targetId);
      setComments(res.data || []);
    } catch (err) {
      setError(err.message || 'Không tải được bình luận');
    } finally {
      setLoading(false);
    }
  }, [targetType, targetId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = content.trim();
    if (!cleaned) {
      setError('Vui lòng nhập nội dung bình luận');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const res = await commentApi.create({
        target_type: targetType,
        target_id: targetId,
        content: cleaned,
      });
      setComments((prev) => [res.data, ...prev]);
      setContent('');
    } catch (err) {
      setError(err.message || 'Không thể gửi bình luận');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm('Xóa bình luận này?')) return;
    try {
      setError('');
      await commentApi.remove(commentId);
      setComments((prev) => prev.filter((item) => item.id !== commentId));
    } catch (err) {
      setError(err.message || 'Không thể xóa bình luận');
    }
  };

  return (
    <div className="comment-section">
      <h3 className="comment-heading">
        <MessageSquare size={17} />
        Bình luận ({comments.length})
      </h3>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: 12 }}>
          {error}
        </div>
      )}

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="comment-form">
          <textarea
            className="form-textarea comment-textarea"
            rows={2}
            maxLength={1000}
            placeholder="Viết bình luận hoặc câu hỏi của bạn..."
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError('');
            }}
            disabled={submitting}
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
            <Send size={14} />
            {submitting ? 'Đang gửi...' : 'Gửi bình luận'}
          </button>
        </form>
      ) : (
        <div className="comment-login-prompt">
          <span>Đăng nhập để tham gia bình luận về bài đăng này.</span>
          <Link to="/login" state={{ from: location }} className="btn btn-outline btn-sm">
            Đăng nhập
          </Link>
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: '12px 0 0' }}>
          Đang tải bình luận...
        </p>
      ) : comments.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: '12px 0 0' }}>
          Chưa có bình luận nào. Hãy là người đầu tiên bình luận!
        </p>
      ) : (
        <div className="comment-list">
          {comments.map((item) => {
            const canDelete =
              Number(user?.id) === Number(item.user_id) || user?.role === 'admin';
            return (
              <div key={item.id} className="comment-item">
                <img
                  src={
                    item.author_avatar ||
                    `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.user_id}`
                  }
                  alt={item.author_name}
                  className="avatar-sm"
                />
                <div className="comment-body">
                  <div className="comment-meta">
                    <strong>{item.author_name}</strong>
                    <span className="comment-time">{formatTimeAgo(item.created_at)}</span>
                    {canDelete && (
                      <button
                        type="button"
                        className="comment-delete-btn"
                        onClick={() => handleDelete(item.id)}
                        title="Xóa bình luận"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <p className="comment-content">{item.content}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
