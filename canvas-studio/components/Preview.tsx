import React, { useEffect, useRef } from 'react';

interface PreviewProps {
  code: string;
}

const Preview: React.FC<PreviewProps> = ({ code }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (iframeRef.current && code) {
      const doc = iframeRef.current.contentWindow?.document;
      if (doc) {
        // Inject error bridge before writing code
        const errorBridge = `<script>
          window.onerror = function(msg, src, line, col, err) {
            window.parent.postMessage({ type: 'preview-error', error: { message: String(msg), source: src, line: line, col: col, stack: err && err.stack } }, '*');
          };
          window.addEventListener('unhandledrejection', function(e) {
            window.parent.postMessage({ type: 'preview-error', error: { message: 'Unhandled Promise: ' + (e.reason && e.reason.message || String(e.reason)) } }, '*');
          });
        <\/script>`;
        doc.open();
        doc.write(errorBridge + code);
        doc.close();
      }
    }
  }, [code]);

  if (!code) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-[#0a0a0a] border-2 border-dashed border-cyan-900/30 rounded-xl m-4">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-16 w-16 mb-4 opacity-20 text-cyan-400"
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
        <p className="text-sm text-gray-600">Describe your app idea and click "Generate"</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#0a0a0a] shadow-sm overflow-hidden flex flex-col">
      <div className="flex items-center gap-2 px-4 py-2 bg-[#111] border-b border-cyan-900/30 text-xs text-gray-500">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-400"></div>
          <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
          <div className="w-3 h-3 rounded-full bg-green-400"></div>
        </div>
        <div className="flex-1 text-center font-mono opacity-60 truncate text-cyan-400/60">
          localhost:3000/generated-app
        </div>
      </div>
      <iframe
        ref={iframeRef}
        title="App Preview"
        className="w-full h-full border-none"
        sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads"
      />
    </div>
  );
};

export default Preview;
