/**
 * SUBDOMAIN PICKER
 * Modal for choosing a subdomain before deployment
 * Real-time availability checking via /api/canvas-builder/subdomains/check
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { projectService } from '../../services/projectService';

// ============================================
// PROPS
// ============================================

interface SubdomainPickerProps {
  projectName: string;
  currentSubdomain?: string;
  isDeploying: boolean;
  onDeploy: (subdomain: string) => void;
  onClose: () => void;
}

// ============================================
// COMPONENT
// ============================================

export const SubdomainPicker: React.FC<SubdomainPickerProps> = ({
  projectName,
  currentSubdomain,
  isDeploying,
  onDeploy,
  onClose,
}) => {
  const defaultSubdomain = currentSubdomain || slugify(projectName);
  const [subdomain, setSubdomain] = useState(defaultSubdomain);
  const [isChecking, setIsChecking] = useState(false);
  const [availability, setAvailability] = useState<{
    available: boolean;
    suggestion?: string;
    checked: boolean;
  }>({ available: false, checked: false });
  const [error, setError] = useState('');
  const checkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Validate subdomain format
  const isValidFormat = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(subdomain);
  const hasErrors = subdomain.length > 0 && (!isValidFormat || subdomain.length < 3);

  // Auto-check availability on subdomain change (debounced)
  useEffect(() => {
    if (checkTimerRef.current) clearTimeout(checkTimerRef.current);

    if (!subdomain || subdomain.length < 3 || !isValidFormat) {
      setAvailability({ available: false, checked: false });
      return;
    }

    setIsChecking(true);
    checkTimerRef.current = setTimeout(async () => {
      try {
        const result = await projectService.checkSubdomain(subdomain);
        setAvailability({
          available: result.available,
          suggestion: result.suggestion,
          checked: true,
        });
        setError('');
      } catch (err: any) {
        // If backend is unavailable, assume available (offline mode)
        setAvailability({ available: true, checked: true });
        setError('');
      } finally {
        setIsChecking(false);
      }
    }, 500);

    return () => {
      if (checkTimerRef.current) clearTimeout(checkTimerRef.current);
    };
  }, [subdomain, isValidFormat]);

  const handleDeploy = useCallback(() => {
    if (!subdomain || !isValidFormat || isDeploying) return;
    onDeploy(subdomain);
  }, [subdomain, isValidFormat, isDeploying, onDeploy]);

  const handleInputChange = useCallback((value: string) => {
    // Auto-format: lowercase, replace spaces with hyphens, remove invalid chars
    const formatted = value
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/--+/g, '-')
      .slice(0, 30);
    setSubdomain(formatted);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-[#0f0f19] border border-white/[0.08] rounded-2xl shadow-2xl shadow-violet-500/10 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Deploy Project</h2>
              <p className="text-sm text-gray-500">Choose a subdomain for your app</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-5 space-y-5">
          {/* Subdomain Input */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Subdomain</label>
            <div className="flex items-center">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={subdomain}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && availability.available && !isDeploying) handleDeploy();
                    if (e.key === 'Escape') onClose();
                  }}
                  placeholder="my-awesome-app"
                  className={`w-full px-4 py-3 bg-white/[0.04] border rounded-l-xl text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-2 transition-colors font-mono text-sm ${
                    hasErrors
                      ? 'border-red-500/40 focus:ring-red-500/30'
                      : availability.checked && availability.available
                        ? 'border-emerald-500/40 focus:ring-emerald-500/30'
                        : availability.checked && !availability.available
                          ? 'border-red-500/40 focus:ring-red-500/30'
                          : 'border-white/[0.08] focus:ring-violet-500/40'
                  }`}
                  autoFocus
                />
                {/* Status indicator */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {isChecking ? (
                    <svg className="w-4 h-4 animate-spin text-gray-500" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : availability.checked && availability.available ? (
                    <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : availability.checked && !availability.available ? (
                    <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : null}
                </div>
              </div>
              <div className="px-4 py-3 bg-white/[0.02] border border-l-0 border-white/[0.08] rounded-r-xl text-xs text-gray-500 font-mono whitespace-nowrap">
                .apps.onelastai.co
              </div>
            </div>

            {/* Validation Messages */}
            <div className="mt-2 min-h-[20px]">
              {hasErrors && subdomain.length >= 1 && (
                <p className="text-xs text-red-400">
                  {subdomain.length < 3
                    ? 'Must be at least 3 characters'
                    : 'Only lowercase letters, numbers, and hyphens allowed'}
                </p>
              )}
              {availability.checked && availability.available && !hasErrors && (
                <p className="text-xs text-emerald-400">✓ This subdomain is available</p>
              )}
              {availability.checked && !availability.available && !hasErrors && (
                <p className="text-xs text-red-400">
                  This subdomain is taken
                  {availability.suggestion && (
                    <> — try <button onClick={() => setSubdomain(availability.suggestion!)} className="text-violet-400 hover:text-violet-300 underline">{availability.suggestion}</button></>
                  )}
                </p>
              )}
              {error && <p className="text-xs text-red-400">{error}</p>}
            </div>
          </div>

          {/* Preview URL */}
          <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl px-4 py-3">
            <p className="text-xs text-gray-500 mb-1">Your app will be available at:</p>
            <p className="text-sm font-mono text-violet-400">
              https://{subdomain || '...'}.apps.onelastai.co
            </p>
          </div>

          {/* Info */}
          <div className="flex items-start gap-3 text-xs text-gray-500">
            <svg className="w-4 h-4 mt-0.5 text-gray-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p>
              Your project will be deployed as a static site with SSL enabled.
              You can change or remove the deployment at any time.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/[0.06] flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-500 hover:text-gray-300 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleDeploy}
            disabled={!subdomain || !isValidFormat || !availability.available || isDeploying || isChecking}
            className="px-6 py-2.5 text-sm font-semibold bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl hover:from-violet-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-violet-500/20 transition-all"
          >
            {isDeploying ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Deploying...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Deploy Now
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Utility: slugify project name ──
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/--+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);
}

export default SubdomainPicker;
