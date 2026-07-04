import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useTask } from '../contexts/TaskContext';
import TaskBoard from '../components/task/TaskBoard';
import TaskSidebar from '../components/task/TaskSidebar';
import TaskAnalyticsComponent from '../components/task/TaskAnalytics';
import AITaskGenerator from '../components/task/AITaskGenerator';
import RecycleBin from '../components/task/RecycleBin';
import TaskForm from '../components/task/TaskForm';

const viewMeta = {
  board: { label: 'Task Board' },
  analytics: { label: 'Analytics' },
  'ai-generator': { label: 'AI Generator' },
  'recycle-bin': { label: 'Recycle Bin' },
} as const;

const TaskManagementPage: React.FC = () => {
  const { logout } = useAuth();
  const { tasks, categories, analytics, isLoading, error } = useTask();
  const [activeView, setActiveView] = useState<keyof typeof viewMeta>('board');
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);

  const handleCreateTask = () => { setSelectedTask(null); setShowTaskForm(true); };
  const handleEditTask = (taskId: string) => { setSelectedTask(taskId); setShowTaskForm(true); };
  const handleCloseTaskForm = () => { setShowTaskForm(false); setSelectedTask(null); };

  if (isLoading && tasks.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#080c1a]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/20 flex items-center justify-center">
            <svg className="w-6 h-6 animate-spin text-violet-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
          <p className="text-slate-400 text-sm">Loading tasks…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#080c1a] flex-col">
      {/* Top nav */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md flex-shrink-0 z-20">
        <div className="px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <span className="font-bold text-white text-sm tracking-tight">Nexus AI</span>
            <span className="text-slate-700 mx-1">/</span>
            <span className="text-slate-400 text-sm">{viewMeta[activeView].label}</span>
          </div>

          <nav className="flex items-center gap-1">
            <Link to="/" className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              Chat
            </Link>
            <Link to="/profile" className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              Profile
            </Link>
            <div className="w-px h-4 bg-slate-700 mx-1" />
            <button onClick={logout} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Sign out
            </button>
          </nav>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        <TaskSidebar
          activeView={activeView}
          onViewChange={setActiveView}
          onCreateTask={handleCreateTask}
          categories={categories}
          analytics={analytics}
        />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Content header */}
          <div className="bg-slate-950/40 border-b border-slate-800/60 px-6 py-4 flex items-center justify-between flex-shrink-0">
            <h1 className="text-lg font-bold text-white">{viewMeta[activeView].label}</h1>
            {activeView === 'board' && (
              <button onClick={handleCreateTask} className="btn-primary text-sm px-4 py-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Task
              </button>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto p-6">
            {error && (
              <div className="mb-5 flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl text-sm">
                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {error}
              </div>
            )}

            {activeView === 'board' && <TaskBoard tasks={tasks} categories={categories} onEditTask={handleEditTask} />}
            {activeView === 'analytics' && <TaskAnalyticsComponent analytics={analytics} />}
            {activeView === 'ai-generator' && <AITaskGenerator />}
            {activeView === 'recycle-bin' && <RecycleBin />}
          </div>
        </div>
      </div>

      {showTaskForm && (
        <TaskForm taskId={selectedTask} categories={categories} onClose={handleCloseTaskForm} onSave={handleCloseTaskForm} />
      )}
    </div>
  );
};

export default TaskManagementPage;
