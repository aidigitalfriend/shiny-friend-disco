import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { FetchInterceptor } from '@/components/FetchInterceptor';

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
    <html lang="en" suppressHydrationWarning>
      <body className="text-slate-800" suppressHydrationWarning>
        <FetchInterceptor />
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
