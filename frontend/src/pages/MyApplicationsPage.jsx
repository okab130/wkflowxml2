import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { workflowAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function MyApplicationsPage() {
  const { user } = useAuth();
  const [instances, setInstances] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadInstances();
  }, [filter]);

  const loadInstances = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filter !== 'all') {
        params.status = filter;
      }
      const response = await workflowAPI.getInstances(params);
      setInstances(response.data);
    } catch (error) {
      console.error('Failed to load instances:', error);
      alert('申請一覧の読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      'pending': { label: '申請済み', color: 'bg-yellow-100 text-yellow-800' },
      'in_progress': { label: '承認待ち', color: 'bg-blue-100 text-blue-800' },
      'completed': { label: '完了', color: 'bg-green-100 text-green-800' },
      'rejected': { label: '却下', color: 'bg-red-100 text-red-800' }
    };
    const badge = badges[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
        {badge.label}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('ja-JP');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">マイ申請</h1>
          <p className="mt-2 text-sm text-gray-600">あなたが申請したワークフロー一覧</p>
        </div>

        {/* フィルター */}
        <div className="mb-6 flex space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            すべて
          </button>
          <button
            onClick={() => setFilter('in_progress')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'in_progress'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            承認待ち
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'completed'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            完了
          </button>
          <button
            onClick={() => setFilter('rejected')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'rejected'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            却下
          </button>
        </div>

        {/* 申請一覧 */}
        <div className="bg-white shadow rounded-lg">
          {loading ? (
            <div className="px-6 py-8 text-center text-gray-500">
              読み込み中...
            </div>
          ) : (
            <>
              <ul className="divide-y divide-gray-200">
                {instances.map(instance => (
                  <li key={instance.id}>
                    <div className="px-6 py-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            {getStatusBadge(instance.status)}
                            <h3 className="text-lg font-medium text-gray-900">
                              {instance.workflow_name}
                            </h3>
                          </div>
                          <div className="mt-2 flex items-center text-sm text-gray-500">
                            <span>申請日: {formatDate(instance.created_at)}</span>
                            {instance.completed_at && (
                              <>
                                <span className="mx-2">|</span>
                                <span>完了日: {formatDate(instance.completed_at)}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <Link
                          to={`/instances/${instance.id}`}
                          className="ml-4 inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                        >
                          詳細を見る
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {instances.length === 0 && (
                <div className="px-6 py-8 text-center">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">申請がありません</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    新しい申請を作成してください
                  </p>
                  <div className="mt-6">
                    <Link
                      to="/application"
                      className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                      新規申請
                    </Link>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
