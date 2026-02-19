'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Cookie, Shield, X, ChevronDown, ChevronUp, Settings } from 'lucide-react';

/* ───────────────────────────────────────────────────────────────
   Cookie categories — matches what's listed in the Cookie Policy
   ─────────────────────────────────────────────────────────────── */
interface CookiePreferences {
  necessary: boolean;   // Always true — session, auth, CSRF
  analytics: boolean;   // visitorId, sessionId tracking
  functional: boolean;  // theme_preference, language, agent_preferences, voice_settings
}

const DEFAULT_PREFERENCES: CookiePreferences = {
  necessary: true,
  analytics: false,
  functional: false,
};

const ACCEPT_ALL: CookiePreferences = {
  necessary: true,
  analytics: true,
  functional: true,
};

/* ───────────────────────────────────────────────────────────────
   API helpers
   ─────────────────────────────────────────────────────────────── */
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://api.onelastai.co';

async function saveConsent(prefs: CookiePreferences): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/cookie-consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ consent: prefs }),
    });
  } catch {
    // Silently fail — cookie_consent cookie is the source of truth
  }
}

async function loadConsent(): Promise<CookiePreferences | null> {
  try {
    const res = await fetch(`${API_BASE}/api/cookie-consent`, {
      credentials: 'include',
    });
    const data = await res.json();
    if (data?.consent) {
      const parsed = typeof data.consent === 'string'
        ? JSON.parse(data.consent)
        : data.consent;
      if (typeof parsed === 'object' && 'necessary' in parsed) return parsed;
      // Legacy "accepted" string
      if (parsed === 'accepted') return ACCEPT_ALL;
    }
  } catch {
    // Fall back to checking the raw cookie client-side
    if (typeof document !== 'undefined') {
      const match = document.cookie
        .split('; ')
        .find((c) => c.startsWith('cookie_consent='));
      if (match) {
        const val = decodeURIComponent(match.split('=')[1]);
        try {
          const obj = JSON.parse(val);
          if (typeof obj === 'object' && 'necessary' in obj) return obj;
          if (val === 'accepted') return ACCEPT_ALL;
        } catch {
          if (val === 'accepted') return ACCEPT_ALL;
        }
      }
    }
  }
  return null;
}

/* ───────────────────────────────────────────────────────────────
   Preference toggle row
   ─────────────────────────────────────────────────────────────── */
function Toggle({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`
        relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent
        transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2
        ${disabled ? 'opacity-60 cursor-not-allowed' : ''}
        ${checked ? 'bg-gradient-to-r from-brand-500 to-accent-500' : 'bg-neural-300'}
      `}
    >
      <span
        className={`
          pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md ring-0
          transition-transform duration-200 ease-in-out
          ${checked ? 'translate-x-5' : 'translate-x-0'}
        `}
      />
    </button>
  );
}

interface CategoryRowProps {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}

function CategoryRow({ label, description, checked, disabled, onChange }: CategoryRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-neural-800">{label}</p>
        <p className="text-xs text-neural-500 mt-0.5 leading-relaxed">{description}</p>
      </div>
      <Toggle checked={checked} disabled={disabled} onChange={onChange} />
    </div>
  );
}

/* ───────────────────────────────────────────────────────────────
   Main component
   ─────────────────────────────────────────────────────────────── */
