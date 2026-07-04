import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { taskApi } from '../lib/taskApi';
import { useAuth } from '../auth/AuthContext';
import type {
  UserTask,
  TaskCategory,
  CreateTaskRequest,
  UpdateTaskRequest,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  TaskAnalytics,
  AITaskGenerationResponse,
  AITaskSuggestion,
  AITaskBreakdown
} from '../types/task';

interface TaskContextValue {
  // State
  tasks: UserTask[];
  categories: TaskCategory[];
  analytics: TaskAnalytics | null;
  isLoading: boolean;
  error: string | null;
  
  // Task operations
  createTask: (task: CreateTaskRequest) => Promise<UserTask>;
  updateTask: (taskId: string, task: UpdateTaskRequest) => Promise<UserTask>;
  deleteTask: (taskId: string) => Promise<void>;
  updateTaskStatus: (taskId: string, status: number) => Promise<UserTask>;
  updateTaskTime: (taskId: string, actualMinutes: number) => Promise<UserTask>;
  
  // Category operations
  createCategory: (category: CreateCategoryRequest) => Promise<TaskCategory>;
  updateCategory: (categoryId: string, category: UpdateCategoryRequest) => Promise<TaskCategory>;
  deleteCategory: (categoryId: string) => Promise<void>;
  
  // AI operations
  generateTasksFromPrompt: (prompt: string) => Promise<AITaskGenerationResponse>;
  getTaskSuggestions: (context: string) => Promise<AITaskSuggestion[]>;
  optimizeTaskDescription: (description: string) => Promise<string>;
  breakDownTask: (title: string, description: string) => Promise<AITaskBreakdown>;
  
  // Utility functions
  refreshTasks: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshAnalytics: () => Promise<void>;
  getTasksByStatus: (status: number) => UserTask[];
  getTasksByCategory: (categoryId: string) => UserTask[];
}

const TaskContext = createContext<TaskContextValue | undefined>(undefined);

export const useTask = () => {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTask must be used within a TaskProvider');
  }
  return context;
};

interface TaskProviderProps {
  children: React.ReactNode;
}

export const TaskProvider: React.FC<TaskProviderProps> = ({ children }) => {
  const [tasks, setTasks] = useState<UserTask[]>([]);
  const [categories, setCategories] = useState<TaskCategory[]>([]);
  const [analytics, setAnalytics] = useState<TaskAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { token, isLoading: authLoading } = useAuth();

  // Load initial data only when authentication is ready
  useEffect(() => {
    if (token && !authLoading) {
      refreshTasks();
      refreshCategories();
      refreshAnalytics();
    }
  }, [token, authLoading]);

  // Task operations
  const createTask = useCallback(async (task: CreateTaskRequest): Promise<UserTask> => {
    try {
      setError(null);
      const newTask = await taskApi.createTask(task);
      setTasks(prev => [...prev, newTask]);
      return newTask;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create task';
      setError(errorMessage);
      throw err;
    }
  }, []);

  const updateTask = useCallback(async (taskId: string, task: UpdateTaskRequest): Promise<UserTask> => {
    try {
      setIsLoading(true);
      setError(null);
      const updatedTask = await taskApi.updateTask(taskId, task);
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
      await refreshAnalytics();
      return updatedTask;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update task';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteTask = useCallback(async (taskId: string): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);
      await taskApi.deleteTask(taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      await refreshAnalytics();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete task';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateTaskStatus = useCallback(async (taskId: string, status: number): Promise<UserTask> => {
    try {
      setIsLoading(true);
      setError(null);
      const updatedTask = await taskApi.updateTaskStatus(taskId, status);
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
      await refreshAnalytics();
      return updatedTask;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update task status';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateTaskTime = useCallback(async (taskId: string, actualMinutes: number): Promise<UserTask> => {
    try {
      setIsLoading(true);
      setError(null);
      const updatedTask = await taskApi.updateTaskTime(taskId, actualMinutes);
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
      await refreshAnalytics();
      return updatedTask;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update task time';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Category operations
  const createCategory = useCallback(async (category: CreateCategoryRequest): Promise<TaskCategory> => {
    try {
      setIsLoading(true);
      setError(null);
      const newCategory = await taskApi.createCategory(category);
      setCategories(prev => [...prev, newCategory]);
      return newCategory;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create category';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateCategory = useCallback(async (categoryId: string, category: UpdateCategoryRequest): Promise<TaskCategory> => {
    try {
      setIsLoading(true);
      setError(null);
      const updatedCategory = await taskApi.updateCategory(categoryId, category);
      setCategories(prev => prev.map(c => c.id === categoryId ? updatedCategory : c));
      return updatedCategory;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update category';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteCategory = useCallback(async (categoryId: string): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);
      await taskApi.deleteCategory(categoryId);
      setCategories(prev => prev.filter(c => c.id !== categoryId));
      // Update tasks that had this category
      setTasks(prev => prev.map(t => t.categoryId === categoryId ? { ...t, categoryId: undefined } : t));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete category';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // AI operations
  const generateTasksFromPrompt = useCallback(async (prompt: string): Promise<AITaskGenerationResponse> => {
    try {
      const response = await taskApi.generateTasksFromPrompt(prompt);
      return response;
    } catch (err) {
      throw err;
    }
  }, []);

  const getTaskSuggestions = useCallback(async (context: string): Promise<AITaskSuggestion[]> => {
    try {
      setIsLoading(true);
      setError(null);
      const suggestions = await taskApi.getTaskSuggestions(context);
      return suggestions;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get task suggestions';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const optimizeTaskDescription = useCallback(async (description: string): Promise<string> => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await taskApi.optimizeTaskDescription(description);
      return response.optimizedDescription;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to optimize description';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const breakDownTask = useCallback(async (title: string, description: string): Promise<AITaskBreakdown> => {
    try {
      setIsLoading(true);
      setError(null);
      const breakdown = await taskApi.breakDownTask(title, description);
      return breakdown;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to break down task';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Utility functions
  const refreshTasks = useCallback(async () => {
    if (!token) return;
    try {
      setIsLoading(true);
      setError(null);
      const allTasks = await taskApi.getTasks();
      setTasks(allTasks);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load tasks';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  const refreshCategories = useCallback(async () => {
    if (!token) return;
    try {
      setIsLoading(true);
      setError(null);
      const allCategories = await taskApi.getCategories();
      setCategories(allCategories);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load categories';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  const refreshAnalytics = useCallback(async () => {
    if (!token) return;
    try {
      setIsLoading(true);
      setError(null);
      const analyticsData = await taskApi.getTaskAnalytics();
      setAnalytics(analyticsData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load analytics';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  const getTasksByStatus = useCallback((status: number): UserTask[] => {
    return tasks.filter(task => task.status === status);
  }, [tasks]);

  const getTasksByCategory = useCallback((categoryId: string): UserTask[] => {
    return tasks.filter(task => task.categoryId === categoryId);
  }, [tasks]);

  const value: TaskContextValue = {
    tasks,
    categories,
    analytics,
    isLoading,
    error,
    createTask,
    updateTask,
    deleteTask,
    updateTaskStatus,
    updateTaskTime,
    createCategory,
    updateCategory,
    deleteCategory,
    generateTasksFromPrompt,
    getTaskSuggestions,
    optimizeTaskDescription,
    breakDownTask,
    refreshTasks,
    refreshCategories,
    refreshAnalytics,
    getTasksByStatus,
    getTasksByCategory
  };

  return (
    <TaskContext.Provider value={value}>
      {children}
    </TaskContext.Provider>
  );
};
