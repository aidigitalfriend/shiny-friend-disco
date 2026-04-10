import { memoryStorage } from './memoryStorage';
import { fetchWithCredentials } from '../fetchUtil';
/**
 * Secrets Service — client for /api/secrets backend
 * Handles encrypted storage of API keys, git credentials, etc.
 * Falls back to memoryStorage when not authenticated (offline mode).
 */

const API_BASE = '/api/secrets';

// In-memory cache to avoid repeated API calls in the same session
const secretsCache = new Map<string, string>();

/**
 * Get a secret value. Tries backend first, falls back to memoryStorage.
 */
export async function getSecret(category: string, key: string): Promise<string | null> {
    const cacheKey = `${category}:${key}`;

    // Check in-memory cache first
    if (secretsCache.has(cacheKey)) {
        return secretsCache.get(cacheKey) || null;
    }

    try {
        const res = await fetchWithCredentials(`${API_BASE}/${encodeURIComponent(category)}/${encodeURIComponent(key)}`, {
            credentials: 'include',
        });
        if (res.ok) {
            const data = await res.json();
            if (data.success && data.value) {
                secretsCache.set(cacheKey, data.value);
                return data.value;
            }
            return null;
        }
    } catch {
        // Offline — fall back to memoryStorage
    }

    // Fallback: check memoryStorage (for migration from old plain-text storage)
    const legacyKey = getLegacyKey(category, key);
    if (legacyKey) {
        const val = memoryStorage.getItem(legacyKey);
        if (val) {
            // Migrate to backend on next save
            secretsCache.set(cacheKey, val);
            return val;
        }
    }
    return null;
}

/**
 * Save a secret. Stores to backend (encrypted) + in-memory cache.
 * Removes legacy memoryStorage key if it exists.
 */
export async function setSecret(category: string, key: string, value: string, label?: string): Promise<boolean> {
    const cacheKey = `${category}:${key}`;
    secretsCache.set(cacheKey, value);

    try {
        const res = await fetchWithCredentials(API_BASE, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ category, key, value, label }),
        });
        if (res.ok) {
            // Clean up legacy memoryStorage key
            const legacyKey = getLegacyKey(category, key);
            if (legacyKey) memoryStorage.removeItem(legacyKey);
            return true;
        }
    } catch {
        // Offline — store in memoryStorage as fallback
        const legacyKey = getLegacyKey(category, key);
        if (legacyKey) memoryStorage.setItem(legacyKey, value);
    }
    return false;
}

/**
 * Delete a secret from backend and cache.
 */
export async function deleteSecret(category: string, key: string): Promise<boolean> {
    const cacheKey = `${category}:${key}`;
    secretsCache.delete(cacheKey);

    // Clean up legacy memoryStorage
    const legacyKey = getLegacyKey(category, key);
    if (legacyKey) memoryStorage.removeItem(legacyKey);

    try {
        const res = await fetchWithCredentials(`${API_BASE}/${encodeURIComponent(category)}/${encodeURIComponent(key)}`, {
            method: 'DELETE',
            credentials: 'include',
        });
        return res.ok;
    } catch {
        return false;
    }
}

/**
 * Batch-load multiple secrets at once (for loading all API keys on settings open).
 */
export async function getSecretsBatch(category: string, keys: string[]): Promise<Record<string, string>> {
    try {
        const res = await fetchWithCredentials(`${API_BASE}/batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ category, keys }),
        });
        if (res.ok) {
            const data = await res.json();
            if (data.success && data.secrets) {
                // Update cache
                for (const [k, v] of Object.entries(data.secrets)) {
                    if (v) secretsCache.set(`${category}:${k}`, v as string);
                }
                return data.secrets;
            }
        }
    } catch {
        // Offline fallback
    }

    // Fallback: try memoryStorage for each key
    const result: Record<string, string> = {};
    for (const key of keys) {
        const legacyKey = getLegacyKey(category, key);
        if (legacyKey) {
            const val = memoryStorage.getItem(legacyKey);
            if (val) {
                result[key] = val;
                secretsCache.set(`${category}:${key}`, val);
            }
        }
    }
    return result;
}

/**
 * Clear the in-memory cache (e.g., on logout).
 */
export function clearSecretsCache(): void {
    secretsCache.clear();
}

// ============================================================================
// LEGACY KEY MAPPING — maps category+key to old memoryStorage keys for migration
// ============================================================================
function getLegacyKey(category: string, key: string): string | null {
    if (category === 'copilot_api_key') {
        return `copilot_apikey_${key}`;
    }
    if (category === 'agent_api_key') {
        return `aiAgentExtension:apiKey:${key}`;
    }
    if (category === 'git_credential') {
        return null; // git creds handled differently 
    }
    return null;
}
