import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { workflowAPI } from '../services/api';
import DynamicFormRenderer from '../components/DynamicFormRenderer';

export default function ApplicationPage() {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState(null);
  const [formDefinition, setFormDefinition] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentUser] = useState({ id: 1, name: '山田太郎' }); // 仮のユーザー

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    try {
      const response = await workflowAPI.getWorkflows();
      const activeWorkflows = response.data.filter(w => w.status === 'active');
      setWorkflows(activeWorkflows);
    } catch (error) {
      console.error('Failed to load workflows:', error);
      alert('ワークフローの読み込みに失敗しました');
    }
  };

  const handleWorkflowSelect = async (workflowId) => {
    try {
      setLoading(true);
      const response = await workflowAPI.getWorkflow(workflowId);
      const workflow = response.data;
      setSelectedWorkflow(workflow);

      // フォーム定義を取得
      if (workflow.form_definition_id) {
        const formResponse = await workflowAPI.getForm(workflow.form_definition_id);
        setFormDefinition(formResponse.data.schema_json);
      } else {
        // 後方互換性：古い方式（applicationノードから取得）
        const appNode = workflow.definition_json.nodes.find(n => n.type === 'application');
        if (appNode && appNode.data.form_id) {
          const formResponse = await workflowAPI.getForm(appNode.data.form_id);
          setFormDefinition(formResponse.data.schema_json);
        } else {
          alert('このワークフローにはフォームが設定されていません');
        }
      }
    } catch (error) {
      console.error('Failed to load workflow details:', error);
      alert('フォームが見つかりません');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (formValues) => {
    try {
      setLoading(true);
      
      const instanceData = {
        workflow_id: selectedWorkflow.id,
        applicant_id: currentUser.id,
        form_values: formValues,
        form_schema: formDefinition
      };

      await workflowAPI.createInstance(instanceData);
      
      alert('申請が完了しました');
      navigate('/my-applications');
    } catch (error) {
      console.error('Failed to submit application:', error);
      alert('申請に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">新規申請</h1>
          <p className="mt-2 text-sm text-gray-600">申請するワークフローを選択してください</p>
        </div>

        {!selectedWorkflow ? (
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">利用可能なワークフロー</h2>
            </div>
            <ul className="divide-y divide-gray-200">
              {workflows.map(workflow => (
                <li key={workflow.id}>
                  <button
                    onClick={() => handleWorkflowSelect(workflow.id)}
                    className="w-full px-6 py-4 hover:bg-gray-50 text-left transition"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">{workflow.name}</h3>
                        <p className="mt-1 text-sm text-gray-500">{workflow.description}</p>
                      </div>
                      <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            {workflows.length === 0 && (
              <div className="px-6 py-8 text-center text-gray-500">
                利用可能なワークフローがありません
              </div>
            )}
          </div>
        ) : (
          <div>
            <button
              onClick={() => setSelectedWorkflow(null)}
              className="mb-4 text-sm text-indigo-600 hover:text-indigo-800 flex items-center"
            >
              <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              ワークフロー選択に戻る
            </button>

            {loading ? (
              <div className="bg-white shadow rounded-lg p-6 text-center">
                <p className="text-gray-500">読み込み中...</p>
              </div>
            ) : formDefinition ? (
              <DynamicFormRenderer
                formDefinition={formDefinition}
                mode="edit"
                onSubmit={handleSubmit}
              />
            ) : (
              <div className="bg-white shadow rounded-lg p-6 text-center">
                <p className="text-gray-500">フォームが見つかりません</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
