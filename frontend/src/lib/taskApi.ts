import api from './api';
import type {
  UserTask,
  TaskCategory,
  CreateTaskRequest,
  UpdateTaskRequest,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  TaskAnalytics,
  TaskStatusCount,
  TaskPriorityCount,
  CategoryTaskCount,
  AITaskGenerationResponse,
  AITaskSuggestion,
  AITaskBreakdown
} from '../types/task';

export const taskApi = {
  // Task operations
  getTasks: async (status?: number, categoryId?: string): Promise<UserTask[]> => {
    const params = new URLSearchParams();
    if (status !== undefined) params.append('status', status.toString());
    if (categoryId) params.append('categoryId', categoryId);
    
    const response = await api.get(`/task?${params.toString()}`);
    return response.data;
  },

  getTask: async (taskId: string): Promise<UserTask> => {
    const response = await api.get(`/task/${taskId}`);
    return response.data;
  },

  createTask: async (task: CreateTaskRequest): Promise<UserTask> => {
    const response = await api.post('/task', task);
    return response.data;
  },

  updateTask: async (taskId: string, task: UpdateTaskRequest): Promise<UserTask> => {
    const response = await api.put(`/task/${taskId}`, task);
    return response.data;
  },

  deleteTask: async (taskId: string): Promise<void> => {
    await api.delete(`/task/${taskId}`);
  },

  getDeletedTasks: async (): Promise<UserTask[]> => {
    const response = await api.get('/task/deleted');
    return response.data;
  },

  restoreTask: async (taskId: string): Promise<void> => {
    await api.post(`/task/${taskId}/restore`);
  },

  updateTaskStatus: async (taskId: string, status: number): Promise<UserTask> => {
    const response = await api.patch(`/task/${taskId}/status`, { status });
    return response.data;
  },

  updateTaskTime: async (taskId: string, actualMinutes: number): Promise<UserTask> => {
    const response = await api.patch(`/task/${taskId}/time`, { actualMinutes });
    return response.data;
  },

  // Category operations
  getCategories: async (): Promise<TaskCategory[]> => {
    const response = await api.get('/task/categories');
    return response.data;
  },

  getCategory: async (categoryId: string): Promise<TaskCategory> => {
    const response = await api.get(`/task/categories/${categoryId}`);
    return response.data;
  },

  createCategory: async (category: CreateCategoryRequest): Promise<TaskCategory> => {
    const response = await api.post('/task/categories', category);
    return response.data;
  },

  updateCategory: async (categoryId: string, category: UpdateCategoryRequest): Promise<TaskCategory> => {
    const response = await api.put(`/task/categories/${categoryId}`, category);
    return response.data;
  },

  deleteCategory: async (categoryId: string): Promise<void> => {
    await api.delete(`/task/categories/${categoryId}`);
  },

  // Analytics
  getTaskAnalytics: async (startDate?: string, endDate?: string): Promise<TaskAnalytics> => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    const response = await api.get(`/task/analytics?${params.toString()}`);
    return response.data;
  },

  getTaskStatusCounts: async (): Promise<TaskStatusCount[]> => {
    const response = await api.get('/task/analytics/status-counts');
    return response.data;
  },

  getTaskPriorityCounts: async (): Promise<TaskPriorityCount[]> => {
    const response = await api.get('/task/analytics/priority-counts');
    return response.data;
  },

  getCategoryTaskCounts: async (): Promise<CategoryTaskCount[]> => {
    const response = await api.get('/task/analytics/category-counts');
    return response.data;
  },

  // AI-powered features
  generateTasksFromPrompt: async (prompt: string): Promise<AITaskGenerationResponse> => {
    const response = await api.post('/task/ai/generate', { prompt });
    return response.data;
  },

  getTaskSuggestions: async (context: string): Promise<AITaskSuggestion[]> => {
    const response = await api.post('/task/ai/suggestions', { context });
    return response.data;
  },

  optimizeTaskDescription: async (description: string): Promise<{ optimizedDescription: string }> => {
    const response = await api.post('/task/ai/optimize', { description });
    return response.data;
  },

  breakDownTask: async (title: string, description: string): Promise<AITaskBreakdown> => {
    const response = await api.post('/task/ai/breakdown', { title, description });
    return response.data;
  }
};
