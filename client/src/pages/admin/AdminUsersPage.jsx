import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Search, Trash2, XCircle } from 'lucide-react';
import userApi from '../../api/user.api';
import { useAuth } from '../../hooks/useAuth';
import { useAutoDismiss } from '../../hooks/useAutoDismiss';
import { ROLE_LABELS } from '../../utils/roles';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const clearFeedback = useCallback(() => setFeedback({ type: '', message: '' }), []);
  useAutoDismiss(feedback.message, clearFeedback, 3000);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await userApi.getAdminUsers({
        search: search.trim(),
        role: roleFilter,
        page,
        limit: 10,
      });
      setUsers(res.data.users);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, page]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (targetUserId, newRole) => {
    try {
      setFeedback({ type: '', message: '' });
      const res = await userApi.updateUserRole(targetUserId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUserId ? { ...u, role: res.data.role } : u))
      );
      setFeedback({ type: 'success', message: res.message || 'Đã cập nhật vai trò' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Không thể đổi vai trò' });
    }
  };

  const handleVerifyLandlord = async (landlordId, nextVerified) => {
    try {
      setFeedback({ type: '', message: '' });
      const res = await userApi.verifyLandlord(landlordId, nextVerified);
      setUsers((prev) =>
        prev.map((u) =>
          u.landlord_id === landlordId ? { ...u, landlord_verified: res.data.is_verified } : u
        )
      );
      setFeedback({ type: 'success', message: res.message || 'Đã cập nhật trạng thái xác minh' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Cập nhật xác minh thất bại' });
    }
  };

  const handleRejectLandlord = async (targetUser) => {
    if (
      !window.confirm(
        `Từ chối đơn đăng ký chủ trọ "${targetUser.landlord_display_name}" của ${targetUser.email}?`
      )
    ) {
      return;
    }

    try {
      setFeedback({ type: '', message: '' });
      const res = await userApi.rejectLandlord(targetUser.landlord_id);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUser.id
            ? {
                ...u,
                role: u.role === 'landlord' ? 'user' : u.role,
                landlord_id: null,
                landlord_display_name: null,
                landlord_cccd: null,
                landlord_verified: false,
              }
            : u
        )
      );
      setFeedback({ type: 'success', message: res.message || 'Đã từ chối đơn đăng ký chủ trọ' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Từ chối đơn đăng ký thất bại' });
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Bạn có chắc muốn xóa tài khoản "${targetUser.email}"?`)) {
      return;
    }

    try {
      setFeedback({ type: '', message: '' });
      const res = await userApi.deleteUser(targetUser.id);
      setFeedback({ type: 'success', message: res.message || 'Đã xóa người dùng' });
      fetchUsers();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Xóa người dùng thất bại' });
    }
  };

  return (
    <div className="card">
      <div className="page-header">
        <h1>Quản lý người dùng & Chủ trọ</h1>
        <p>Tìm kiếm, phân quyền và xác minh hồ sơ chủ trọ</p>
      </div>

      {feedback.message && <div className={`alert alert-${feedback.type}`}>{feedback.message}</div>}

      <div className="toolbar">
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search
            size={16}
            color="#64748b"
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            className="form-input"
            style={{ paddingLeft: 34 }}
            placeholder="Tìm theo tên hoặc email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          className="form-select"
          style={{ width: 200 }}
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả vai trò</option>
          <option value="user">{ROLE_LABELS.user}</option>
          <option value="landlord">{ROLE_LABELS.landlord}</option>
          <option value="admin">{ROLE_LABELS.admin}</option>
        </select>
      </div>

      {loading ? (
        <Loading message="Đang tải danh sách người dùng..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchUsers} />
      ) : users.length === 0 ? (
        <EmptyState
          title="Không tìm thấy người dùng"
          description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò."
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Người dùng</th>
                  <th>Vai trò</th>
                  <th>Hồ sơ chủ trọ</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const isSelf = item.id === currentUser?.id;
                  return (
                    <tr key={item.id}>
                      <td>#{item.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{item.full_name}</div>
                        <div style={{ fontSize: '0.82rem', color: '#64748b' }}>{item.email}</div>
                      </td>
                      <td>
                        <select
                          className="form-select"
                          style={{ width: 160, padding: '6px 8px' }}
                          value={item.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(item.id, e.target.value)}
                        >
                          <option value="user">{ROLE_LABELS.user}</option>
                          <option value="landlord">{ROLE_LABELS.landlord}</option>
                          <option value="admin">{ROLE_LABELS.admin}</option>
                        </select>
                      </td>
                      <td>
                        {item.landlord_id ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <span style={{ fontWeight: 500 }}>{item.landlord_display_name}</span>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className={`btn btn-sm ${
                                  item.landlord_verified ? 'btn-outline' : 'btn-primary'
                                }`}
                                style={{ width: 'fit-content' }}
                                onClick={() =>
                                  handleVerifyLandlord(item.landlord_id, !item.landlord_verified)
                                }
                              >
                                {item.landlord_verified ? (
                                  <>
                                    <CheckCircle2 size={14} color="#16a34a" /> Đã duyệt (Hủy?)
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 size={14} /> Duyệt chủ trọ
                                  </>
                                )}
                              </button>
                              {!item.landlord_verified && (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  style={{ width: 'fit-content' }}
                                  onClick={() => handleRejectLandlord(item)}
                                  title="Từ chối đơn đăng ký và giữ lại tài khoản người dùng"
                                >
                                  <XCircle size={14} /> Từ chối
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Chưa đăng ký</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isSelf}
                          onClick={() => handleDeleteUser(item)}
                          title={isSelf ? 'Không thể tự xóa mình' : 'Xóa người dùng'}
                        >
                          <Trash2 size={14} />
                          Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <span style={{ fontSize: '0.88rem', color: '#64748b' }}>
              Tổng {pagination.total} tài khoản — Trang {pagination.page}/{pagination.totalPages}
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
        </>
      )}
    </div>
  );
}
