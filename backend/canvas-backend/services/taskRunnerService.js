// Task Runner Service - Consolidates: taskRunner.ts
import fs from 'fs';

class TaskRunnerService {
    constructor() {
        this.tasks = new Map();
        this.taskHistory = [];
        this.processes = new Map();
    }

    // Task management
    async createTask(name, command, options = {}) {
        try {
            const taskId = `task_${Date.now()}`;
            const task = {
                id: taskId,
                name,
                command,
                status: 'created',
                createdAt: new Date(),
                options: {
                    cwd: options.cwd || process.cwd(),
                    timeout: options.timeout || 30000,
                    shell: options.shell !== false,
                    ...options
                }
            };
            this.tasks.set(taskId, task);
            return task;
        } catch (error) {
            throw new Error(`Failed to create task: ${error.message}`);
        }
    }

    async runTask(taskId) {
        try {
            const task = this.tasks.get(taskId);
            if (!task) throw new Error('Task not found');

            task.status = 'running';
            task.startedAt = new Date();
            task.output = '';

            this.taskHistory.push({
                ...task,
                timestamp: new Date()
            });

            return task;
        } catch (error) {
            throw new Error(`Failed to run task: ${error.message}`);
        }
    }

    async stopTask(taskId) {
        try {
            const task = this.tasks.get(taskId);
            if (!task) throw new Error('Task not found');

            task.status = 'stopped';
            task.stoppedAt = new Date();

            return task;
        } catch (error) {
            throw new Error(`Failed to stop task: ${error.message}`);
        }
    }

    async getTask(taskId) {
        try {
            const task = this.tasks.get(taskId);
            if (!task) throw new Error('Task not found');
            return task;
        } catch (error) {
            throw new Error(`Failed to get task: ${error.message}`);
        }
    }

    async listTasks(filter = {}) {
        try {
            let tasks = Array.from(this.tasks.values());

            if (filter.status) {
                tasks = tasks.filter(t => t.status === filter.status);
            }

            return tasks;
        } catch (error) {
            throw new Error(`Failed to list tasks: ${error.message}`);
        }
    }

    async deleteTask(taskId) {
        try {
            const exists = this.tasks.has(taskId);
            if (!exists) throw new Error('Task not found');
            this.tasks.delete(taskId);
            return { success: true, taskId };
        } catch (error) {
            throw new Error(`Failed to delete task: ${error.message}`);
        }
    }

    // Task execution
    async executeCommand(command, options = {}) {
        try {
            return {
                command,
                processId: `proc_${Date.now()}`,
                status: 'running',
                startedAt: new Date(),
                cwd: options.cwd || process.cwd(),
                exitCode: null,
                output: ''
            };
        } catch (error) {
            throw new Error(`Failed to execute command: ${error.message}`);
        }
    }

    async executeScript(scriptPath, args = [], options = {}) {
        try {
            return {
                scriptPath,
                args,
                processId: `proc_${Date.now()}`,
                status: 'running',
                startedAt: new Date(),
                output: ''
            };
        } catch (error) {
            throw new Error(`Failed to execute script: ${error.message}`);
        }
    }

    async getTaskOutput(taskId) {
        try {
            const task = this.tasks.get(taskId);
            if (!task) throw new Error('Task not found');
            return {
                taskId,
                output: task.output || '',
                status: task.status
            };
        } catch (error) {
            throw new Error(`Failed to get task output: ${error.message}`);
        }
    }

    async appendTaskOutput(taskId, output) {
        try {
            const task = this.tasks.get(taskId);
            if (!task) throw new Error('Task not found');
            task.output = (task.output || '') + output;
            return task;
        } catch (error) {
            throw new Error(`Failed to append task output: ${error.message}`);
        }
    }

    async setTaskStatus(taskId, status, meta = {}) {
        try {
            const task = this.tasks.get(taskId);
            if (!task) throw new Error('Task not found');

            task.status = status;
            task.exitCode = meta.exitCode;
            task.signal = meta.signal;

            if (status === 'completed') {
                task.completedAt = new Date();
            }

            return task;
        } catch (error) {
            throw new Error(`Failed to set task status: ${error.message}`);
        }
    }

    // Task history
    async getTaskHistory(limit = 50) {
        try {
            return this.taskHistory.slice(-limit).reverse();
        } catch (error) {
            throw new Error(`Failed to get task history: ${error.message}`);
        }
    }

    async clearTaskHistory() {
        try {
            this.taskHistory = [];
            return { success: true };
        } catch (error) {
            throw new Error(`Failed to clear task history: ${error.message}`);
        }
    }

    // Scheduled tasks
    async createScheduledTask(name, command, schedule, options = {}) {
        try {
            const taskId = `scheduled_${Date.now()}`;
            return {
                taskId,
                name,
                command,
                schedule,
                enabled: true,
                createdAt: new Date(),
                options
            };
        } catch (error) {
            throw new Error(`Failed to create scheduled task: ${error.message}`);
        }
    }
}

export default new TaskRunnerService();
