import { useState } from 'react';
import { useAuth, getAuthHeaders } from '../contexts/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    if (formData.password && formData.password !== formData.confirmPassword) {
      setMessage('パスワードが一致しません');
      return;
    }

    setLoading(true);

    try {
      const updateData = {
        full_name: formData.full_name,
        email: formData.email,
      };

      if (formData.password) {
        updateData.password = formData.password;
      }

      const response = await fetch(`http://localhost:3001/api/users/${user.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error('Failed to update profile');
      }

      // ローカルストレージのユーザー情報を更新
      const updatedUser = await response.json();
      localStorage.setItem('user', JSON.stringify({
        ...user,
        full_name: updatedUser.full_name,
        email: updatedUser.email,
      }));

      setMessage('プロフィールを更新しました');
      setFormData({ ...formData, password: '', confirmPassword: '' });
      
      // ページをリロードして変更を反映
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessage('更新に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">プロフィール編集</h1>
        <p className="mt-1 text-sm text-gray-600">アカウント情報を編集できます</p>
      </div>

      <div className="bg-white shadow sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {message && (
              <div
                className={`p-4 rounded ${
                  message.includes('成功') || message.includes('更新しました')
                    ? 'bg-green-50 text-green-800'
                    : 'bg-red-50 text-red-800'
                }`}
              >
                {message}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700">ユーザー名</label>
              <div className="mt-1 text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded">
                {user?.username}
              </div>
              <p className="mt-1 text-xs text-gray-500">ユーザー名は変更できません</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">ユーザー種別</label>
              <div className="mt-1 text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded">
                {user?.user_type === 'admin'
                  ? '管理者'
                  : user?.user_type === 'internal'
                  ? '社内利用者'
                  : '取引先利用者'}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                氏名 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                メールアドレス <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">パスワード変更</h3>
              <p className="text-sm text-gray-600 mb-4">
                パスワードを変更しない場合は空欄のままにしてください
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">新しいパスワード</label>
                  <input
                    type="password"
                    minLength="6"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                  {formData.password && formData.password.length < 6 && (
                    <p className="mt-1 text-xs text-red-500">パスワードは6文字以上必要です</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    パスワード確認
                  </label>
                  <input
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                  {formData.password &&
                    formData.confirmPassword &&
                    formData.password !== formData.confirmPassword && (
                      <p className="mt-1 text-xs text-red-500">パスワードが一致しません</p>
                    )}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="bg-indigo-600 text-white px-6 py-2 rounded hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? '更新中...' : '更新'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
