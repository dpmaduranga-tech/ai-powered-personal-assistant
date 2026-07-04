import React from 'react';
import type { TaskAnalytics } from '../../types/task';

interface TaskAnalyticsProps {
  analytics: TaskAnalytics | null;
}

const formatDuration = (minutes: number) => {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

const StatCard: React.FC<{ icon: React.ReactNode; iconBg: string; label: string; value: string | number }> = ({ icon, iconBg, label, value }) => (
  <div className="card-dark p-5 flex items-center gap-4">
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
      {icon}
    </div>
    <div>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-white mt-0.5">{value}</p>
    </div>
  </div>
);

const RateCard: React.FC<{ title: string; value: number; barColor: string; sub: string }> = ({ title, value, barColor, sub }) => {
  const clampedValue = Math.min(value, 100);
  const color = value >= 80 ? 'text-emerald-400' : value >= 60 ? 'text-amber-400' : 'text-red-400';
  return (
    <div className="card-dark p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-white">{title}</h3>
        <span className={`text-2xl font-bold ${color}`}>{value}%</span>
      </div>
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden mb-3">
        <div
          className={`h-full rounded-full transition-all duration-700 ${barColor}`}
          style={{ width: `${clampedValue}%` }}
        />
      </div>
      <p className="text-slate-500 text-sm">{sub}</p>
    </div>
  );
};

const TaskAnalyticsComponent: React.FC<TaskAnalyticsProps> = ({ analytics }) => {
  if (!analytics) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="text-slate-500">No analytics data yet</p>
          <p className="text-slate-600 text-sm mt-1">Create and complete tasks to see insights</p>
        </div>
      </div>
    );
  }

  const timeDiff = Math.abs(analytics.totalActualMinutes - analytics.totalEstimatedMinutes);
  const overTime = analytics.totalEstimatedMinutes > 0 && analytics.totalActualMinutes > analytics.totalEstimatedMinutes;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          iconBg="bg-violet-500/10 border border-violet-500/20"
          icon={<svg className="w-5 h-5 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
          label="Total Tasks"
          value={analytics.totalTasks}
        />
        <StatCard
          iconBg="bg-emerald-500/10 border border-emerald-500/20"
          icon={<svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>}
          label="Completed"
          value={analytics.completedTasks}
        />
        <StatCard
          iconBg="bg-blue-500/10 border border-blue-500/20"
          icon={<svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}
          label="In Progress"
          value={analytics.inProgressTasks}
        />
        <StatCard
          iconBg="bg-red-500/10 border border-red-500/20"
          icon={<svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
          label="Overdue"
          value={analytics.overdueTasks}
        />
      </div>

      {/* Rate cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <RateCard
          title="Completion Rate"
          value={analytics.completionRate}
          barColor="bg-gradient-to-r from-violet-500 to-indigo-500"
          sub={`${analytics.completedTasks} of ${analytics.totalTasks} tasks completed`}
        />
        <RateCard
          title="Time Estimation Accuracy"
          value={analytics.timeAccuracy}
          barColor="bg-gradient-to-r from-emerald-500 to-teal-500"
          sub={`Est: ${formatDuration(analytics.totalEstimatedMinutes)} · Actual: ${formatDuration(analytics.totalActualMinutes)}`}
        />
      </div>

      {/* Time breakdown */}
      <div className="card-dark p-6">
        <h3 className="font-semibold text-white mb-6">Time Breakdown</h3>
        <div className="grid grid-cols-3 gap-6 text-center">
          <div>
            <div className="text-3xl font-bold gradient-text mb-1">
              {formatDuration(analytics.totalEstimatedMinutes)}
            </div>
            <p className="text-slate-500 text-sm">Estimated</p>
          </div>
          <div>
            <div className="text-3xl font-bold text-emerald-400 mb-1">
              {formatDuration(analytics.totalActualMinutes)}
            </div>
            <p className="text-slate-500 text-sm">Actual</p>
          </div>
          <div>
            <div className={`text-3xl font-bold mb-1 ${overTime ? 'text-red-400' : 'text-blue-400'}`}>
              {analytics.totalEstimatedMinutes > 0 ? formatDuration(timeDiff) : '—'}
            </div>
            <p className="text-slate-500 text-sm">{overTime ? 'Over budget' : 'Difference'}</p>
          </div>
        </div>
      </div>

      {/* Insights */}
      <div className="bg-violet-500/5 border border-violet-500/15 rounded-2xl p-6">
        <h3 className="font-semibold text-violet-300 mb-4 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          Productivity Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <p className="font-semibold text-slate-300 mb-2">Completion Rate</p>
            <p className="text-slate-400 leading-relaxed">
              {analytics.completionRate >= 80
                ? "Excellent! You're completing most tasks successfully."
                : analytics.completionRate >= 60
                ? 'Good progress! Try breaking down larger tasks into smaller steps.'
                : 'Consider focusing on fewer, more achievable tasks at a time.'}
            </p>
          </div>
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <p className="font-semibold text-slate-300 mb-2">Time Estimation</p>
            <p className="text-slate-400 leading-relaxed">
              {analytics.timeAccuracy >= 90
                ? 'Great job — your time estimates are highly accurate.'
                : analytics.timeAccuracy >= 70
                ? 'Reasonable estimates. Add buffer time for unexpected issues.'
                : 'Track actual time spent to improve future estimates.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskAnalyticsComponent;
