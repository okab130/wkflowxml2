import { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';

const initialNodes = [
  {
    id: 'node_start',
    type: 'input',
    data: { label: '開始' },
    position: { x: 250, y: 0 },
    style: { background: '#4ade80', color: 'white', fontWeight: 'bold' },
  },
];

const initialEdges = [];

function WorkflowEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [workflowName, setWorkflowName] = useState('新しいワークフロー');
  const [workflowDescription, setWorkflowDescription] = useState('');
  const [formDefinitionId, setFormDefinitionId] = useState('');
  const [forms, setForms] = useState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [nodeIdCounter, setNodeIdCounter] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchForms();
    if (id) {
      loadWorkflow(id);
    }
  }, [id]);

  const fetchForms = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/forms');
      const data = await response.json();
      setForms(data);
    } catch (error) {
      console.error('Error fetching forms:', error);
    }
  };

  const loadWorkflow = async (workflowId) => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:3001/api/workflows/${workflowId}`);
      const workflow = await response.json();

      setWorkflowName(workflow.name);
      setWorkflowDescription(workflow.description || '');
      setFormDefinitionId(workflow.form_definition_id || '');

      if (workflow.definition_json) {
        const definition = workflow.definition_json;
        
        if (definition.nodes) {
          const loadedNodes = definition.nodes.map((node) => ({
            ...node,
            style: getNodeStyle(node.type, node.data),
          }));
          setNodes(loadedNodes);
        }

        if (definition.edges) {
          const loadedEdges = definition.edges.map((edge) => ({
            ...edge,
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { stroke: '#6366f1', strokeWidth: 2 },
          }));
          setEdges(loadedEdges);
        }
      }
    } catch (error) {
      console.error('Error loading workflow:', error);
      alert('ワークフローの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const getNodeStyle = (type, data) => {
    if (type === 'input') {
      return { background: '#4ade80', color: 'white', fontWeight: 'bold' };
    } else if (type === 'output') {
      return { background: '#ef4444', color: 'white', fontWeight: 'bold' };
    } else if (data.conditionType) {
      return { background: '#fbbf24', color: 'white', fontWeight: 'bold' };
    } else {
      return { background: '#60a5fa', color: 'white', fontWeight: 'bold' };
    }
  };

  const onConnect = useCallback(
    (params) => {
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { stroke: '#6366f1', strokeWidth: 2 },
          },
          eds
        )
      );
    },
    [setEdges]
  );

  const onNodeClick = useCallback((event, node) => {
    setSelectedNode(node);
  }, []);

  const addNode = (type) => {
    const newNodeId = `node_${type}_${nodeIdCounter}`;
    setNodeIdCounter(nodeIdCounter + 1);

    const nodeConfig = {
      id: newNodeId,
      position: { x: Math.random() * 400 + 100, y: Math.random() * 400 + 100 },
      data: { label: '' },
    };

    switch (type) {
      case 'start':
        nodeConfig.type = 'input';
        nodeConfig.data.label = '開始';
        nodeConfig.style = { background: '#4ade80', color: 'white', fontWeight: 'bold' };
        break;
      case 'task':
        nodeConfig.type = 'default';
        nodeConfig.data.label = '承認タスク';
        nodeConfig.data.taskType = 'approval';
        nodeConfig.data.assigneeRole = 'manager';
        nodeConfig.style = { background: '#60a5fa', color: 'white', fontWeight: 'bold' };
        break;
      case 'condition':
        nodeConfig.type = 'default';
        nodeConfig.data.label = '条件分岐';
        nodeConfig.data.conditionType = 'amount';
        nodeConfig.style = { background: '#fbbf24', color: 'white', fontWeight: 'bold' };
        break;
      case 'end':
        nodeConfig.type = 'output';
        nodeConfig.data.label = '完了';
        nodeConfig.style = { background: '#ef4444', color: 'white', fontWeight: 'bold' };
        break;
    }

    setNodes((nds) => [...nds, nodeConfig]);
  };

  const deleteNode = () => {
    if (selectedNode) {
      setNodes((nds) => nds.filter((node) => node.id !== selectedNode.id));
      setEdges((eds) =>
        eds.filter((edge) => edge.source !== selectedNode.id && edge.target !== selectedNode.id)
      );
      setSelectedNode(null);
    }
  };

  const updateNodeData = (field, value) => {
    if (!selectedNode) return;

    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === selectedNode.id) {
          return {
            ...node,
            data: {
              ...node.data,
              [field]: value,
            },
          };
        }
        return node;
      })
    );

    setSelectedNode({
      ...selectedNode,
      data: {
        ...selectedNode.data,
        [field]: value,
      },
    });
  };

  const saveWorkflow = async () => {
    const workflowData = {
      name: workflowName,
      description: workflowDescription,
      form_definition_id: formDefinitionId || null,
      definition_json: {
        nodes: nodes.map((node) => ({
          id: node.id,
          type: node.type,
          position: node.position,
          data: node.data,
        })),
        edges: edges.map((edge) => ({
          id: edge.id,
          source: edge.source,
          target: edge.target,
        })),
      },
      status: 'active',
    };

    try {
      const url = id 
        ? `http://localhost:3001/api/workflows/${id}`
        : 'http://localhost:3001/api/workflows';
      const method = id ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(workflowData),
      });

      if (response.ok) {
        const savedWorkflow = await response.json();
        alert('ワークフローを保存しました！');
        if (!id) {
          navigate(`/workflow-editor/${savedWorkflow.id}`);
        }
      } else {
        alert('保存に失敗しました');
      }
    } catch (error) {
      console.error('Error saving workflow:', error);
      alert('保存中にエラーが発生しました');
    }
  };

  return (
    <div className="h-screen flex flex-col">
      {loading && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-4 rounded">読み込み中...</div>
        </div>
      )}
      {/* ヘッダー */}
      <div className="bg-white shadow px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold text-gray-800">ワークフローエディタ</h2>
          <input
            type="text"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            className="border rounded px-3 py-1 text-sm"
            placeholder="ワークフロー名"
          />
          <input
            type="text"
            value={workflowDescription}
            onChange={(e) => setWorkflowDescription(e.target.value)}
            className="border rounded px-3 py-1 text-sm w-64"
            placeholder="説明"
          />
          <select
            value={formDefinitionId}
            onChange={(e) => setFormDefinitionId(e.target.value)}
            className="border rounded px-3 py-1 text-sm"
          >
            <option value="">フォーム選択（任意）</option>
            {forms.map((form) => (
              <option key={form.form_id} value={form.form_id}>
                {form.name}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={saveWorkflow}
          className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
        >
          保存
        </button>
      </div>

      <div className="flex-1 flex">
        {/* ツールバー */}
        <div className="w-48 bg-gray-50 border-r p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">ノード追加</h3>
          <div className="space-y-2">
            <button
              onClick={() => addNode('start')}
              className="w-full bg-green-500 text-white px-3 py-2 rounded text-sm hover:bg-green-600"
            >
              開始
            </button>
            <button
              onClick={() => addNode('task')}
              className="w-full bg-blue-500 text-white px-3 py-2 rounded text-sm hover:bg-blue-600"
            >
              承認タスク
            </button>
            <button
              onClick={() => addNode('condition')}
              className="w-full bg-yellow-500 text-white px-3 py-2 rounded text-sm hover:bg-yellow-600"
            >
              条件分岐
            </button>
            <button
              onClick={() => addNode('end')}
              className="w-full bg-red-500 text-white px-3 py-2 rounded text-sm hover:bg-red-600"
            >
              完了
            </button>
          </div>
        </div>

        {/* React Flowキャンバス */}
        <div className="flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            fitView
          >
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>

        {/* プロパティパネル */}
        <div className="w-64 bg-gray-50 border-l p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">プロパティ</h3>
          {selectedNode ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-600 mb-1">ノードID</label>
                <div className="text-sm text-gray-800">{selectedNode.id}</div>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">ラベル</label>
                <input
                  type="text"
                  value={selectedNode.data.label || ''}
                  onChange={(e) => updateNodeData('label', e.target.value)}
                  className="w-full border rounded px-2 py-1 text-sm"
                />
              </div>

              {selectedNode.data.taskType && (
                <>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">タスクタイプ</label>
                    <select
                      value={selectedNode.data.taskType || 'approval'}
                      onChange={(e) => updateNodeData('taskType', e.target.value)}
                      className="w-full border rounded px-2 py-1 text-sm"
                    >
                      <option value="approval">承認</option>
                      <option value="review">レビュー</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">承認者ロール</label>
                    <select
                      value={selectedNode.data.assigneeRole || 'manager'}
                      onChange={(e) => updateNodeData('assigneeRole', e.target.value)}
                      className="w-full border rounded px-2 py-1 text-sm"
                    >
                      <option value="user">一般ユーザー</option>
                      <option value="manager">課長</option>
                      <option value="director">部長</option>
                      <option value="executive">役員</option>
                    </select>
                  </div>
                </>
              )}

              {selectedNode.data.conditionType && (
                <div>
                  <label className="block text-xs text-gray-600 mb-1">条件タイプ</label>
                  <select
                    value={selectedNode.data.conditionType || 'amount'}
                    onChange={(e) => updateNodeData('conditionType', e.target.value)}
                    className="w-full border rounded px-2 py-1 text-sm"
                  >
                    <option value="amount">金額</option>
                    <option value="department">部署</option>
                    <option value="custom">カスタム</option>
                  </select>
                </div>
              )}

              <button
                onClick={deleteNode}
                className="w-full bg-red-600 text-white px-3 py-2 rounded text-sm hover:bg-red-700"
              >
                ノード削除
              </button>
            </div>
          ) : (
            <p className="text-sm text-gray-500">ノードを選択してください</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default WorkflowEditorPage;
