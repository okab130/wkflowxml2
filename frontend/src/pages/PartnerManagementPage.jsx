import { useState, useEffect } from 'react';
import { getAuthHeaders } from '../contexts/AuthContext';

export default function PartnerManagementPage() {
  const [partners, setPartners] = useState([]);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPartners();
  }, []);

  const fetchPartners = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/partners', {
        headers: getAuthHeaders(),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API error:', response.status, errorData);
        throw new Error(`HTTP ${response.status}: ${errorData.error || 'Unknown error'}`);
      }
      
      const data = await response.json();
      console.log('Fetched partners:', data);
      setPartners(data);
    } catch (error) {
      console.error('Error fetching partners:', error);
      alert(`取引先の読み込みに失敗しました: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchPartnerDetail = async (id) => {
    try {
      const response = await fetch(`http://localhost:3001/api/partners/${id}`, {
        headers: getAuthHeaders(),
      });
      const data = await response.json();
      setSelectedPartner(data);
    } catch (error) {
      console.error('Error fetching partner detail:', error);
      alert('取引先詳細の読み込みに失敗しました');
    }
  };

  const handleApprove = async (id, approved) => {
    const action = approved ? '承認' : '却下';
    if (!confirm(`この取引先を${action}しますか？`)) return;

    try {
      const response = await fetch(`http://localhost:3001/api/partners/${id}/approve`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ approved }),
      });

      if (!response.ok) {
        throw new Error('Failed to approve partner');
      }

      alert(`取引先を${action}しました`);
      setSelectedPartner(null);
      fetchPartners();
    } catch (error) {
      console.error('Error approving partner:', error);
      alert(`${action}に失敗しました`);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">読み込み中...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">取引先管理</h1>
        <p className="mt-1 text-sm text-gray-600">取引先の承認・管理を行います</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 取引先一覧 */}
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">取引先一覧</h3>
          </div>
          <ul className="divide-y divide-gray-200">
            {partners.map((partner) => (
              <li
                key={partner.id}
                onClick={() => fetchPartnerDetail(partner.id)}
                className="px-4 py-4 hover:bg-gray-50 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{partner.partner_name}</p>
                    <p className="text-xs text-gray-500">コード: {partner.partner_code}</p>
                    <p className="text-xs text-gray-500">{partner.contact_count}名の担当者</p>
                  </div>
                  <span
                    className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      partner.status === 'approved'
                        ? 'bg-green-100 text-green-800'
                        : partner.status === 'pending'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {partner.status === 'approved'
                      ? '承認済'
                      : partner.status === 'pending'
                      ? '承認待ち'
                      : '却下'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {partners.length === 0 && (
            <div className="px-4 py-8 text-center text-gray-500">取引先がありません</div>
          )}
        </div>

        {/* 取引先詳細 */}
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">取引先詳細</h3>
          </div>
          {selectedPartner ? (
            <div className="px-4 py-5 sm:p-6">
              <dl className="space-y-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500">取引先コード</dt>
                  <dd className="mt-1 text-sm text-gray-900">{selectedPartner.partner_code}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">取引先名</dt>
                  <dd className="mt-1 text-sm text-gray-900">{selectedPartner.partner_name}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">住所</dt>
                  <dd className="mt-1 text-sm text-gray-900">{selectedPartner.address}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">ステータス</dt>
                  <dd className="mt-1">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        selectedPartner.status === 'approved'
                          ? 'bg-green-100 text-green-800'
                          : selectedPartner.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {selectedPartner.status === 'approved'
                        ? '承認済'
                        : selectedPartner.status === 'pending'
                        ? '承認待ち'
                        : '却下'}
                    </span>
                  </dd>
                </div>
                {selectedPartner.approved_by_name && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">承認者</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {selectedPartner.approved_by_name}
                    </dd>
                  </div>
                )}
                {selectedPartner.approved_at && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">承認日時</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {new Date(selectedPartner.approved_at).toLocaleString('ja-JP')}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-sm font-medium text-gray-500 mb-2">担当者情報</dt>
                  <dd className="mt-1">
                    {selectedPartner.contacts?.map((contact, index) => (
                      <div key={contact.id} className="mb-3 p-3 bg-gray-50 rounded">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {contact.contact_name}
                              {contact.is_primary && (
                                <span className="ml-2 text-xs text-indigo-600">主担当</span>
                              )}
                            </p>
                            <p className="text-xs text-gray-500">{contact.contact_email}</p>
                          </div>
                          <span
                            className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              contact.status === 'active'
                                ? 'bg-green-100 text-green-800'
                                : contact.status === 'pending'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {contact.status === 'active'
                              ? '有効'
                              : contact.status === 'pending'
                              ? '保留'
                              : '無効'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </dd>
                </div>
              </dl>

              {selectedPartner.status === 'pending' && (
                <div className="mt-6 flex gap-2">
                  <button
                    onClick={() => handleApprove(selectedPartner.id, true)}
                    className="flex-1 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                  >
                    承認
                  </button>
                  <button
                    onClick={() => handleApprove(selectedPartner.id, false)}
                    className="flex-1 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                  >
                    却下
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="px-4 py-8 text-center text-gray-500">
              取引先を選択してください
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
