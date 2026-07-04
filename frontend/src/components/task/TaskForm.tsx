import React, { useState, useEffect } from 'react';
import { useTask } from '../../contexts/TaskContext';
import { UserTaskStatus, TaskPriority } from '../../types/task';
import type { TaskCategory, CreateTaskRequest, UpdateTaskRequest } from '../../types/task';

interface TaskFormProps {
  taskId?: string | null;
  categories: TaskCategory[];
  onClose: () => void;
  onSave: () => void;
}

const labelCls = 'block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5';

const TaskForm: React.FC<TaskFormProps> = ({ taskId, categories, onClose, onSave }) => {
  const { createTask, updateTask, tasks } = useTask();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateTaskRequest>({
    title: '',
    description: '',
    status: UserTaskStatus.Todo,
    priority: TaskPriority.Medium,
    dueDate: '',
    estimatedMinutes: 0,
    categoryId: '',
    tags: '',
  });

  const isEditing = !!taskId;
  const currentTask = taskId ? tasks.find(t => t.id === taskId) : null;

  useEffect(() => {
    if (currentTask) {
      setFormData({
        title: currentTask.title,
        description: currentTask.description || '',
        status: currentTask.status,
        priority: currentTask.priority,
        dueDate: currentTask.dueDate ? new Date(currentTask.dueDate).toISOString().slice(0, 16) : '',
        estimatedMinutes: currentTask.estimatedMinutes,
        categoryId: currentTask.categoryId || '',
        tags: currentTask.tags || '',
      });
    }
  }, [currentTask]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      if (isEditing && taskId) {
        const update: UpdateTaskRequest = {
          title: formData.title,
          description: formData.description || undefined,
          status: formData.status,
          priority: formData.priority,
          dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : undefined,
          estimatedMinutes: formData.estimatedMinutes || undefined,
          categoryId: formData.categoryId || undefined,
          tags: formData.tags || undefined,
        };
        await updateTask(taskId, update);
      } else {
        const create: CreateTaskRequest = {
          title: formData.title,
          description: formData.description || undefined,
          status: formData.status,
          priority: formData.priority,
          dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : undefined,
          estimatedMinutes: formData.estimatedMinutes || undefined,
          categoryId: formData.categoryId || undefined,
          tags: formData.tags || undefined,
        };
        await createTask(create);
      }
      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save task');
    } finally {
      setIsLoading(false);
    }
  };

  const set = (field: keyof CreateTaskRequest, value: any) =>
    setFormData(prev => ({ ...prev, [field]: value }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
    >
      <div className="card-dark w-full max-w-lg shadow-2xl shadow-black/50">
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/20 flex items-center justify-center">
              <svg className="w-4 h-4 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="font-semibold text-white">{isEditing ? 'Edit Task' : 'Create New Task'}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Title */}
          <div>
            <label className={labelCls}>Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={e => set('title', e.target.value)}
              placeholder="Enter task title"
              className="input-dark"
            />
          </div>

          {/* Description */}
          <div>
            <label className={labelCls}>Description</label>
            <textarea
              value={formData.description}
              onChange={e => set('description', e.target.value)}
              rows={3}
              placeholder="Describe the task…"
              className="input-dark resize-none"
            />
          </div>

          {/* Status + Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Status</label>
              <select
                value={formData.status}
                onChange={e => set('status', parseInt(e.target.value))}
                className="select-dark"
              >
                <option value={UserTaskStatus.Todo}>To Do</option>
                <option value={UserTaskStatus.InProgress}>In Progress</option>
                <option value={UserTaskStatus.Review}>Review</option>
                <option value={UserTaskStatus.Done}>Done</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <select
                value={formData.priority}
                onChange={e => set('priority', parseInt(e.target.value))}
                className="select-dark"
              >
                <option value={TaskPriority.Low}>Low</option>
                <option value={TaskPriority.Medium}>Medium</option>
                <option value={TaskPriority.High}>High</option>
                <option value={TaskPriority.Urgent}>Urgent</option>
              </select>
            </div>
          </div>

          {/* Due date */}
          <div>
            <label className={labelCls}>Due Date</label>
            <input
              type="datetime-local"
              value={formData.dueDate}
              onChange={e => set('dueDate', e.target.value)}
              className="input-dark"
            />
          </div>

          {/* Est. time + Category */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Est. Time (minutes)</label>
              <input
                type="number"
                min="0"
                value={formData.estimatedMinutes}
                onChange={e => set('estimatedMinutes', parseInt(e.target.value) || 0)}
                placeholder="0"
                className="input-dark"
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select
                value={formData.categoryId}
                onChange={e => set('categoryId', e.target.value)}
                className="select-dark"
              >
                <option value="">No category</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className={labelCls}>Tags</label>
            <input
              type="text"
              value={formData.tags}
              onChange={e => set('tags', e.target.value)}
              placeholder="design, frontend, urgent (comma-separated)"
              className="input-dark"
            />
          </div>

          {error && (
            <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl text-sm">
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-800">
          <button type="button" onClick={onClose} className="btn-ghost text-sm">Cancel</button>
          <button
            type="submit"
            form=""
            onClick={handleSubmit as any}
            disabled={isLoading}
            className="btn-primary text-sm px-5"
          >
            {isLoading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving…
              </>
            ) : isEditing ? 'Update Task' : 'Create Task'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskForm;
