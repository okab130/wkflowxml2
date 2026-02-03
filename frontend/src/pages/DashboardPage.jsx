import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { workflowAPI } from '../services/api';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    myApplications: 0,
    pendingTasks: 0,
    completedThisMonth: 0
  });
  const [recentInstances, setRecentInstances] = useState([]);
  const [currentUser] = useState({ id: 1, name: '山田太郎' });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // マイ申請数
      const myAppsResponse = await workflowAPI.getInstances({ user_id: currentUser.id });
      const myApps = myAppsResponse.data;
      
      setStats({
        myApplications: myApps.length,
        pendingTasks: myApps.filter(i => i.status === 'in_progress').length,
        completedThisMonth: myApps.filter(i => i.status === 'completed').length
      });

      setRecentInstances(myApps.slice(0, 5));
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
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
    return new Date(dateString).toLocaleDateString('ja-JP');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">ダッシュボード</h1>
          <p className="mt-2 text-sm text-gray-600">ようこそ、{currentUser.name}さん</p>
        </div>

        {/* 統計カード */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      マイ申請
                    </dt>
                    <dd className="text-3xl font-semibold text-gray-900">
                      {stats.myApplications}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <Link to="/my-applications" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                すべて表示
              </Link>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      承認待ち
                    </dt>
                    <dd className="text-3xl font-semibold text-gray-900">
                      {stats.pendingTasks}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <span className="text-sm text-gray-500">進行中の申請</span>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      今月の完了
                    </dt>
                    <dd className="text-3xl font-semibold text-gray-900">
                      {stats.completedThisMonth}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <span className="text-sm text-gray-500">完了した申請</span>
            </div>
          </div>
        </div>

        {/* クイックアクション */}
        <div className="bg-white shadow rounded-lg mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">クイックアクション</h2>
          </div>
          <div className="px-6 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Link
                to="/application"
                className="relative rounded-lg border border-gray-300 bg-white px-6 py-5 shadow-sm flex items-center space-x-3 hover:border-gray-400 focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
              >
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                    <svg className="h-6 w-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <span className="absolute inset-0" />
                  <p className="text-sm font-medium text-gray-900">新規申請</p>
                  <p className="text-sm text-gray-500">ワークフローを開始</p>
                </div>
              </Link>

              <Link
                to="/approval"
                className="relative rounded-lg border border-gray-300 bg-white px-6 py-5 shadow-sm flex items-center space-x-3 hover:border-gray-400 focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
              >
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                    <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <span className="absolute inset-0" />
                  <p className="text-sm font-medium text-gray-900">承認タスク</p>
                  <p className="text-sm text-gray-500">承認待ちを確認</p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* 最近の申請 */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">最近の申請</h2>
          </div>
          <ul className="divide-y divide-gray-200">
            {recentInstances.map(instance => (
              <li key={instance.id} className="px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      {getStatusBadge(instance.status)}
                      <h3 className="text-sm font-medium text-gray-900">
                        {instance.workflow_name}
                      </h3>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      申請日: {formatDate(instance.created_at)}
                    </p>
                  </div>
                  <Link
                    to={`/instances/${instance.id}`}
                    className="ml-4 text-sm font-medium text-indigo-600 hover:text-indigo-500"
                  >
                    詳細
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          {recentInstances.length === 0 && (
            <div className="px-6 py-8 text-center text-gray-500">
              まだ申請がありません
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
