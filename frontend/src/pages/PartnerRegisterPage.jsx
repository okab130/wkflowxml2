import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function PartnerRegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    partner_code: '',
    partner_name: '',
    address: '',
    contacts: [
      { name: '', email: '', password: '' },
    ],
  });

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleContactChange = (index, field, value) => {
    const newContacts = [...formData.contacts];
    newContacts[index][field] = value;
    setFormData({ ...formData, contacts: newContacts });
  };

  const addContact = () => {
    if (formData.contacts.length < 3) {
      setFormData({
        ...formData,
        contacts: [...formData.contacts, { name: '', email: '', password: '' }],
      });
    }
  };

  const removeContact = (index) => {
    if (formData.contacts.length > 1) {
      const newContacts = formData.contacts.filter((_, i) => i !== index);
      setFormData({ ...formData, contacts: newContacts });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // バリデーション
    if (!/^[0-9]{5}$/.test(formData.partner_code)) {
      setError('取引先コードは5桁の数字で入力してください');
      setLoading(false);
      return;
    }

    // メールアドレスの重複チェック
    const emails = formData.contacts.map((c) => c.email);
    const uniqueEmails = new Set(emails);
    if (uniqueEmails.size !== emails.length) {
      setError('担当者のメールアドレスは重複できません');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:3001/api/auth/register-partner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Registration failed');
      }

      alert('取引先登録を受け付けました。管理者の承認をお待ちください。');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">新規取引先登録</h1>
          <p className="mt-2 text-sm text-gray-600">
            取引先情報を入力してください。管理者の承認後、ログイン可能になります。
          </p>
        </div>

        <div className="bg-white shadow sm:rounded-lg">
          <form onSubmit={handleSubmit} className="px-6 py-8">
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  取引先コード <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  pattern="[0-9]{5}"
                  maxLength="5"
                  value={formData.partner_code}
                  onChange={(e) => handleChange('partner_code', e.target.value)}
                  placeholder="5桁の数字"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm px-3 py-2"
                />
                <p className="mt-1 text-xs text-gray-500">例: 12345</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  取引先名 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.partner_name}
                  onChange={(e) => handleChange('partner_name', e.target.value)}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  住所 <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  rows="3"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm px-3 py-2"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="block text-sm font-medium text-gray-700">
                    担当者情報 <span className="text-red-500">*</span>
                  </label>
                  {formData.contacts.length < 3 && (
                    <button
                      type="button"
                      onClick={addContact}
                      className="text-sm text-indigo-600 hover:text-indigo-800"
                    >
                      + 担当者を追加
                    </button>
                  )}
                </div>

                {formData.contacts.map((contact, index) => (
                  <div key={index} className="mb-4 p-4 border border-gray-200 rounded-md">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-sm font-medium text-gray-700">
                        担当者 {index + 1} {index === 0 && '（主担当）'}
                      </h4>
                      {formData.contacts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeContact(index)}
                          className="text-sm text-red-600 hover:text-red-800"
                        >
                          削除
                        </button>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs text-gray-600">
                          担当者名 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={contact.name}
                          onChange={(e) => handleContactChange(index, 'name', e.target.value)}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600">
                          メールアドレス <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          required
                          value={contact.email}
                          onChange={(e) => handleContactChange(index, 'email', e.target.value)}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600">
                          パスワード <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="password"
                          required
                          minLength="6"
                          value={contact.password}
                          onChange={(e) => handleContactChange(index, 'password', e.target.value)}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <p className="mt-2 text-xs text-gray-500">
                  担当者は最低1名、最大3名まで登録できます
                </p>
              </div>
            </div>

            <div className="mt-8 flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? '登録中...' : '登録申請'}
              </button>
              <Link
                to="/login"
                className="flex-1 text-center bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300"
              >
                キャンセル
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
