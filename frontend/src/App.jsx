import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import PartnerRegisterPage from './pages/PartnerRegisterPage';
import DashboardPage from './pages/DashboardPage';
import ApplicationPage from './pages/ApplicationPage';
import ApprovalPage from './pages/ApprovalPage';
import MyApplicationsPage from './pages/MyApplicationsPage';
import WorkflowEditorPage from './pages/WorkflowEditorPage';
import WorkflowListPage from './pages/WorkflowListPage';
import FormDesignerPage from './pages/FormDesignerPage';
import FormListPage from './pages/FormListPage';
import UserManagementPage from './pages/UserManagementPage';
import PartnerManagementPage from './pages/PartnerManagementPage';
import ProfilePage from './pages/ProfilePage';

function AppContent() {
  const { user, logout } = useAuth();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register-partner" element={<PartnerRegisterPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ナビゲーションバー */}
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <h1 className="text-xl font-bold text-indigo-600">
                  ワークフロー承認システム
                </h1>
              </div>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                <Link
                  to="/"
                  className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                >
                  ダッシュボード
                </Link>
                <Link
                  to="/application"
                  className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                >
                  新規申請
                </Link>
                <Link
                  to="/my-applications"
                  className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                >
                  マイ申請
                </Link>
                <Link
                  to="/approval"
                  className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                >
                  承認タスク
                </Link>
                {user.user_type === 'admin' && (
                  <>
                    <Link
                      to="/workflows"
                      className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                    >
                      ワークフロー管理
                    </Link>
                    <Link
                      to="/forms"
                      className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                    >
                      フォーム管理
                    </Link>
                    <Link
                      to="/users"
                      className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                    >
                      ユーザー管理
                    </Link>
                    <Link
                      to="/partners"
                      className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                    >
                      取引先管理
                    </Link>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link
                to="/profile"
                className="text-sm text-gray-700 hover:text-gray-900"
              >
                {user.full_name}
              </Link>
              <span className="text-xs text-gray-500">
                {user.user_type === 'admin' ? '管理者' : user.user_type === 'internal' ? '社内' : '取引先'}
              </span>
              <button
                onClick={logout}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                ログアウト
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* メインコンテンツ */}
      <main>
        <Routes>
          <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/application" element={<ProtectedRoute><ApplicationPage /></ProtectedRoute>} />
          <Route path="/my-applications" element={<ProtectedRoute><MyApplicationsPage /></ProtectedRoute>} />
          <Route path="/approval" element={<ProtectedRoute><ApprovalPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/workflows" element={<ProtectedRoute requireAdmin><WorkflowListPage /></ProtectedRoute>} />
          <Route path="/workflow-editor" element={<ProtectedRoute requireAdmin><WorkflowEditorPage /></ProtectedRoute>} />
          <Route path="/workflow-editor/:id" element={<ProtectedRoute requireAdmin><WorkflowEditorPage /></ProtectedRoute>} />
          <Route path="/forms" element={<ProtectedRoute requireAdmin><FormListPage /></ProtectedRoute>} />
          <Route path="/form-designer" element={<ProtectedRoute requireAdmin><FormDesignerPage /></ProtectedRoute>} />
          <Route path="/form-designer/:id" element={<ProtectedRoute requireAdmin><FormDesignerPage /></ProtectedRoute>} />
          <Route path="/users" element={<ProtectedRoute requireAdmin><UserManagementPage /></ProtectedRoute>} />
          <Route path="/partners" element={<ProtectedRoute requireAdmin><PartnerManagementPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
