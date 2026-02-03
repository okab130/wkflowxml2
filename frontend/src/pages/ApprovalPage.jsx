import { useState, useEffect } from 'react';
import { workflowAPI } from '../services/api';
import DynamicFormRenderer from '../components/DynamicFormRenderer';
import { useAuth } from '../contexts/AuthContext';

export default function ApprovalPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [instanceDetail, setInstanceDetail] = useState(null);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const response = await workflowAPI.getTasks({ status: 'pending' });
      setTasks(response.data);
    } catch (error) {
      console.error('Failed to load tasks:', error);
      alert('タスクの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleTaskSelect = async (task) => {
    try {
      setLoading(true);
      setSelectedTask(task);
      
      const response = await workflowAPI.getInstance(task.instance_id);
      setInstanceDetail(response.data);
    } catch (error) {
      console.error('Failed to load instance detail:', error);
      alert('詳細の読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!window.confirm('この申請を承認しますか？')) {
      return;
    }

    try {
      setLoading(true);
      await workflowAPI.approveTask(selectedTask.id, {
        comments: comment || '承認しました'
      });
      
      alert('承認が完了しました');
      setSelectedTask(null);
      setInstanceDetail(null);
      setComment('');
      loadTasks();
    } catch (error) {
      console.error('Failed to approve:', error);
      alert('承認に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!comment.trim()) {
      alert('却下理由を入力してください');
      return;
    }

    if (!window.confirm('この申請を却下しますか？')) {
      return;
    }

    try {
      setLoading(true);
      await workflowAPI.rejectTask(selectedTask.id, {
        comments: comment
      });
      
      alert('却下が完了しました');
      setSelectedTask(null);
      setInstanceDetail(null);
      setComment('');
      loadTasks();
    } catch (error) {
      console.error('Failed to reject:', error);
      alert('却下に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('ja-JP');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">承認タスク</h1>
          <p className="mt-2 text-sm text-gray-600">
            ログイン: {currentUser.name} ({currentUser.role})
          </p>
        </div>

        {!selectedTask ? (
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">未承認タスク</h2>
              <span className="px-3 py-1 text-sm font-medium text-white bg-red-500 rounded-full">
                {tasks.length}件
              </span>
            </div>
            
            {loading ? (
              <div className="px-6 py-8 text-center text-gray-500">
                読み込み中...
              </div>
            ) : (
              <ul className="divide-y divide-gray-200">
                {tasks.map(task => (
                  <li key={task.id}>
                    <button
                      onClick={() => handleTaskSelect(task)}
                      className="w-full px-6 py-4 hover:bg-gray-50 text-left transition"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              未承認
                            </span>
                            <h3 className="ml-3 text-lg font-medium text-gray-900">
                              {task.workflow_name}
                            </h3>
                          </div>
                          <div className="mt-2 flex items-center text-sm text-gray-500">
                            <span>申請者: {task.applicant_name}</span>
                            <span className="mx-2">|</span>
                            <span>申請日: {formatDate(task.created_at)}</span>
                          </div>
                        </div>
                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            
            {!loading && tasks.length === 0 && (
              <div className="px-6 py-8 text-center text-gray-500">
                未承認のタスクはありません
              </div>
            )}
          </div>
        ) : (
          <div>
            <button
              onClick={() => {
                setSelectedTask(null);
                setInstanceDetail(null);
                setComment('');
              }}
              className="mb-4 text-sm text-indigo-600 hover:text-indigo-800 flex items-center"
            >
              <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              タスク一覧に戻る
            </button>

            {loading || !instanceDetail ? (
              <div className="bg-white shadow rounded-lg p-6 text-center">
                <p className="text-gray-500">読み込み中...</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* 申請内容 */}
                <div className="bg-white shadow rounded-lg p-6">
                  <h2 className="text-xl font-semibold mb-4">申請内容</h2>
                  <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                    <div>
                      <span className="text-gray-500">申請者:</span>
                      <span className="ml-2 font-medium">{instanceDetail.applicant_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">部署:</span>
                      <span className="ml-2 font-medium">{instanceDetail.applicant_department}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">申請日:</span>
                      <span className="ml-2 font-medium">{formatDate(instanceDetail.created_at)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">ステータス:</span>
                      <span className="ml-2 font-medium">{instanceDetail.status}</span>
                    </div>
                  </div>
                </div>

                {/* フォームデータ */}
                {instanceDetail.form_data && (
                  <DynamicFormRenderer
                    formDefinition={instanceDetail.form_data.form_schema}
                    initialValues={instanceDetail.form_data.form_values}
                    mode="view"
                  />
                )}

                {/* 承認履歴 */}
                {instanceDetail.history && instanceDetail.history.length > 0 && (
                  <div className="bg-white shadow rounded-lg p-6">
                    <h2 className="text-xl font-semibold mb-4">承認履歴</h2>
                    <div className="flow-root">
                      <ul className="-mb-8">
                        {instanceDetail.history.map((item, idx) => (
                          <li key={item.id}>
                            <div className="relative pb-8">
                              {idx !== instanceDetail.history.length - 1 && (
                                <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" />
                              )}
                              <div className="relative flex space-x-3">
                                <div>
                                  <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                                    item.action === 'submit' ? 'bg-blue-500' :
                                    item.action === 'approve' ? 'bg-green-500' :
                                    item.action === 'reject' ? 'bg-red-500' :
                                    'bg-gray-500'
                                  }`}>
                                    <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                  </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div>
                                    <p className="text-sm text-gray-900">
                                      <span className="font-medium">{item.user_name}</span>
                                      <span className="ml-2 text-gray-500">
                                        {item.action === 'submit' ? '申請' :
                                         item.action === 'approve' ? '承認' :
                                         item.action === 'reject' ? '却下' :
                                         item.action}
                                      </span>
                                    </p>
                                    <p className="mt-0.5 text-xs text-gray-500">
                                      {formatDate(item.created_at)}
                                    </p>
                                  </div>
                                  {item.comment && (
                                    <div className="mt-2 text-sm text-gray-700 bg-gray-50 rounded p-2">
                                      {item.comment}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* 承認アクション */}
                <div className="bg-white shadow rounded-lg p-6">
                  <h2 className="text-xl font-semibold mb-4">承認アクション</h2>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      コメント
                    </label>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      rows={3}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      placeholder="承認/却下のコメントを入力してください"
                    />
                  </div>
                  <div className="flex justify-end space-x-3">
                    <button
                      onClick={handleReject}
                      disabled={loading}
                      className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                    >
                      却下
                    </button>
                    <button
                      onClick={handleApprove}
                      disabled={loading}
                      className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                    >
                      承認
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
