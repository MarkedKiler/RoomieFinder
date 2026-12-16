import { isValidDecimal } from '../../utils/decimalValues';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import roommateApi from '../../api/roommate.api';
import { useAuth } from '../../hooks/useAuth';
import { useAutoDismiss } from '../../hooks/useAutoDismiss';
import { getRoomPhoto } from '../../utils/roomHelpers';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import CommentSection from '../../components/common/CommentSection';

const GENDER_LABELS = {
  any: 'Nam / Nữ đều được',
  female: 'Tìm bạn nữ',
  male: 'Tìm bạn nam',
};

const formatVnd = (price) => `${Number(price || 0).toLocaleString('vi-VN')} đ/tháng`;

const formatTimeAgo = (dateString) => {
  if (!dateString) return 'Vừa xong';
  const diffMs = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  const months = Math.floor(days / 30);
  return `${months} tháng trước`;
};

const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

export default function RoommatePage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [draftSearch,setDraftSearch]=useState('');
  const [keyword,setKeyword]=useState('');
  const [postType,setPostType]=useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedPost, setSelectedPost] = useState(
    () => location.state?.selectedPost || null
  );
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [form, setForm] = useState({
    post_type: 'has_room',
    title: '',
    location: '',
    price: '',
    gender_preference: 'any',
    description: '',
    contact_phone: '',
    zalo_link: '',
    image_url: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const clearFeedback = useCallback(() => setFeedback({ type: '', message: '' }), []);
  useAutoDismiss(feedback.message, clearFeedback, 3000);

  useEffect(() => {
    if (user?.phone && !form.contact_phone) {
      setForm((prev) => ({ ...prev, contact_phone: user.phone }));
    }
  }, [user?.phone, form.contact_phone]);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const res = await roommateApi.getPosts({ page, limit: 10, keyword, postType });
      setPosts(res.data.posts || []);
      setPagination(res.data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách tìm bạn ở ghép');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, postType]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const closeDetailModal = useCallback(() => {
    setSelectedPost(null);
    if (searchParams.get('postId')) {
      const next = new URLSearchParams(searchParams);
      next.delete('postId');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const postIdParam = searchParams.get('postId');
    if (!postIdParam || selectedPost || posts.length === 0) return;
    const matched = posts.find((p) => String(p.id) === String(postIdParam));
    if (matched) {
      setSelectedPost(matched);
    }
  }, [searchParams, posts, selectedPost]);

  const handleOpenCreateModal = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setFormErrors({});
    setShowCreateModal(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!form.title.trim() || form.title.trim().length < 5) {
      errors.title = 'Tiêu đề phải có ít nhất 5 ký tự';
    }
    if (!form.location.trim() || form.location.trim().length < 3) {
      errors.location = 'Vui lòng nhập khu vực / địa chỉ';
    }
    if (!isValidDecimal(form.price, 100000, 999999999999.99)) {
      errors.price = 'Giá tối thiểu 100.000 VNĐ, tối đa 2 chữ số thập phân';
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      errors.description = 'Mô tả tối thiểu 10 ký tự';
    }
    if (!PHONE_REGEX.test(form.contact_phone.trim())) {
      errors.contact_phone = 'Số điện thoại không hợp lệ (VD: 0912345678)';
    }
    if (form.image_url.trim() && !/^https?:\/\/.+/.test(form.image_url.trim())) {
      errors.image_url = 'Link ảnh phải bắt đầu bằng http:// hoặc https://';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const res = await roommateApi.createPost({
        post_type: form.post_type,
        title: form.title.trim(),
        location: form.location.trim(),
        price: Number(form.price),
        gender_preference: form.gender_preference,
        description: form.description.trim(),
        contact_phone: form.contact_phone.trim(),
        zalo_link: form.zalo_link.trim() || undefined,
        image_url: form.image_url.trim() || undefined,
      });

      setShowCreateModal(false);
      setForm({
        post_type: 'has_room',
        title: '',
        location: '',
        price: '',
        gender_preference: 'any',
        description: '',
        contact_phone: user?.phone || '',
        zalo_link: '',
        image_url: '',
      });
      setFeedback({ type: 'success', message: res.message || 'Đăng tin tìm bạn ở ghép thành công!' });
      setPage(1);
      fetchPosts();
    } catch (err) {
      if (Array.isArray(err.errors)) {
        const mapped = {};
        err.errors.forEach((item) => {
          mapped[item.field] = item.message;
        });
        setFormErrors(mapped);
      }
      setFeedback({ type: 'error', message: err.message || 'Đăng tin thất bại' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (post) => {
    if (!window.confirm('Bạn có chắc muốn xóa tin tìm bạn ở ghép này?')) return;
    try {
      const res = await roommateApi.deletePost(post.id);
      closeDetailModal();
      setFeedback({ type: 'success', message: res.message || 'Đã xóa tin đăng' });
      fetchPosts();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Không thể xóa tin đăng' });
    }
  };

  return (
    <div>
      {feedback.message && (
        <div className={`alert alert-${feedback.type}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
          <span>{feedback.message}</span>
        </div>
      )}

      <section className="rm-hero">
        <div>
          <div className="rm-kicker">CỘNG ĐỒNG TIỆN TRỌ</div>
          <h1 className="rm-title">Tìm Bạn Ở Ghép</h1>
          <p className="rm-subtitle">
            Nơi kết nối trực tiếp sinh viên và người đi làm. Đăng và tìm tin ở ghép minh bạch theo
            khu vực, ngân sách và nhu cầu sinh hoạt.
          </p>
        </div>
      </section>

      <div className="roommate-search-controls card">
        <div className="roommate-tabs">
          {[['','Tất cả'],['has_room','Đã có phòng'],['seeking_room','Đang tìm phòng']].map(([value,label])=><button type="button" key={value} className={`btn btn-sm ${postType===value?'btn-primary':'btn-outline'}`} onClick={()=>{setPostType(value);setPage(1);}}>{label}</button>)}
        </div>
        <form className="roommate-search-form" onSubmit={e=>{e.preventDefault();setKeyword(draftSearch.trim());setPage(1);}}>
          <input className="form-input" placeholder="Tìm theo khu vực, từ khóa..." aria-label="Tìm tin ở ghép" value={draftSearch} onChange={e=>setDraftSearch(e.target.value)}/>
          <button type="submit" className="btn btn-primary">Tìm kiếm</button>
          <button type="button" className="btn btn-outline" onClick={()=>{setDraftSearch('');setKeyword('');setPostType('');setPage(1);}}>Xóa lọc</button>
        </form>
      </div>
      <div className="rm-layout">
        <div className="rm-list-col">
          {loading ? (
            <Loading message="Đang tải danh sách tìm bạn ở ghép..." />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchPosts} />
          ) : posts.length === 0 ? (
            <EmptyState
              title="Chưa có tin tìm bạn ở ghép nào"
              description="Hãy là người đầu tiên đăng tin tìm bạn ở ghép trên Tiện Trọ!"
              action={
                <button type="button" className="btn btn-primary" onClick={handleOpenCreateModal}>
                  <Plus size={16} />
                  Đăng tin tìm ở ghép
                </button>
              }
            />
          ) : (
            <>
              <div className="rm-cards-stack">
                {posts.map((post) => {
                  const isHasRoom = post.post_type === 'has_room';
                  const photoSrc = post.image_url || getRoomPhoto(post.id + 3);
                  const zaloUrl =
                    post.zalo_link ||
                    `https://zalo.me/${String(post.contact_phone || '').replace(/^\+84/, '0')}`;

                  return (
                    <article key={post.id} className="rm-card">
                      <div className="rm-card-media" onClick={() => setSelectedPost(post)}>
                        <img src={photoSrc} alt={post.title} className="rm-card-img" loading="lazy" />
                        <span
                          className={`rm-type-badge ${isHasRoom ? 'badge-has-room' : 'badge-seeking'}`}
                        >
                          {isHasRoom ? 'Đã có phòng' : 'Đang tìm phòng'}
                        </span>
                      </div>

                      <div className="rm-card-body">
                        <div className="rm-card-top">
                          <h3 className="rm-card-title" onClick={() => setSelectedPost(post)}>
                            {post.title}
                          </h3>
                          <span className="rm-gender-pill">
                            {GENDER_LABELS[post.gender_preference] || GENDER_LABELS.any}
                          </span>
                        </div>

                        <div className="rm-card-location">
                          <MapPin size={14} style={{ flexShrink: 0 }} />
                          <span>{post.location}</span>
                        </div>

                        <div className="rm-card-price">
                          <CircleDollarSign size={15} />
                          <span>
                            {isHasRoom ? 'Giá phòng: ' : 'Ngân sách: '}
                            <strong>{formatVnd(post.price)}</strong>
                          </span>
                        </div>

                        <p className="rm-card-desc">{post.description}</p>

                        <div className="rm-card-footer">
                          <div className="rm-author">
                            <img
                              src={
                                post.author_avatar ||
                                `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.user_id}`
                              }
                              alt={post.author_name}
                              className="rm-author-avatar"
                            />
                            <span className="rm-author-name">{post.author_name}</span>
                            <span className="rm-dot">•</span>
                            <span className="rm-time">
                              <Clock size={12} />
                              {formatTimeAgo(post.created_at)}
                            </span>
                          </div>

                          <div className="rm-card-actions">
                            <a href={`tel:${post.contact_phone}`} className="rm-action-call">
                              <Phone size={13} />
                              Gọi
                            </a>
                            <a
                              href={zaloUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="rm-action-zalo"
                            >
                              <MessageCircle size={13} />
                              Zalo
                            </a>
                            <button
                              type="button"
                              className="rm-action-detail"
                              onClick={() => setSelectedPost(post)}
                            >
                              Chi tiết <ArrowRight size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {pagination.totalPages > 1 && (
                <div className="pagination" style={{ marginTop: 22 }}>
                  <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    Trang <strong>{pagination.page}</strong>/{pagination.totalPages} ({pagination.total}{' '}
                    tin)
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Trang trước
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Trang sau
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <aside className="rm-sidebar">
          <div className="rm-promo-card">
            <div className="rm-promo-badge">
              <Sparkles size={14} />
              TÌM LÀ CÓ CÙNG TIỆN TRỌ
            </div>
            <h2 className="rm-promo-title">Kết nối bạn ở ghép hợp gu, chia nhẹ tiền phòng!</h2>
            <p className="rm-promo-text">
              Đăng tin miễn phí trong 30 giây. Kết nối trực tiếp qua SĐT & Zalo, hoàn toàn không qua
              môi giới.
            </p>

            <ul className="rm-promo-list">
              <li>
                <Users size={15} />
                Phân loại rõ Đã có phòng / Đang tìm phòng
              </li>
              <li>
                <ShieldCheck size={15} />
                Minh bạch khu vực, ngân sách & thói quen
              </li>
            </ul>

            <button type="button" className="btn rm-promo-btn" onClick={handleOpenCreateModal}>
              <Plus size={16} />
              Đăng tin tìm ở ghép ngay
            </button>
          </div>

          <div className="card" style={{ marginTop: 16, padding: 18 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: '0.95rem' }}>Mẹo tìm bạn ở ghép an toàn</h4>
            <ul className="rm-tips-list">
              <li>Trao đổi rõ lịch sinh hoạt, chi phí điện nước và nội quy trước khi ở chung.</li>
              <li>Hẹn gặp trực tiếp và xem phòng thực tế trước khi đặt cọc.</li>
              <li>Ưu tiên phòng đã được xác thực trên Tiện Trọ.</li>
            </ul>
          </div>
        </aside>
      </div>

      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Đăng tin tìm bạn ở ghép</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowCreateModal(false)}
                aria-label="Đóng"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} noValidate>
              <div className="form-group">
                <label className="form-label">Loại tin đăng</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      form.post_type === 'has_room' ? 'btn-primary' : 'btn-outline'
                    }`}
                    onClick={() => setForm((p) => ({ ...p, post_type: 'has_room' }))}
                  >
                    Đã có phòng (tìm người vào ở ghép)
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      form.post_type === 'seeking_room' ? 'btn-primary' : 'btn-outline'
                    }`}
                    onClick={() => setForm((p) => ({ ...p, post_type: 'seeking_room' }))}
                  >
                    Đang tìm phòng ở ghép
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rm-title">
                  Tiêu đề <span className="required-mark">*</span>
                </label>
                <input
                  id="rm-title"
                  className={`form-input ${formErrors.title ? 'is-invalid' : ''}`}
                  placeholder="VD: Mình tìm 1 bạn nữ ở ghép phòng full đồ gần Cầu Giấy"
                  value={form.title}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, title: e.target.value }));
                    setFormErrors((p) => ({ ...p, title: '' }));
                  }}
                />
                {formErrors.title && <div className="form-error">{formErrors.title}</div>}
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="rm-location">
                    Khu vực / Địa chỉ <span className="required-mark">*</span>
                  </label>
                  <input
                    id="rm-location"
                    className={`form-input ${formErrors.location ? 'is-invalid' : ''}`}
                    placeholder="VD: Quận Cầu Giấy, Hà Nội"
                    value={form.location}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, location: e.target.value }));
                      setFormErrors((p) => ({ ...p, location: '' }));
                    }}
                  />
                  {formErrors.location && <div className="form-error">{formErrors.location}</div>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="rm-price">
                    {form.post_type === 'has_room' ? 'Giá chia phòng' : 'Ngân sách dự kiến'} (VNĐ/tháng){' '}
                    <span className="required-mark">*</span>
                  </label>
                  <input
                    id="rm-price"
                    type="number"
                    min="100000"
                    step="any"
                    className={`form-input ${formErrors.price ? 'is-invalid' : ''}`}
                    placeholder="VD: 1500000"
                    value={form.price}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, price: e.target.value }));
                      setFormErrors((p) => ({ ...p, price: '' }));
                    }}
                  />
                  {formErrors.price && <div className="form-error">{formErrors.price}</div>}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="rm-gender">
                    Yêu cầu giới tính
                  </label>
                  <select
                    id="rm-gender"
                    className="form-select"
                    value={form.gender_preference}
                    onChange={(e) => setForm((p) => ({ ...p, gender_preference: e.target.value }))}
                  >
                    <option value="any">Nam / Nữ đều được</option>
                    <option value="female">Tìm bạn nữ</option>
                    <option value="male">Tìm bạn nam</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="rm-phone">
                    Số điện thoại liên hệ <span className="required-mark">*</span>
                  </label>
                  <input
                    id="rm-phone"
                    className={`form-input ${formErrors.contact_phone ? 'is-invalid' : ''}`}
                    placeholder="0912345678"
                    value={form.contact_phone}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, contact_phone: e.target.value }));
                      setFormErrors((p) => ({ ...p, contact_phone: '' }));
                    }}
                  />
                  {formErrors.contact_phone && (
                    <div className="form-error">{formErrors.contact_phone}</div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rm-desc">
                  Mô tả chi tiết & nhu cầu sinh hoạt <span className="required-mark">*</span>
                </label>
                <textarea
                  id="rm-desc"
                  className={`form-textarea ${formErrors.description ? 'is-invalid' : ''}`}
                  placeholder="Mô tả về phòng hiện tại, thói quen sinh hoạt, thời gian dọn vào..."
                  value={form.description}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, description: e.target.value }));
                    setFormErrors((p) => ({ ...p, description: '' }));
                  }}
                />
                {formErrors.description && (
                  <div className="form-error">{formErrors.description}</div>
                )}
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="rm-zalo">
                    Link Zalo <span className="optional-mark">(tự tạo theo SĐT nếu bỏ trống)</span>
                  </label>
                  <input
                    id="rm-zalo"
                    className="form-input"
                    placeholder="https://zalo.me/0912345678"
                    value={form.zalo_link}
                    onChange={(e) => setForm((p) => ({ ...p, zalo_link: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="rm-image">
                    Link ảnh phòng <span className="optional-mark">(tùy chọn)</span>
                  </label>
                  <input
                    id="rm-image"
                    className={`form-input ${formErrors.image_url ? 'is-invalid' : ''}`}
                    placeholder="https://..."
                    value={form.image_url}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, image_url: e.target.value }));
                      setFormErrors((p) => ({ ...p, image_url: '' }));
                    }}
                  />
                  {formErrors.image_url && <div className="form-error">{formErrors.image_url}</div>}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowCreateModal(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Plus size={16} />
                  {submitting ? 'Đang đăng...' : 'Đăng tin ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedPost && (
        <div className="modal-backdrop" onClick={closeDetailModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span
                className={`rm-type-badge ${
                  selectedPost.post_type === 'has_room' ? 'badge-has-room' : 'badge-seeking'
                }`}
                style={{ position: 'static' }}
              >
                {selectedPost.post_type === 'has_room' ? 'Đã có phòng' : 'Đang tìm phòng'}
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={closeDetailModal}
                aria-label="Đóng"
              >
                <X size={20} />
              </button>
            </div>

            <img
              src={selectedPost.image_url || getRoomPhoto(selectedPost.id + 3)}
              alt={selectedPost.title}
              style={{
                width: '100%',
                aspectRatio: '16 / 9',
                objectFit: 'cover',
                borderRadius: 12,
                marginBottom: 14,
              }}
            />

            <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>{selectedPost.title}</h2>

            <div className="rm-card-location" style={{ marginBottom: 8 }}>
              <MapPin size={15} />
              <span>{selectedPost.location}</span>
            </div>

            <div className="rm-card-price" style={{ marginBottom: 12, fontSize: '1rem' }}>
              <CircleDollarSign size={16} />
              <span>
                {selectedPost.post_type === 'has_room' ? 'Giá phòng: ' : 'Ngân sách: '}
                <strong>{formatVnd(selectedPost.price)}</strong>
              </span>
              <span className="rm-gender-pill" style={{ marginLeft: 8 }}>
                {GENDER_LABELS[selectedPost.gender_preference] || GENDER_LABELS.any}
              </span>
            </div>

            <p style={{ margin: '0 0 18px', color: '#374151', whiteSpace: 'pre-line' }}>
              {selectedPost.description}
            </p>

            <div className="rm-modal-footer">
              <div className="rm-author">
                <img
                  src={
                    selectedPost.author_avatar ||
                    `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedPost.user_id}`
                  }
                  alt={selectedPost.author_name}
                  className="avatar-sm"
                />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                    {selectedPost.author_name}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Đăng {formatTimeAgo(selectedPost.created_at)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a href={`tel:${selectedPost.contact_phone}`} className="btn btn-primary btn-sm">
                  <Phone size={14} />
                  {selectedPost.contact_phone}
                </a>
                <a
                  href={
                    selectedPost.zalo_link ||
                    `https://zalo.me/${String(selectedPost.contact_phone || '').replace(/^\+84/, '0')}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <MessageCircle size={14} />
                  Nhắn Zalo
                </a>
                {(user?.id === selectedPost.user_id || user?.role === 'admin') && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeletePost(selectedPost)}
                  >
                    <Trash2 size={14} />
                    Xóa tin
                  </button>
                )}
              </div>
            </div>

            <CommentSection targetType="roommate" targetId={selectedPost.id} />
          </div>
        </div>
      )}
    </div>
  );
}
