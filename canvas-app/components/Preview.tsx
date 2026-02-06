import React, { useMemo } from 'react';

interface PreviewProps {
  code: string;
}

/**
 * Injects CSP meta tag into HTML code for security
 */
function injectCSP(html: string): string {
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob: https://cdn.tailwindcss.com https://unpkg.com https://fonts.googleapis.com https://fonts.gstatic.com; img-src 'self' data: blob: https: http:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https:;">`;
  
  // Try to inject after <head>
  if (html.includes('<head>')) {
    return html.replace('<head>', `<head>\n${cspMeta}`);
  }
  // Try to inject after <html>
  if (html.includes('<html')) {
    return html.replace(/<html[^>]*>/, `$&\n<head>${cspMeta}</head>`);
  }
  // Prepend if no head/html tags
  return `<!DOCTYPE html><html><head>${cspMeta}</head><body>${html}</body></html>`;
}

/**
 * Basic code validation - checks for obviously malicious patterns
 */
function validateCode(code: string): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  
  // Check for potential XSS attack vectors that shouldn't be in generated apps
  const dangerousPatterns = [
    { pattern: /document\.cookie/gi, issue: 'Cookie access detected' },
    { pattern: /localStorage\.getItem\(['"](?!gencraft)/gi, issue: 'Suspicious localStorage access' },
    { pattern: /window\.opener/gi, issue: 'Window opener access detected' },
    { pattern: /postMessage\([^,]+,\s*['"][*]/gi, issue: 'Unsafe postMessage detected' },
    { pattern: /eval\s*\(/gi, issue: 'eval() usage detected' },
    { pattern: /Function\s*\(/gi, issue: 'Function constructor detected' },
    { pattern: /<script[^>]*src=["'](?!https:\/\/cdn\.|https:\/\/unpkg\.)/gi, issue: 'External script from untrusted source' },
  ];
  
  for (const { pattern, issue } of dangerousPatterns) {
    if (pattern.test(code)) {
      issues.push(issue);
    }
  }
  
  return { valid: issues.length === 0, issues };
}

const Preview: React.FC<PreviewProps> = ({ code }) => {
  // Process code with CSP injection and validation
  const { secureCode, validationIssues } = useMemo(() => {
    if (!code) return { secureCode: '', validationIssues: [] };
    
    const validation = validateCode(code);
    const processed = injectCSP(code);
    
    return { 
      secureCode: processed, 
      validationIssues: validation.issues 
    };
  }, [code]);

  if (!code) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl m-4">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-16 w-16 mb-4 opacity-20"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1}
            d="M9.75 17L9 21h6l-.75-4M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
        <p className="text-lg font-medium">Your preview will appear here</p>
        <p className="text-sm">Describe your app idea and click "Generate"</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-white shadow-sm overflow-hidden flex flex-col">
      <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 border-b text-xs text-gray-500">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-400"></div>
          <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
          <div className="w-3 h-3 rounded-full bg-green-400"></div>
        </div>
        <div className="flex-1 text-center font-mono opacity-60 truncate">
          localhost:3000/generated-app
        </div>
        {validationIssues.length > 0 && (
          <div className="flex items-center gap-1 text-amber-600" title={validationIssues.join(', ')}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="text-[10px]">{validationIssues.length} warning{validationIssues.length > 1 ? 's' : ''}</span>
          </div>
        )}
      </div>
      {/* SECURE: Using srcdoc instead of document.write, removed allow-same-origin */}
      <iframe
        title="App Preview"
        className="w-full h-full border-none"
        sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads"
        srcDoc={secureCode}
      />
    </div>
  );
};

export default Preview;
