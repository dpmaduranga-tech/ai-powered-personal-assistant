import React, { useState } from 'react';
import { useTask } from '../../contexts/TaskContext';
import { UserTaskStatus } from '../../types/task';
import type { UserTask, TaskCategory } from '../../types/task';
import TaskCard from './TaskCard';

interface TaskBoardProps {
  tasks: UserTask[];
  categories: TaskCategory[];
  onEditTask: (taskId: string) => void;
}

const columns = [
  { status: UserTaskStatus.Todo,       title: 'To Do',       accent: 'border-slate-600',    dot: 'bg-slate-400',   badge: 'bg-slate-800 text-slate-300' },
  { status: UserTaskStatus.InProgress, title: 'In Progress', accent: 'border-blue-500/50',  dot: 'bg-blue-400',    badge: 'bg-blue-500/10 text-blue-300' },
  { status: UserTaskStatus.Review,     title: 'Review',      accent: 'border-amber-500/50', dot: 'bg-amber-400',   badge: 'bg-amber-500/10 text-amber-300' },
  { status: UserTaskStatus.Done,       title: 'Done',        accent: 'border-emerald-500/50', dot: 'bg-emerald-400', badge: 'bg-emerald-500/10 text-emerald-300' },
];

const TaskBoard: React.FC<TaskBoardProps> = ({ tasks, categories, onEditTask }) => {
  const { updateTaskStatus, deleteTask } = useTask();
  const [draggedTask, setDraggedTask] = useState<UserTask | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<UserTaskStatus | null>(null);

  const getTasksForColumn = (status: UserTaskStatus) =>
    tasks
      .filter(t => t.status === status)
      .sort((a, b) => {
        if (a.priority !== b.priority) return b.priority - a.priority;
        if (a.dueDate && b.dueDate) return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        return new Date(b.createdUtc).getTime() - new Date(a.createdUtc).getTime();
      });

  const handleDragStart = (e: React.DragEvent, task: UserTask) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, status: UserTaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(status);
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: UserTaskStatus) => {
    e.preventDefault();
    setDragOverColumn(null);
    if (draggedTask && draggedTask.status !== targetStatus) {
      try { await updateTaskStatus(draggedTask.id, targetStatus); } catch {}
    }
    setDraggedTask(null);
  };

  const handleDragLeave = () => setDragOverColumn(null);

  return (
    <div className="grid grid-cols-4 gap-4 h-full min-h-0">
      {columns.map(col => {
        const colTasks = getTasksForColumn(col.status);
        const isDropTarget = dragOverColumn === col.status;
        return (
          <div
            key={col.status}
            className={`flex flex-col rounded-2xl border transition-all duration-200 ${
              isDropTarget
                ? 'border-violet-500/40 bg-violet-500/5 shadow-lg shadow-violet-900/20'
                : 'border-slate-800 bg-slate-900/40'
            }`}
            onDragOver={e => handleDragOver(e, col.status)}
            onDrop={e => handleDrop(e, col.status)}
            onDragLeave={handleDragLeave}
          >
            {/* Column header */}
            <div className={`flex items-center justify-between px-4 py-3 border-b ${isDropTarget ? 'border-violet-500/20' : 'border-slate-800'}`}>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${col.dot}`} />
                <h3 className="font-semibold text-slate-200 text-sm">{col.title}</h3>
              </div>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.badge}`}>
                {colTasks.length}
              </span>
            </div>

            {/* Cards */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {colTasks.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  category={categories.find(c => c.id === task.categoryId)}
                  onEdit={() => onEditTask(task.id)}
                  onDelete={async () => { try { await deleteTask(task.id); } catch {} }}
                  onDragStart={e => handleDragStart(e, task)}
                  isDragging={draggedTask?.id === task.id}
                />
              ))}

              {colTasks.length === 0 && (
                <div className={`flex flex-col items-center justify-center py-10 text-center transition-all ${isDropTarget ? 'opacity-100' : 'opacity-40'}`}>
                  <svg className="w-8 h-8 text-slate-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <p className="text-slate-600 text-xs">
                    {isDropTarget ? 'Drop here' : 'No tasks'}
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TaskBoard;
