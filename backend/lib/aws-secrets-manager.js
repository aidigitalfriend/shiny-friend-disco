/**
 * AWS SECRETS MANAGER SERVICE
 * Fetches and caches secrets from AWS Secrets Manager
 * Falls back to environment variables for local development
 */

let SecretsManagerClient, GetSecretValueCommand;
let awsSdkAvailable = false;

// Try to load AWS SDK - it's optional
try {
  const awsSecretsManager = await import("@aws-sdk/client-secrets-manager");
  SecretsManagerClient = awsSecretsManager.SecretsManagerClient;
  GetSecretValueCommand = awsSecretsManager.GetSecretValueCommand;
  awsSdkAvailable = true;
} catch (e) {
  console.log('[AWS Secrets] @aws-sdk/client-secrets-manager not installed - using env vars only');
}

const SECRET_NAME = process.env.AWS_SECRET_NAME || "onelastai";
const AWS_REGION = process.env.AWS_REGION || "ap-southeast-1";

// Cache for secrets
let cachedSecrets = null;
let secretsLoadedAt = null;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

// Create client lazily to avoid errors if AWS credentials aren't configured
let client = null;

const getClient = () => {
  if (!awsSdkAvailable) {
    return null;
  }
  if (!client) {
    client = new SecretsManagerClient({
      region: AWS_REGION,
    });
  }
  return client;
};

/**
 * Fetch secrets from AWS Secrets Manager
 * @returns {Promise<Object>} Parsed secrets object
 */
export async function fetchSecrets() {
  // If AWS SDK not available, just return null (use env vars)
  if (!awsSdkAvailable) {
    console.log("[Secrets] AWS SDK not available - using environment variables");
    return null;
  }

  // Check cache first
  if (cachedSecrets && secretsLoadedAt) {
    const age = Date.now() - secretsLoadedAt;
    if (age < CACHE_TTL_MS) {
      return cachedSecrets;
    }
  }

  try {
    const response = await getClient().send(
      new GetSecretValueCommand({
        SecretId: SECRET_NAME,
        VersionStage: "AWSCURRENT",
      })
    );

    if (response.SecretString) {
      cachedSecrets = JSON.parse(response.SecretString);
      secretsLoadedAt = Date.now();
      console.log(`[Secrets] Loaded secrets from AWS Secrets Manager (${SECRET_NAME})`);
      return cachedSecrets;
    }

    throw new Error("SecretString is empty");
  } catch (error) {
    console.error(`[Secrets] Failed to fetch from AWS:`, error.message);
    
    // Fall back to environment variables
    console.log("[Secrets] Using environment variables as fallback");
    return null;
  }
}

/**
 * Get a specific secret value
 * Falls back to environment variable if AWS secret not available
 * @param {string} key - The secret key
 * @param {string} defaultValue - Default value if not found
 * @returns {Promise<string>} The secret value
 */
export async function getSecret(key, defaultValue = "") {
  try {
    const secrets = await fetchSecrets();
    if (secrets && secrets[key] !== undefined) {
      return secrets[key];
    }
  } catch (error) {
    // Fallback to env var
  }
  
  return process.env[key] || defaultValue;
}

/**
 * Get multiple secrets at once
 * @param {string[]} keys - Array of secret keys
 * @returns {Promise<Object>} Object with key-value pairs
 */
export async function getSecrets(keys) {
  const result = {};
  const secrets = await fetchSecrets().catch(() => null);
  
  for (const key of keys) {
    if (secrets && secrets[key] !== undefined) {
      result[key] = secrets[key];
    } else {
      result[key] = process.env[key] || "";
    }
  }
  
  return result;
}

/**
 * Load all secrets into process.env
 * Call this early in app startup
 * @returns {Promise<void>}
 */
export async function loadSecretsToEnv() {
  try {
    const secrets = await fetchSecrets();
    if (secrets) {
      let loadedCount = 0;
      for (const [key, value] of Object.entries(secrets)) {
        // Don't override existing env vars unless they're empty
        if (!process.env[key] || process.env[key] === "") {
          process.env[key] = String(value);
          loadedCount++;
        }
      }
      console.log(`[Secrets] Loaded ${loadedCount} secrets into environment`);
    }
  } catch (error) {
    if (process.env.NODE_ENV === "production") {
      console.error("[Secrets] CRITICAL: Failed to load secrets in production:", error.message);
      // In production, you might want to exit or handle this differently
      // process.exit(1);
    } else {
      console.warn("[Secrets] Running without AWS secrets (using .env)");
    }
  }
}

/**
 * Clear the secrets cache
 * Useful for forcing a refresh
 */
export function clearSecretsCache() {
  cachedSecrets = null;
  secretsLoadedAt = null;
  console.log("[Secrets] Cache cleared");
}

/**
 * Check if AWS Secrets Manager is configured and accessible
 * @returns {Promise<boolean>}
 */
export async function isSecretsManagerAvailable() {
  try {
    await fetchSecrets();
    return true;
  } catch {
    return false;
  }
}

export default {
  fetchSecrets,
  getSecret,
  getSecrets,
  loadSecretsToEnv,
  clearSecretsCache,
  isSecretsManagerAvailable,
};
