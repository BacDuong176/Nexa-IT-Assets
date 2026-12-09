'use client';

import { useState, useEffect, useCallback } from 'react';

interface User {
  id: string;
  username: string;
  fullName: string;
  role: string;
}

interface UserFormProps {
  user?: User | null;
  mode: 'create' | 'edit' | 'reset-password';
  onClose: () => void;
  onSaved: () => void;
}

export default function UserForm({ user, mode, onClose, onSaved }: UserFormProps) {
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    role: 'TECHNICIAN',
    password: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
      }));
    }
  }, [user]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    },
    []
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (mode === 'reset-password') {
        if (form.newPassword !== form.confirmPassword) {
          throw new Error('Mật khẩu xác nhận không khớp');
        }
        if (form.newPassword.length < 6) {
          throw new Error('Mật khẩu phải có ít nhất 6 ký tự');
        }
        const res = await fetch(`/api/users/${user!.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newPassword: form.newPassword }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Lỗi đặt lại mật khẩu');
        }
      } else if (mode === 'create') {
        if (!form.password || form.password.length < 6) {
          throw new Error('Mật khẩu phải có ít nhất 6 ký tự');
        }
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: form.username,
            fullName: form.fullName,
            role: form.role,
            password: form.password,
          }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Lỗi tạo người dùng');
        }
      } else {
        const res = await fetch(`/api/users/${user!.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fullName: form.fullName, role: form.role }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Lỗi cập nhật người dùng');
        }
      }
      onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const title =
    mode === 'create'
      ? 'Tạo người dùng mới'
      : mode === 'reset-password'
      ? 'Đặt lại mật khẩu'
      : 'Chỉnh sửa người dùng';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2 text-sm">{error}</div>
          )}

          {mode === 'reset-password' ? (
            <>
              <div className="text-sm text-gray-600 bg-gray-50 rounded-lg px-4 py-3">
                Đặt lại mật khẩu cho: <strong>{user?.fullName}</strong> ({user?.username})
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mật khẩu mới <span className="text-red-500">*</span>
                </label>
                <input
                  name="newPassword"
                  type="password"
                  value={form.newPassword}
                  onChange={handleChange}
                  required
                  placeholder="Ít nhất 6 ký tự"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Xác nhận mật khẩu <span className="text-red-500">*</span>
                </label>
                <input
                  name="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </>
          ) : (
            <>
              {mode === 'create' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tên đăng nhập <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="username"
                    value={form.username}
                    onChange={handleChange}
                    required
                    placeholder="admin, technician..."
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
              {mode === 'edit' && (
                <div className="text-sm text-gray-500 bg-gray-50 rounded-lg px-4 py-2">
                  Tên đăng nhập: <strong>{user?.username}</strong>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  required
                  placeholder="Nguyễn Văn A"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vai trò</label>
                <select
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="TECHNICIAN">Kỹ thuật viên</option>
                  <option value="ADMIN">Quản trị viên</option>
                </select>
              </div>
              {mode === 'create' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mật khẩu <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleChange}
                    required
                    placeholder="Ít nhất 6 ký tự"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
            </>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading
                ? 'Đang lưu...'
                : mode === 'create'
                ? 'Tạo mới'
                : mode === 'reset-password'
                ? 'Đặt lại mật khẩu'
                : 'Cập nhật'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
