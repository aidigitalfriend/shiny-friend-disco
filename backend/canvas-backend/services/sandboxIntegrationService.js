// Sandbox Integration Service - Consolidates: sandboxService.ts
import fs from 'fs';

class SandboxIntegrationService {
    constructor() {
        this.sandboxes = new Map();
        this.runnerTypes = ['nodejs', 'python', 'bash', 'deno', 'bun'];
    }

    // Sandbox management
    async createSandbox(name, runtimeType = 'nodejs', options = {}) {
        try {
            if (!this.runnerTypes.includes(runtimeType)) {
                throw new Error(`Unsupported runtime type: ${runtimeType}`);
            }

            const sandboxId = `sandbox_${Date.now()}`;
            const sandbox = {
                id: sandboxId,
                name,
                runtimeType,
                status: 'created',
                createdAt: new Date(),
                timeout: options.timeout || 30000,
                memoryLimit: options.memoryLimit || '512MB',
                files: new Map(),
                environment: options.environment || {}
            };

            this.sandboxes.set(sandboxId, sandbox);
            return sandbox;
        } catch (error) {
            throw new Error(`Failed to create sandbox: ${error.message}`);
        }
    }

    async deleteSandbox(sandboxId) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            this.sandboxes.delete(sandboxId);
            return { success: true, sandboxId };
        } catch (error) {
            throw new Error(`Failed to delete sandbox: ${error.message}`);
        }
    }

    async getSandbox(sandboxId) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');
            return sandbox;
        } catch (error) {
            throw new Error(`Failed to get sandbox: ${error.message}`);
        }
    }

    async listSandboxes() {
        try {
            return Array.from(this.sandboxes.values());
        } catch (error) {
            throw new Error(`Failed to list sandboxes: ${error.message}`);
        }
    }

    // File operations in sandbox
    async addFileToSandbox(sandboxId, fileName, content) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            sandbox.files.set(fileName, {
                name: fileName,
                content,
                size: Buffer.byteLength(content),
                createdAt: new Date()
            });

            return sandbox.files.get(fileName);
        } catch (error) {
            throw new Error(`Failed to add file to sandbox: ${error.message}`);
        }
    }

    async getFileFromSandbox(sandboxId, fileName) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            const file = sandbox.files.get(fileName);
            if (!file) throw new Error('File not found in sandbox');

            return file;
        } catch (error) {
            throw new Error(`Failed to get file from sandbox: ${error.message}`);
        }
    }

    async listFilesInSandbox(sandboxId) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            return Array.from(sandbox.files.values());
        } catch (error) {
            throw new Error(`Failed to list files in sandbox: ${error.message}`);
        }
    }

    async removeFileFromSandbox(sandboxId, fileName) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            sandbox.files.delete(fileName);
            return { success: true };
        } catch (error) {
            throw new Error(`Failed to remove file from sandbox: ${error.message}`);
        }
    }

    // Code execution
    async executeCode(sandboxId, code, options = {}) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            const executionId = `exec_${Date.now()}`;

            return {
                executionId,
                sandboxId,
                code: code.substring(0, 100) + (code.length > 100 ? '...' : ''),
                status: 'running',
                startedAt: new Date(),
                timeout: options.timeout || sandbox.timeout,
                output: '',
                error: null
            };
        } catch (error) {
            throw new Error(`Failed to execute code: ${error.message}`);
        }
    }

    async executeFile(sandboxId, fileName, args = []) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            const file = sandbox.files.get(fileName);
            if (!file) throw new Error('File not found in sandbox');

            return {
                executionId: `exec_${Date.now()}`,
                sandboxId,
                fileName,
                args,
                status: 'running',
                startedAt: new Date(),
                output: ''
            };
        } catch (error) {
            throw new Error(`Failed to execute file: ${error.message}`);
        }
    }

    // Sandbox environment
    async setEnvironmentVariable(sandboxId, key, value) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            sandbox.environment[key] = value;
            return sandbox.environment;
        } catch (error) {
            throw new Error(`Failed to set environment variable: ${error.message}`);
        }
    }

    async getEnvironmentVariables(sandboxId) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            return sandbox.environment;
        } catch (error) {
            throw new Error(`Failed to get environment variables: ${error.message}`);
        }
    }

    // Dependencies
    async installDependency(sandboxId, packageName, version = 'latest') {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            return {
                sandboxId,
                packageName,
                version,
                status: 'installing',
                startedAt: new Date()
            };
        } catch (error) {
            throw new Error(`Failed to install dependency: ${error.message}`);
        }
    }

    async listInstalledPackages(sandboxId) {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            return {
                sandboxId,
                packages: [],
                total: 0
            };
        } catch (error) {
            throw new Error(`Failed to list installed packages: ${error.message}`);
        }
    }

    // Terminal/REPL
    async startREPL(sandboxId, language = 'node') {
        try {
            const sandbox = this.sandboxes.get(sandboxId);
            if (!sandbox) throw new Error('Sandbox not found');

            return {
                replId: `repl_${Date.now()}`,
                sandboxId,
                language,
                status: 'ready',
                createdAt: new Date()
            };
        } catch (error) {
            throw new Error(`Failed to start REPL: ${error.message}`);
        }
    }

    async sendREPLInput(replId, input) {
        try {
            return {
                replId,
                input,
                output: '',
                executed: true
            };
        } catch (error) {
            throw new Error(`Failed to send REPL input: ${error.message}`);
        }
    }
}

export default new SandboxIntegrationService();
