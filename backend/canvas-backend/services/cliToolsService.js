// CLI Tools Service - Consolidates: cliTools.ts
import fs from 'fs';
import path from 'path';

const fsPromises = fs.promises;

class CLIToolsService {
    constructor() {
        this.tools = new Map();
        this.executions = [];
        this.aliases = new Map();
    }

    // Tool management
    async registerTool(name, command, description = '', options = {}) {
        try {
            const tool = {
                id: `tool_${Date.now()}`,
                name,
                command,
                description,
                options,
                registeredAt: new Date(),
                enabled: true
            };
            this.tools.set(name, tool);
            return tool;
        } catch (error) {
            throw new Error(`Failed to register tool: ${error.message}`);
        }
    }

    async getTool(name) {
        try {
            const tool = this.tools.get(name);
            if (!tool) throw new Error('Tool not found');
            return tool;
        } catch (error) {
            throw new Error(`Failed to get tool: ${error.message}`);
        }
    }

    async listTools() {
        try {
            return Array.from(this.tools.values()).filter(t => t.enabled);
        } catch (error) {
            throw new Error(`Failed to list tools: ${error.message}`);
        }
    }

    async enableTool(name) {
        try {
            const tool = this.tools.get(name);
            if (!tool) throw new Error('Tool not found');
            tool.enabled = true;
            return tool;
        } catch (error) {
            throw new Error(`Failed to enable tool: ${error.message}`);
        }
    }

    async disableTool(name) {
        try {
            const tool = this.tools.get(name);
            if (!tool) throw new Error('Tool not found');
            tool.enabled = false;
            return tool;
        } catch (error) {
            throw new Error(`Failed to disable tool: ${error.message}`);
        }
    }

    // Command execution
    async executeTool(name, args = [], options = {}) {
        try {
            const tool = await this.getTool(name);
            if (!tool.enabled) throw new Error('Tool is disabled');

            const execution = {
                id: `exec_${Date.now()}`,
                toolName: name,
                command: tool.command,
                args,
                status: 'running',
                startedAt: new Date(),
                options
            };

            this.executions.push(execution);

            return execution;
        } catch (error) {
            throw new Error(`Failed to execute tool: ${error.message}`);
        }
    }

    async getExecutionStatus(executionId) {
        try {
            const execution = this.executions.find(e => e.id === executionId);
            if (!execution) throw new Error('Execution not found');
            return execution;
        } catch (error) {
            throw new Error(`Failed to get execution status: ${error.message}`);
        }
    }

    async cancelExecution(executionId) {
        try {
            const execution = this.executions.find(e => e.id === executionId);
            if (!execution) throw new Error('Execution not found');

            execution.status = 'cancelled';
            execution.cancelledAt = new Date();

            return execution;
        } catch (error) {
            throw new Error(`Failed to cancel execution: ${error.message}`);
        }
    }

    // Aliases
    async createAlias(alias, toolName, args = []) {
        try {
            const tool = await this.getTool(toolName);
            this.aliases.set(alias, {
                alias,
                toolName,
                args,
                createdAt: new Date()
            });
            return this.aliases.get(alias);
        } catch (error) {
            throw new Error(`Failed to create alias: ${error.message}`);
        }
    }

    async removeAlias(alias) {
        try {
            if (!this.aliases.has(alias)) throw new Error('Alias not found');
            this.aliases.delete(alias);
            return { success: true };
        } catch (error) {
            throw new Error(`Failed to remove alias: ${error.message}`);
        }
    }

    async listAliases() {
        try {
            return Array.from(this.aliases.values());
        } catch (error) {
            throw new Error(`Failed to list aliases: ${error.message}`);
        }
    }

    // File operations
    async readFile(filePath) {
        try {
            const content = await fs.readFile(filePath, 'utf8');
            return {
                filePath,
                content,
                size: Buffer.byteLength(content),
                encoding: 'utf8'
            };
        } catch (error) {
            throw new Error(`Failed to read file: ${error.message}`);
        }
    }

    async writeFile(filePath, content) {
        try {
            await fs.writeFile(filePath, content, 'utf8');
            return {
                filePath,
                size: Buffer.byteLength(content),
                written: true
            };
        } catch (error) {
            throw new Error(`Failed to write file: ${error.message}`);
        }
    }

    async listDirectory(dirPath) {
        try {
            const files = await fs.readdir(dirPath);
            return {
                dirPath,
                files,
                count: files.length
            };
        } catch (error) {
            throw new Error(`Failed to list directory: ${error.message}`);
        }
    }

    // Environment
    async getEnvironmentInfo() {
        try {
            return {
                platform: process.platform,
                nodejs: process.version,
                cwd: process.cwd(),
                env: {
                    HOME: process.env.HOME,
                    USER: process.env.USER,
                    SHELL: process.env.SHELL
                }
            };
        } catch (error) {
            throw new Error(`Failed to get environment info: ${error.message}`);
        }
    }

    // History
    async getExecutionHistory(limit = 50) {
        try {
            return this.executions.slice(-limit).reverse();
        } catch (error) {
            throw new Error(`Failed to get execution history: ${error.message}`);
        }
    }

    async clearExecutionHistory() {
        try {
            this.executions = [];
            return { success: true };
        } catch (error) {
            throw new Error(`Failed to clear execution history: ${error.message}`);
        }
    }
}

export default new CLIToolsService();
