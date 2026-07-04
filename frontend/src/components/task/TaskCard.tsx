import React from 'react';
import { UserTaskStatus, TaskPriority } from '../../types/task';
import type { UserTask, TaskCategory } from '../../types/task';

interface TaskCardProps {
  task: UserTask;
  category?: TaskCategory;
  onEdit: () => void;
  onDelete?: () => void;
  onDragStart: (e: React.DragEvent) => void;
  isDragging: boolean;
}

const priorityConfig: Record<TaskPriority, { label: string; classes: string; dot: string }> = {
  [TaskPriority.Low]:    { label: 'Low',    classes: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', dot: 'bg-emerald-400' },
  [TaskPriority.Medium]: { label: 'Medium', classes: 'bg-amber-500/10 text-amber-400 border-amber-500/20',     dot: 'bg-amber-400' },
  [TaskPriority.High]:   { label: 'High',   classes: 'bg-orange-500/10 text-orange-400 border-orange-500/20', dot: 'bg-orange-400' },
  [TaskPriority.Urgent]: { label: 'Urgent', classes: 'bg-red-500/10 text-red-400 border-red-500/20',          dot: 'bg-red-400' },
};

const formatDuration = (minutes: number) => {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const TaskCard: React.FC<TaskCardProps> = ({ task, category, onEdit, onDelete, onDragStart, isDragging }) => {
  const priority = priorityConfig[task.priority] ?? priorityConfig[TaskPriority.Medium];
  const overdue = task.dueDate && task.status !== UserTaskStatus.Done && new Date(task.dueDate) < new Date();

  return (
    <div
      className={`bg-slate-900 border rounded-xl p-3.5 cursor-pointer transition-all duration-200 group select-none
        ${isDragging ? 'opacity-40 scale-95' : 'hover:border-violet-500/30 hover:shadow-lg hover:shadow-violet-900/20'}
        ${overdue ? 'border-red-500/30 bg-red-500/5' : 'border-slate-800'}`}
      draggable
      onDragStart={onDragStart}
      onClick={onEdit}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <h4 className="font-medium text-slate-100 text-sm leading-snug line-clamp-2 flex-1">
          {task.title}
        </h4>
        <div className="flex items-center gap-1 flex-shrink-0">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${priority.classes}`}>
            <div className={`w-1 h-1 rounded-full ${priority.dot}`} />
            {priority.label}
          </span>
          {onDelete && (
            <button
              onClick={e => { e.stopPropagation(); onDelete(); }}
              className="p-0.5 text-slate-600 hover:text-red-400 rounded opacity-0 group-hover:opacity-100 transition-all"
              title="Delete task"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2M4 7h16" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Description */}
      {task.description && (
        <p className="text-slate-500 text-xs leading-relaxed mb-2.5 line-clamp-2">{task.description}</p>
      )}

      {/* Category */}
      {category && (
        <div className="flex items-center gap-1.5 mb-2.5">
          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: category.color }} />
          <span className="text-xs text-slate-500">{category.name}</span>
        </div>
      )}

      {/* Tags */}
      {task.tags && (
        <div className="flex flex-wrap gap-1 mb-2.5">
          {task.tags.split(',').filter(Boolean).map((tag, i) => (
            <span key={i} className="px-1.5 py-0.5 bg-slate-800 text-slate-400 text-[11px] rounded-md border border-slate-700">
              {tag.trim()}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2.5 border-t border-slate-800 mt-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          {task.estimatedMinutes > 0 && (
            <span className="flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {formatDuration(task.estimatedMinutes)}
            </span>
          )}
          {task.dueDate && (
            <span className={`flex items-center gap-1 ${overdue ? 'text-red-400 font-medium' : 'text-slate-600'}`}>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {overdue ? 'Overdue' : formatDate(task.dueDate)}
            </span>
          )}
        </div>

        {task.isAIGenerated && (
          <span className="flex items-center gap-1 text-[10px] text-violet-400 bg-violet-500/10 border border-violet-500/20 rounded-full px-1.5 py-0.5 font-medium">
            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            AI
          </span>
        )}
      </div>
    </div>
  );
};

export default TaskCard;
