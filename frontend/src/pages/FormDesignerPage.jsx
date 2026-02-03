import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

function FormDesignerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [fields, setFields] = useState([]);
  const [selectedFieldIndex, setSelectedFieldIndex] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) {
      loadForm(id);
    }
  }, [id]);

  const loadForm = async (formDefId) => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:3001/api/forms/${formDefId}`);
      const form = await response.json();

      setFormId(form.form_id);
      setFormName(form.name);
      setFormDescription(form.description || '');
      
      if (form.schema_json && form.schema_json.fields) {
        // selectフィールドのoptionsを文字列配列に変換して表示
        const processedFields = form.schema_json.fields.map(field => {
          if (field.type === 'select' && Array.isArray(field.options)) {
            return {
              ...field,
              options: field.options.map(opt => 
                typeof opt === 'object' ? opt.label || opt.value : opt
              )
            };
          }
          return field;
        });
        setFields(processedFields);
      }
    } catch (error) {
      console.error('Error loading form:', error);
      alert('フォーム定義の読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const addField = (type) => {
    const newField = {
      id: `field_${Date.now()}`,
      type,
      label: '新しいフィールド',
      required: false,
    };

    if (type === 'select') {
      newField.options = ['オプション1', 'オプション2'];
    } else if (type === 'table') {
      newField.columns = [
        { id: 'col1', label: 'カラム1', type: 'text' },
        { id: 'col2', label: 'カラム2', type: 'text' },
      ];
    }

    setFields([...fields, newField]);
    setSelectedFieldIndex(fields.length);
  };

  const deleteField = (index) => {
    if (confirm('このフィールドを削除しますか？')) {
      const newFields = fields.filter((_, i) => i !== index);
      setFields(newFields);
      setSelectedFieldIndex(null);
    }
  };

  const updateField = (index, property, value) => {
    const newFields = [...fields];
    newFields[index] = {
      ...newFields[index],
      [property]: value,
    };
    setFields(newFields);
  };

  const moveField = (index, direction) => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === fields.length - 1)
    ) {
      return;
    }

    const newFields = [...fields];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newFields[index], newFields[targetIndex]] = [newFields[targetIndex], newFields[index]];
    setFields(newFields);
    setSelectedFieldIndex(targetIndex);
  };

  const saveForm = async () => {
    if (!formId || !formName) {
      alert('フォームIDと名前は必須です');
      return;
    }

    // selectフィールドのoptionsをvalue/label形式に変換（空行を除外）
    const processedFields = fields.map(field => {
      if (field.type === 'select' && Array.isArray(field.options)) {
        return {
          ...field,
          options: field.options
            .filter(opt => opt && opt.trim()) // 空行を除外
            .map(opt => 
              typeof opt === 'string' ? { value: opt.trim(), label: opt.trim() } : opt
            )
        };
      }
      return field;
    });

    const formData = {
      form_id: formId,
      name: formName,
      description: formDescription,
      schema_json: {
        form_id: formId,
        name: formName,
        description: formDescription,
        fields: processedFields,
      },
    };

    try {
      const url = id
        ? `http://localhost:3001/api/forms/${id}`
        : 'http://localhost:3001/api/forms';
      const method = id ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const savedForm = await response.json();
        alert('フォーム定義を保存しました！');
        if (!id) {
          navigate(`/form-designer/${savedForm.form_id}`);
        }
      } else {
        alert('保存に失敗しました');
      }
    } catch (error) {
      console.error('Error saving form:', error);
      alert('保存中にエラーが発生しました');
    }
  };

  const selectedField = selectedFieldIndex !== null ? fields[selectedFieldIndex] : null;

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
          <h2 className="text-xl font-bold text-gray-800">フォームデザイナー</h2>
          <input
            type="text"
            value={formId}
            onChange={(e) => setFormId(e.target.value)}
            className="border rounded px-3 py-1 text-sm"
            placeholder="フォームID (例: purchase_form)"
            disabled={!!id}
          />
          <input
            type="text"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            className="border rounded px-3 py-1 text-sm w-48"
            placeholder="フォーム名"
          />
          <input
            type="text"
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
            className="border rounded px-3 py-1 text-sm w-64"
            placeholder="説明"
          />
        </div>
        <button
          onClick={saveForm}
          className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
        >
          保存
        </button>
      </div>

      <div className="flex-1 flex">
        {/* フィールドタイプパレット */}
        <div className="w-48 bg-gray-50 border-r p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">フィールド追加</h3>
          <div className="space-y-2">
            <button
              onClick={() => addField('text')}
              className="w-full bg-blue-500 text-white px-3 py-2 rounded text-sm hover:bg-blue-600"
            >
              テキスト
            </button>
            <button
              onClick={() => addField('number')}
              className="w-full bg-blue-500 text-white px-3 py-2 rounded text-sm hover:bg-blue-600"
            >
              数値
            </button>
            <button
              onClick={() => addField('date')}
              className="w-full bg-blue-500 text-white px-3 py-2 rounded text-sm hover:bg-blue-600"
            >
              日付
            </button>
            <button
              onClick={() => addField('datetime')}
              className="w-full bg-blue-500 text-white px-3 py-2 rounded text-sm hover:bg-blue-600"
            >
              日時
            </button>
            <button
              onClick={() => addField('textarea')}
              className="w-full bg-blue-500 text-white px-3 py-2 rounded text-sm hover:bg-blue-600"
            >
              テキストエリア
            </button>
            <button
              onClick={() => addField('select')}
              className="w-full bg-green-500 text-white px-3 py-2 rounded text-sm hover:bg-green-600"
            >
              セレクト
            </button>
            <button
              onClick={() => addField('table')}
              className="w-full bg-yellow-500 text-white px-3 py-2 rounded text-sm hover:bg-yellow-600"
            >
              テーブル
            </button>
            <button
              onClick={() => addField('file')}
              className="w-full bg-purple-500 text-white px-3 py-2 rounded text-sm hover:bg-purple-600"
            >
              ファイル
            </button>
          </div>
        </div>

        {/* フィールド一覧 */}
        <div className="flex-1 p-6 overflow-y-auto">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">フィールド一覧</h3>
          {fields.length === 0 ? (
            <div className="text-center text-gray-500 py-12">
              左のパレットからフィールドを追加してください
            </div>
          ) : (
            <div className="space-y-3">
              {fields.map((field, index) => (
                <div
                  key={index}
                  onClick={() => setSelectedFieldIndex(index)}
                  className={`border rounded p-4 cursor-pointer transition ${
                    selectedFieldIndex === index
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-300 bg-white hover:border-gray-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded font-mono">
                        {field.type}
                      </span>
                      <span className="font-medium text-gray-800">{field.label}</span>
                      {field.required && (
                        <span className="text-red-500 text-xs">必須</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          moveField(index, 'up');
                        }}
                        disabled={index === 0}
                        className="text-gray-500 hover:text-gray-700 disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          moveField(index, 'down');
                        }}
                        disabled={index === fields.length - 1}
                        className="text-gray-500 hover:text-gray-700 disabled:opacity-30"
                      >
                        ↓
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteField(index);
                        }}
                        className="text-red-500 hover:text-red-700 ml-2"
                      >
                        削除
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    ID: {field.id}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* プロパティパネル */}
        <div className="w-80 bg-gray-50 border-l p-4 overflow-y-auto">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">プロパティ</h3>
          {selectedField ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-600 mb-1">フィールドID</label>
                <input
                  type="text"
                  value={selectedField.id}
                  onChange={(e) => updateField(selectedFieldIndex, 'id', e.target.value)}
                  className="w-full border rounded px-2 py-1 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">ラベル</label>
                <input
                  type="text"
                  value={selectedField.label}
                  onChange={(e) => updateField(selectedFieldIndex, 'label', e.target.value)}
                  className="w-full border rounded px-2 py-1 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">タイプ</label>
                <div className="text-sm text-gray-800 bg-gray-200 px-2 py-1 rounded">
                  {selectedField.type}
                </div>
              </div>

              <div>
                <label className="flex items-center text-sm">
                  <input
                    type="checkbox"
                    checked={selectedField.required || false}
                    onChange={(e) =>
                      updateField(selectedFieldIndex, 'required', e.target.checked)
                    }
                    className="mr-2"
                  />
                  必須項目
                </label>
              </div>

              {selectedField.type === 'select' && (
                <div>
                  <label className="block text-xs text-gray-600 mb-1">オプション</label>
                  <textarea
                    value={(selectedField.options || []).join('\n')}
                    onChange={(e) =>
                      updateField(
                        selectedFieldIndex,
                        'options',
                        e.target.value.split('\n')
                      )
                    }
                    onKeyDown={(e) => {
                      // Enterキーでのフォーム送信を防ぐ
                      if (e.key === 'Enter') {
                        e.stopPropagation();
                      }
                    }}
                    className="w-full border rounded px-2 py-1 text-sm"
                    rows="5"
                    placeholder="1行に1つずつ入力"
                  />
                </div>
              )}

              {selectedField.type === 'table' && (
                <div>
                  <label className="block text-xs text-gray-600 mb-2">テーブルカラム</label>
                  {(selectedField.columns || []).map((col, colIndex) => (
                    <div key={colIndex} className="mb-2 p-2 border rounded bg-white">
                      <input
                        type="text"
                        value={col.label}
                        onChange={(e) => {
                          const newColumns = [...selectedField.columns];
                          newColumns[colIndex].label = e.target.value;
                          updateField(selectedFieldIndex, 'columns', newColumns);
                        }}
                        className="w-full border rounded px-2 py-1 text-xs mb-1"
                        placeholder="カラム名"
                      />
                      <select
                        value={col.type}
                        onChange={(e) => {
                          const newColumns = [...selectedField.columns];
                          newColumns[colIndex].type = e.target.value;
                          updateField(selectedFieldIndex, 'columns', newColumns);
                        }}
                        className="w-full border rounded px-2 py-1 text-xs"
                      >
                        <option value="text">テキスト</option>
                        <option value="number">数値</option>
                      </select>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const newColumns = [
                        ...(selectedField.columns || []),
                        { id: `col_${Date.now()}`, label: '新しいカラム', type: 'text' },
                      ];
                      updateField(selectedFieldIndex, 'columns', newColumns);
                    }}
                    className="w-full bg-green-500 text-white px-2 py-1 rounded text-xs hover:bg-green-600"
                  >
                    カラム追加
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">フィールドを選択してください</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default FormDesignerPage;
