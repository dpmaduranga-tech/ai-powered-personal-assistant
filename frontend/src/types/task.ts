export const UserTaskStatus = {
  Todo: 0,
  InProgress: 1,
  Review: 2,
  Done: 3
} as const;

export const TaskPriority = {
  Low: 0,
  Medium: 1,
  High: 2,
  Urgent: 3
} as const;

export type UserTaskStatus = typeof UserTaskStatus[keyof typeof UserTaskStatus];
export type TaskPriority = typeof TaskPriority[keyof typeof TaskPriority];

export interface TaskCategory {
  id: string;
  userId: string;
  name: string;
  color: string;
  description?: string;
  createdUtc: string;
}

export interface UserTask {
  id: string;
  userId: string;
  title: string;
  description?: string;
  status: UserTaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  createdUtc: string;
  updatedUtc: string;
  completedUtc?: string;
  estimatedMinutes: number;
  actualMinutes: number;
  categoryId?: string;
  tags?: string;
  isAIGenerated: boolean;
  aiGenerationPrompt?: string;
  deletedUtc?: string;
  category?: TaskCategory;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  status?: UserTaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  estimatedMinutes?: number;
  categoryId?: string;
  tags?: string;
  isAIGenerated?: boolean;
  aiGenerationPrompt?: string;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: UserTaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  estimatedMinutes?: number;
  categoryId?: string;
  tags?: string;
}

export interface CreateCategoryRequest {
  name: string;
  color?: string;
  description?: string;
}

export interface UpdateCategoryRequest {
  name?: string;
  color?: string;
  description?: string;
}

export interface TaskAnalytics {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  completionRate: number;
  totalEstimatedMinutes: number;
  totalActualMinutes: number;
  timeAccuracy: number;
}

export interface TaskStatusCount {
  status: UserTaskStatus;
  count: number;
}

export interface TaskPriorityCount {
  priority: TaskPriority;
  count: number;
}

export interface CategoryTaskCount {
  categoryId: string;
  count: number;
}

// AI Task Generation
export interface AITaskGenerationResponse {
  success: boolean;
  tasks: AIGeneratedTask[];
  message: string;
}

export interface AIGeneratedTask {
  title: string;
  description: string;
  estimatedMinutes: number;
  priority: string;
  category: string;
  tags: string;
}

export interface AITaskSuggestion {
  title: string;
  description: string;
  reason: string;
  estimatedMinutes: number;
  priority: string;
}

export interface AITaskBreakdown {
  subtasks: AISubtask[];
  totalEstimatedMinutes: number;
  suggestedOrder: number[];
}

export interface AISubtask {
  title: string;
  description: string;
  estimatedMinutes: number;
}
