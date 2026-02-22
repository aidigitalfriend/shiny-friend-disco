import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';

export const metadata: Metadata = {
  title: 'AI Studio Demo — One Last AI',
  description: 'Try the AI Studio demo — chat with multiple AI providers for free. No login required.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* Intercept fetch() calls so /api/... gets prefixed with basePath */}
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            var _f = window.fetch;
            window.fetch = function(input, init) {
              if (typeof input === 'string' && input.startsWith('/api/')) {
                input = '/ai-studio-demo' + input;
              }
              return _f.call(this, input, init);
            };
          })();
        `}} />
      </head>
      <body className="bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