export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [prefs, setPrefs] = useState<CookiePreferences>(DEFAULT_PREFERENCES);
  const [saving, setSaving] = useState(false);

  // Check existing consent on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const existing = await loadConsent();
      if (cancelled) return;
      if (existing) {
        // Already consented — don't show the banner
        setPrefs(existing);
        setVisible(false);
      } else {
        // No consent yet — show banner after short delay for UX
        const timer = setTimeout(() => !cancelled && setVisible(true), 800);
        return () => clearTimeout(timer);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Listen for "open-cookie-preferences" events (from cookie policy page)
  useEffect(() => {
    const handler = () => {
      setExpanded(true);
      setVisible(true);
    };
    window.addEventListener('open-cookie-preferences', handler);
    return () => window.removeEventListener('open-cookie-preferences', handler);
  }, []);

  const handleSave = useCallback(async (overridePrefs?: CookiePreferences) => {
    const toSave = overridePrefs || prefs;
    setSaving(true);
    await saveConsent(toSave);
    setPrefs(toSave);
    setSaving(false);
    setVisible(false);
  }, [prefs]);

  const acceptAll = useCallback(() => handleSave(ACCEPT_ALL), [handleSave]);
  const rejectOptional = useCallback(() => handleSave({ necessary: true, analytics: false, functional: false }), [handleSave]);

  if (!visible) return null;

  return (
    <>
      {/* Backdrop — subtle, dismissible by clicking outside only when collapsed */}
      <div
        className="fixed inset-0 bg-black/10 backdrop-blur-[2px] z-[9998] transition-opacity duration-300"
        aria-hidden
      />

      {/* Banner */}
      <div
        role="dialog"
        aria-label="Cookie consent"
        aria-modal="true"
        className="fixed bottom-0 inset-x-0 z-[9999] animate-slide-up"
      >
        <div className="max-w-4xl mx-auto px-4 pb-4 sm:pb-6">
          <div className="relative bg-white rounded-2xl shadow-large border border-neural-200 overflow-hidden">
            {/* Gradient accent bar */}
            <div className="h-1 bg-gradient-to-r from-brand-500 via-accent-500 to-brand-600" />

            <div className="p-5 sm:p-6">
              {/* Header row */}
              <div className="flex items-start gap-3">
                <div className="shrink-0 mt-0.5 flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-brand-50 to-accent-50 border border-brand-100">
                  <Cookie className="w-5 h-5 text-brand-600" />
                </div>

                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-neural-900 leading-tight">
                    We value your privacy
                  </h2>
                  <p className="text-sm text-neural-600 mt-1 leading-relaxed">
                    We use cookies to keep you signed in, remember your preferences, and improve our platform.
                    You can choose which types of cookies you&apos;d like to allow.{' '}
                    <Link
                      href="/legal/cookie-policy"
                      className="text-brand-600 hover:text-brand-700 font-medium underline underline-offset-2 decoration-brand-200 hover:decoration-brand-400 transition-colors"
                    >
                      Read our Cookie Policy
                    </Link>
                  </p>
                </div>

                {/* Close btn — reject optional */}
                <button
                  onClick={rejectOptional}
                  className="shrink-0 p-1.5 -mt-1 -mr-1 text-neural-400 hover:text-neural-600 hover:bg-neural-100 rounded-lg transition-colors"
                  aria-label="Reject optional cookies"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Cookie preferences detail panel */}
              {expanded && (
                <div className="mt-5 pt-5 border-t border-neural-200 animate-fade-in">
                  <div className="flex items-center gap-2 mb-3">
                    <Settings className="w-4 h-4 text-brand-600" />
                    <h3 className="text-sm font-bold text-neural-800">Cookie Preferences</h3>
                  </div>

                  <div className="divide-y divide-neural-100">
                    <CategoryRow
                      label="Strictly Necessary"
                      description="Essential for sign-in, security, and core functionality. These cannot be disabled."
                      checked={true}
                      disabled
                      onChange={() => {}}
                    />
                    <CategoryRow
                      label="Analytics"
                      description="Help us understand how visitors use our site so we can improve the experience."
                      checked={prefs.analytics}
                      onChange={(v) => setPrefs((p) => ({ ...p, analytics: v }))}
                    />
                    <CategoryRow
                      label="Functional"
                      description="Remember your theme, language, favorite agents, and voice settings across sessions."
                      checked={prefs.functional}
                      onChange={(v) => setPrefs((p) => ({ ...p, functional: v }))}
                    />
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                {/* Customize toggle */}
                <button
                  onClick={() => setExpanded((e) => !e)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-neural-600 hover:text-brand-600 bg-neural-50 hover:bg-brand-50 border border-neural-200 hover:border-brand-200 rounded-lg transition-all duration-200"
                >
                  <Settings className="w-4 h-4" />
                  <span>{expanded ? 'Hide preferences' : 'Customize'}</span>
                  {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                </button>

                <div className="flex-1" />

                {/* Reject optional */}
                <button
                  onClick={rejectOptional}
                  disabled={saving}
                  className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-neural-700 bg-white hover:bg-neural-50 border-2 border-neural-200 hover:border-neural-300 rounded-lg shadow-soft hover:shadow-medium transition-all duration-200"
                >
                  Reject Optional
                </button>

                {/* Accept selected / Accept all */}
                <button
                  onClick={expanded ? () => handleSave() : acceptAll}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-brand-500 to-accent-500 hover:from-brand-600 hover:to-accent-600 rounded-lg shadow-medium hover:shadow-large focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 transition-all duration-300 transform hover:scale-[1.02]"
                >
                  <Shield className="w-4 h-4" />
                  {saving ? 'Saving…' : expanded ? 'Save Preferences' : 'Accept All'}
                </button>
              </div>

              {/* Compliance line */}
              <p className="text-[10px] text-neural-400 mt-3 text-center sm:text-left leading-snug">
                Compliant with GDPR, CCPA/CPRA, ePrivacy Directive, PDPA (Thailand &amp; Singapore) &amp; UAE PDPL.
                Strictly necessary cookies are always active.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ───────────────────────────────────────────────────────────────
   Exported helper — lets cookie-policy page open the banner
   ─────────────────────────────────────────────────────────────── */
export function openCookiePreferences() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('open-cookie-preferences'));
  }
}
