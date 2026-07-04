import React from 'react';
import { useTask } from '../../contexts/TaskContext';
import { UserTaskStatus } from '../../types/task';
import type { TaskCategory, TaskAnalytics } from '../../types/task';

interface TaskSidebarProps {
  activeView: 'board' | 'analytics' | 'ai-generator' | 'recycle-bin';
  onViewChange: (view: 'board' | 'analytics' | 'ai-generator' | 'recycle-bin') => void;
  onCreateTask: () => void;
  categories: TaskCategory[];
  analytics: TaskAnalytics | null;
}

const navItems = [
  {
    key: 'board' as const,
    label: 'Kanban Board',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
      </svg>
    ),
  },
  {
    key: 'analytics' as const,
    label: 'Analytics',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    key: 'ai-generator' as const,
    label: 'AI Generator',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    ),
  },
  {
    key: 'recycle-bin' as const,
    label: 'Recycle Bin',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2M4 7h16" />
      </svg>
    ),
  },
];

const TaskSidebar: React.FC<TaskSidebarProps> = ({ activeView, onViewChange, onCreateTask, analytics }) => {
  const { tasks } = useTask();

  const getStatusCount = (status: UserTaskStatus) => tasks.filter(t => t.status === status).length;
  const getOverdueCount = () => {
    const now = new Date();
    return tasks.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== UserTaskStatus.Done).length;
  };

  const statusConfig = [
    { status: UserTaskStatus.Todo, label: 'To Do', dot: 'bg-slate-500' },
    { status: UserTaskStatus.InProgress, label: 'In Progress', dot: 'bg-blue-400' },
    { status: UserTaskStatus.Review, label: 'Review', dot: 'bg-amber-400' },
    { status: UserTaskStatus.Done, label: 'Done', dot: 'bg-emerald-400' },
  ];

  return (
    <div className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col flex-shrink-0">
      {/* New Task button */}
      <div className="p-4 border-b border-slate-800">
        <button onClick={onCreateTask} className="btn-primary w-full text-sm py-2.5">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Task
        </button>
      </div>

      {/* Navigation */}
      <nav className="p-3 border-b border-slate-800">
        <p className="text-xs font-semibold text-slate-600 uppercase tracking-widest px-2 mb-2">Views</p>
        <div className="space-y-0.5">
          {navItems.map(item => (
            <button
              key={item.key}
              onClick={() => onViewChange(item.key)}
              className={`nav-item w-full ${activeView === item.key ? 'nav-item-active' : 'nav-item-inactive'}`}
            >
              {item.icon}
              {item.label}
              {item.key === 'ai-generator' && (
                <span className="ml-auto text-[10px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 rounded-full px-1.5 py-0.5">AI</span>
              )}
            </button>
          ))}
        </div>
      </nav>

      {/* Quick Stats */}
      <div className="flex-1 overflow-y-auto p-3">
        <p className="text-xs font-semibold text-slate-600 uppercase tracking-widest px-2 mb-3">Quick Stats</p>

        <div className="card-dark p-3 space-y-2.5 mb-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Total tasks</span>
            <span className="font-bold text-white">{tasks.length}</span>
          </div>
          {statusConfig.map(s => (
            <div key={s.status} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                <span className="text-slate-400">{s.label}</span>
              </div>
              <span className="text-white font-medium">{getStatusCount(s.status)}</span>
            </div>
          ))}
        </div>

        {getOverdueCount() > 0 && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center justify-between text-sm mb-3">
            <div className="flex items-center gap-2">
              <svg className="w-3.5 h-3.5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span className="text-red-400 font-medium">Overdue</span>
            </div>
            <span className="text-red-300 font-bold">{getOverdueCount()}</span>
          </div>
        )}

        {analytics && (
          <div className="card-dark p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-slate-400 text-sm">Completion</span>
              <span className="text-white font-bold text-sm">{analytics.completionRate}%</span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(analytics.completionRate, 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskSidebar;
