import { useState, useEffect } from 'react';

export default function DynamicFormRenderer({ formDefinition, initialValues = {}, mode = 'edit', onSubmit }) {
  const [formValues, setFormValues] = useState(initialValues);
  const [errors, setErrors] = useState({});

  const handleFieldChange = (fieldId, value) => {
    setFormValues(prev => ({
      ...prev,
      [fieldId]: value
    }));
    
    // エラークリア
    if (errors[fieldId]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldId];
        return newErrors;
      });
    }
  };

  const handleTableChange = (fieldId, rowIndex, columnId, value) => {
    const currentTable = formValues[fieldId] || [];
    const newTable = [...currentTable];
    
    if (!newTable[rowIndex]) {
      newTable[rowIndex] = {};
    }
    
    newTable[rowIndex][columnId] = value;
    handleFieldChange(fieldId, newTable);
  };

  const addTableRow = (fieldId) => {
    const currentTable = formValues[fieldId] || [];
    handleFieldChange(fieldId, [...currentTable, {}]);
  };

  const removeTableRow = (fieldId, rowIndex) => {
    const currentTable = formValues[fieldId] || [];
    const newTable = currentTable.filter((_, index) => index !== rowIndex);
    handleFieldChange(fieldId, newTable);
  };

  const validate = () => {
    const newErrors = {};
    
    formDefinition.fields?.forEach(field => {
      if (field.required && !formValues[field.id]) {
        newErrors[field.id] = `${field.label}は必須です`;
      }
      
      if (field.type === 'number' && formValues[field.id] !== undefined) {
        const value = Number(formValues[field.id]);
        if (field.min !== undefined && value < field.min) {
          newErrors[field.id] = `${field.label}は${field.min}以上である必要があります`;
        }
        if (field.max !== undefined && value > field.max) {
          newErrors[field.id] = `${field.label}は${field.max}以下である必要があります`;
        }
      }
    });
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (mode === 'view') return;
    
    if (validate()) {
      onSubmit?.(formValues);
    }
  };

  const renderField = (field) => {
    const value = formValues[field.id] || '';
    const isReadOnly = mode === 'view';
    const hasError = errors[field.id];

    const baseInputClass = `mt-1 block w-full rounded-md border ${
      isReadOnly ? 'border-gray-300 bg-gray-100' : 'border-gray-300'
    } shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 ${
      hasError ? 'border-red-500' : ''
    }`;

    switch (field.type) {
      case 'text':
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              type="text"
              value={value}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
              placeholder={field.placeholder}
              disabled={isReadOnly}
              className={baseInputClass}
            />
            {hasError && <p className="mt-1 text-sm text-red-500">{hasError}</p>}
          </div>
        );

      case 'number':
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              type="number"
              value={value}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
              min={field.min}
              max={field.max}
              disabled={isReadOnly}
              className={baseInputClass}
            />
            {hasError && <p className="mt-1 text-sm text-red-500">{hasError}</p>}
          </div>
        );

      case 'date':
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              type="date"
              value={value}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
              disabled={isReadOnly}
              className={baseInputClass}
            />
            {hasError && <p className="mt-1 text-sm text-red-500">{hasError}</p>}
          </div>
        );

      case 'datetime':
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              type="datetime-local"
              value={value}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
              disabled={isReadOnly}
              className={baseInputClass}
            />
            {hasError && <p className="mt-1 text-sm text-red-500">{hasError}</p>}
          </div>
        );

      case 'select':
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <select
              value={value}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
              disabled={isReadOnly}
              className={baseInputClass}
            >
              <option value="">選択してください</option>
              {field.options?.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {hasError && <p className="mt-1 text-sm text-red-500">{hasError}</p>}
          </div>
        );

      case 'textarea':
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <textarea
              value={value}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
              rows={field.rows || 3}
              disabled={isReadOnly}
              className={baseInputClass}
            />
            {hasError && <p className="mt-1 text-sm text-red-500">{hasError}</p>}
          </div>
        );

      case 'table':
        const tableData = formValues[field.id] || [];
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {field.label}
            </label>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-300 border">
                <thead className="bg-gray-50">
                  <tr>
                    {field.columns?.map(col => (
                      <th key={col.id} className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        {col.label}
                      </th>
                    ))}
                    {!isReadOnly && <th className="px-3 py-2 w-16"></th>}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tableData.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {field.columns?.map(col => (
                        <td key={col.id} className="px-3 py-2">
                          <input
                            type={col.type === 'number' ? 'number' : 'text'}
                            value={row[col.id] || ''}
                            onChange={(e) => handleTableChange(field.id, rowIndex, col.id, e.target.value)}
                            disabled={isReadOnly}
                            className="w-full px-2 py-1 border rounded text-sm"
                          />
                        </td>
                      ))}
                      {!isReadOnly && (
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => removeTableRow(field.id, rowIndex)}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            削除
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => addTableRow(field.id)}
                className="mt-2 inline-flex items-center px-3 py-1 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                + 行を追加
              </button>
            )}
          </div>
        );

      case 'file':
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
            </label>
            {isReadOnly ? (
              <div className="mt-1 text-sm text-gray-500">
                {value ? `ファイル添付済み` : 'ファイルなし'}
              </div>
            ) : (
              <input
                type="file"
                accept={field.accept}
                multiple={field.multiple}
                onChange={(e) => {
                  const files = Array.from(e.target.files);
                  handleFieldChange(field.id, files);
                }}
                className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              />
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">{formDefinition.name}</h2>
        {formDefinition.fields?.map(field => renderField(field))}
      </div>
      
      {mode === 'edit' && (
        <div className="flex justify-end space-x-3">
          <button
            type="submit"
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            申請する
          </button>
        </div>
      )}
    </form>
  );
}
