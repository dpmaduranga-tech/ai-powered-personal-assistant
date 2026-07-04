import React, { useState } from 'react';
import { useTask } from '../../contexts/TaskContext';
import { TaskPriority } from '../../types/task';
import type { AIGeneratedTask } from '../../types/task';

const priorityConfig: Record<string, { classes: string; dot: string }> = {
  low:    { classes: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20', dot: 'bg-emerald-400' },
  medium: { classes: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',     dot: 'bg-amber-400' },
  high:   { classes: 'bg-orange-500/10 text-orange-400 border border-orange-500/20', dot: 'bg-orange-400' },
  urgent: { classes: 'bg-red-500/10 text-red-400 border border-red-500/20',          dot: 'bg-red-400' },
};

const formatDuration = (minutes: number) => {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

const AITaskGenerator: React.FC = () => {
  const { generateTasksFromPrompt, createTask, categories } = useTask();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedTasks, setGeneratedTasks] = useState<AIGeneratedTask[]>([]);
  const [addingAll, setAddingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);
    setGeneratedTasks([]);
    try {
      const response = await generateTasksFromPrompt(prompt);
      if (response.success) {
        setGeneratedTasks(response.tasks);
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate tasks');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCreateTask = async (aiTask: AIGeneratedTask) => {
    try {
      const priorityMap: Record<string, TaskPriority> = {
        Low: TaskPriority.Low, Medium: TaskPriority.Medium,
        High: TaskPriority.High, Urgent: TaskPriority.Urgent,
      };
      const mappedPriority = priorityMap[(aiTask.priority ?? 'Medium').toString()] ?? TaskPriority.Medium;
      const category = categories.find(c =>
        c.name.toLowerCase() === (aiTask.category ?? '').toLowerCase()
      );
      await createTask({
        title: aiTask.title?.trim() || 'AI Task',
        description: aiTask.description ?? undefined,
        priority: mappedPriority,
        estimatedMinutes: typeof aiTask.estimatedMinutes === 'number' ? aiTask.estimatedMinutes : 0,
        categoryId: category?.id ?? undefined,
        tags: aiTask.tags ?? undefined,
        isAIGenerated: true,
        aiGenerationPrompt: prompt,
      });
      setGeneratedTasks(prev => prev.filter(t => t !== aiTask));
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to create task');
    }
  };

  const handleCreateAllTasks = async () => {
    setAddingAll(true);
    for (const aiTask of [...generatedTasks]) {
      await handleCreateTask(aiTask);
    }
    setAddingAll(false);
  };

  const getPriorityCfg = (priority: string | null | undefined) =>
    priorityConfig[(priority ?? 'medium').toLowerCase()] ?? priorityConfig.medium;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Prompt card */}
      <div className="card-dark p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">AI Task Generator</h2>
            <p className="text-slate-400 text-sm">Describe your goal — AI breaks it into actionable tasks</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              What do you want to accomplish?
            </label>
            <textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              rows={4}
              placeholder="e.g. 'Prepare a client presentation next week — research, create slides, and rehearse'"
              className="input-dark resize-none"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className="btn-primary px-6"
          >
            {isGenerating ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating tasks…
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                Generate Tasks
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl text-sm">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          {error}
        </div>
      )}

      {/* Generated tasks */}
      {generatedTasks.length > 0 && (
        <div className="card-dark p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-white">Generated Tasks</h3>
              <p className="text-slate-400 text-sm mt-0.5">{generatedTasks.length} tasks ready to add</p>
            </div>
            <button
              onClick={handleCreateAllTasks}
              disabled={addingAll}
              className="btn-primary text-sm px-4"
            >
              {addingAll ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Adding all…
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add All to Board
                </>
              )}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {generatedTasks.map((aiTask, index) => {
              const pcfg = getPriorityCfg(aiTask.priority);
              return (
                <div key={index} className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-4 flex flex-col gap-3">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-medium text-slate-100 text-sm leading-snug line-clamp-2 flex-1">
                      {aiTask.title}
                    </h4>
                    <span className={`flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${pcfg.classes}`}>
                      <div className={`w-1 h-1 rounded-full ${pcfg.dot}`} />
                      {aiTask.priority ?? 'Medium'}
                    </span>
                  </div>

                  {/* Description */}
                  {aiTask.description && (
                    <p className="text-slate-400 text-xs leading-relaxed line-clamp-3">{aiTask.description}</p>
                  )}

                  {/* Meta row */}
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {formatDuration(aiTask.estimatedMinutes)}
                    </span>
                    <span className="bg-slate-700/50 border border-slate-700 px-2 py-0.5 rounded-md text-[11px]">
                      {aiTask.category ?? 'General'}
                    </span>
                  </div>

                  {/* Tags */}
                  {aiTask.tags && (
                    <div className="flex flex-wrap gap-1">
                      {aiTask.tags.split(',').filter(Boolean).map((tag, i) => (
                        <span key={i} className="px-1.5 py-0.5 bg-slate-700/50 text-slate-400 text-[11px] rounded border border-slate-700">
                          {tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Add button */}
                  <button
                    onClick={() => handleCreateTask(aiTask)}
                    className="w-full flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 hover:border-emerald-500/40 text-emerald-400 text-sm font-medium rounded-xl py-2 transition-all duration-200"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add to Board
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tips */}
      <div className="bg-violet-500/5 border border-violet-500/15 rounded-2xl p-5">
        <h4 className="text-sm font-semibold text-violet-300 mb-3 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Tips for better results
        </h4>
        <ul className="text-sm text-slate-400 space-y-1.5">
          {[
            'Be specific about what you want to accomplish',
            'Mention time constraints or deadlines',
            'Include context about the project or goal',
            'Describe the desired outcome clearly',
          ].map((tip, i) => (
            <li key={i} className="flex items-start gap-2">
              <div className="w-1 h-1 rounded-full bg-violet-500/50 mt-2 flex-shrink-0" />
              {tip}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default AITaskGenerator;
