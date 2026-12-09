'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import UserForm from '@/components/users/UserForm';

interface User {
  id: string;
  username: string;
  fullName: string;
  role: string;
  createdAt: string;
}

interface CurrentUser {
  id: string;
  role: string;
}

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'reset-password'>('create');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        const userData = data.user || data;
        setCurrentUser(userData);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchCurrentUser();
  }, [fetchUsers, fetchCurrentUser]);

  const handleDelete = async (user: User) => {
    if (currentUser?.id === user.id) {
      alert('Không thể xóa tài khoản của chính mình');
      return;
    }
    if (!confirm(`Bạn có chắc muốn xóa người dùng "${user.fullName}"?`)) return;
    const res = await fetch(`/api/users/${user.id}`, { method: 'DELETE' });
    if (res.ok) fetchUsers();
    else {
      const data = await res.json();
      alert(data.error || 'Lỗi xóa người dùng');
    }
  };

  const openCreate = () => {
    setEditUser(null);
    setFormMode('create');
    setShowForm(true);
  };

  const openEdit = (user: User) => {
    setEditUser(user);
    setFormMode('edit');
    setShowForm(true);
  };

  const openResetPassword = (user: User) => {
    setEditUser(user);
    setFormMode('reset-password');
    setShowForm(true);
  };

  const roleBadge = (role: string) => {
    if (role === 'ADMIN') {
      return (
        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
          Quản trị viên
        </span>
      );
    }
    return (
      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
        Kỹ thuật viên
      </span>
    );
  };

  if (currentUser && currentUser.role !== 'ADMIN') {
    return (
      <div className="flex items-center justify-center min-h-[450px]">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 text-center max-w-md w-full">
          <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-red-600">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">
            Sử dụng chức năng này cần quyền quản trị viên
          </h2>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">
            Tài khoản của bạn không có quyền truy cập vào chức năng Quản lý Người dùng. Vui lòng liên hệ Quản trị viên để được cấp quyền.
          </p>
          <button
            onClick={() => router.push('/dashboard')}
            className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
          >
            Quay lại Tổng quan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Quản lý Người dùng</h1>
          <p className="text-sm text-gray-500 mt-0.5">Quản lý tài khoản truy cập hệ thống ITAM</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          + Tạo người dùng
        </button>
      </div>

      {/* Info banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
        <span className="text-amber-500 mt-0.5">⚠</span>
        <span>Trang này chỉ dành cho Quản trị viên. Cẩn thận khi xóa hoặc thay đổi quyền người dùng.</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Tên đăng nhập</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Họ và tên</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Vai trò</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Ngày tạo</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">Đang tải...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">Không có dữ liệu</td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className={`hover:bg-gray-50 transition-colors ${currentUser?.id === user.id ? 'bg-blue-50/40' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-medium text-gray-800">{user.username}</span>
                        {currentUser?.id === user.id && (
                          <span className="text-xs bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded font-medium">Bạn</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-800 font-medium">{user.fullName}</td>
                    <td className="px-4 py-3 text-center">{roleBadge(user.role)}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {new Date(user.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => openEdit(user)}
                          className="px-2.5 py-1 text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                        >
                          Sửa
                        </button>
                        <button
                          onClick={() => openResetPassword(user)}
                          className="px-2.5 py-1 text-xs text-yellow-700 bg-yellow-50 hover:bg-yellow-100 rounded-md transition-colors"
                        >
                          Đặt lại MK
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          disabled={currentUser?.id === user.id}
                          className="px-2.5 py-1 text-xs text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <UserForm
          user={editUser}
          mode={formMode}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchUsers(); }}
        />
      )}
    </div>
  );
}
