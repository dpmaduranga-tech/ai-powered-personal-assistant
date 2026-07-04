import React, { useEffect, useState } from 'react'
import { taskApi } from '../../lib/taskApi'
import type { UserTask } from '../../types/task'

const RecycleBin: React.FC = () => {
  const [deleted, setDeleted] = useState<UserTask[]>([])
  const [loading, setLoading] = useState(false)
  const [restoring, setRestoring] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await taskApi.getDeletedTasks()
      setDeleted(data)
    } catch (e: any) {
      setError(e?.message || 'Failed to load deleted tasks')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const restore = async (id: string) => {
    setRestoring(id)
    try {
      await taskApi.restoreTask(id)
      await load()
    } catch (e) {
      console.error(e)
    } finally {
      setRestoring(null)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header card */}
      <div className="card-dark p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2M4 7h16" />
            </svg>
          </div>
          <div>
            <h2 className="font-bold text-white">Recycle Bin</h2>
            <p className="text-slate-400 text-sm">{deleted.length} deleted {deleted.length === 1 ? 'task' : 'tasks'}</p>
          </div>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-white hover:bg-slate-800 px-3 py-1.5 rounded-lg transition-all duration-200 disabled:opacity-50"
        >
          <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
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

      {/* Loading skeleton */}
      {loading && deleted.length === 0 && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 card-dark animate-pulse rounded-xl" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && deleted.length === 0 && !error && (
        <div className="card-dark flex flex-col items-center justify-center py-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-4">
            <svg className="w-7 h-7 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2M4 7h16" />
            </svg>
          </div>
          <p className="text-white font-medium mb-1">Recycle bin is empty</p>
          <p className="text-slate-500 text-sm">Deleted tasks will appear here</p>
        </div>
      )}

      {/* Deleted tasks */}
      {deleted.length > 0 && (
        <div className="space-y-2.5">
          {deleted.map(t => (
            <div key={t.id} className="card-dark px-5 py-4 flex items-center justify-between gap-4 hover:border-slate-700 transition-colors">
              <div className="min-w-0">
                <p className="font-medium text-slate-200 text-sm truncate">{t.title}</p>
                {t.description && (
                  <p className="text-slate-500 text-xs mt-0.5 line-clamp-1">{t.description}</p>
                )}
                {t.deletedUtc && (
                  <p className="text-slate-600 text-xs mt-1">
                    Deleted {new Date(t.deletedUtc).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                )}
              </div>
              <button
                onClick={() => restore(t.id)}
                disabled={restoring === t.id}
                className="flex-shrink-0 flex items-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 hover:border-emerald-500/40 text-emerald-400 text-xs font-semibold rounded-lg px-3 py-1.5 transition-all duration-200 disabled:opacity-50"
              >
                {restoring === t.id ? (
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                )}
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default RecycleBin
