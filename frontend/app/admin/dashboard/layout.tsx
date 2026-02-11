'use client';

import { useState, useEffect, ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Eye,
  Globe,
  Activity,
  MessageSquare,
  Wrench,
  CreditCard,
  Shield,
  Server,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search,
  Menu,
  X,
  Clock,
  Zap,
  BarChart3,
  ScrollText,
} from 'lucide-react';

const NAV_ITEMS = [
  {
    label: 'Overview',
    href: '/admin/dashboard',
    icon: LayoutDashboard,
    description: 'Real-time overview & KPIs',
  },
  {
    label: 'Visitors',
    href: '/admin/dashboard/visitors',
    icon: Eye,
    description: 'Visitor tracking & sessions',
  },
  {
    label: 'Users',
    href: '/admin/dashboard/users',
    icon: Users,
    description: 'User management & roles',
  },
  {
    label: 'Page Views',
    href: '/admin/dashboard/pageviews',
    icon: BarChart3,
    description: 'Content & page analytics',
  },
  {
    label: 'API Monitor',
    href: '/admin/dashboard/api',
    icon: Server,
    description: 'API usage & response times',
  },
  {
    label: 'Chats',
    href: '/admin/dashboard/chats',
    icon: MessageSquare,
    description: 'Chat analytics & tokens',
  },
  {
    label: 'Tools',
    href: '/admin/dashboard/tools',
    icon: Wrench,
    description: 'Tool usage analytics',
  },
  {
    label: 'Events',
    href: '/admin/dashboard/events',
    icon: Zap,
    description: 'User events & activity',
  },
  {
    label: 'Revenue',
    href: '/admin/dashboard/revenue',
    icon: CreditCard,
    description: 'Transactions & revenue',
  },
  {
    label: 'Geographic',
    href: '/admin/dashboard/geo',
    icon: Globe,
    description: 'Location & device breakdown',
  },
  {
    label: 'Activity Log',
    href: '/admin/dashboard/activity',
    icon: ScrollText,
    description: 'Real-time activity feed',
  },
  {
    label: 'System Health',
    href: '/admin/dashboard/health',
    icon: Activity,
    description: 'Server & database health',
  },
];

export default function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [authenticated, setAuthenticated] = useState(false);
  const [adminName, setAdminName] = useState('Admin');

  // Auth check — uses the same session as the rest of the app
  useEffect(() => {
    async function checkAdmin() {
      try {
        // First check localStorage for quick UI (same as AuthContext)
        const stored = localStorage.getItem('auth_user');
        if (stored) {
          const user = JSON.parse(stored);
          if (user.role === 'admin') {
            setAdminName(user.name || user.email || 'Admin');
            setAuthenticated(true);
          } else {
            // Logged in but not admin
            router.replace('/');
            return;
          }
        }

        // Always verify with server (HttpOnly cookie sent automatically)
        const res = await fetch('/api/auth/verify', {
          method: 'POST',
          credentials: 'include',
        });
        const data = await res.json();

        if (!data.valid || !data.user) {
          // Not logged in — redirect to normal login
          router.replace('/auth/login?redirect=/admin/dashboard');
          return;
        }

        if (data.user.role !== 'admin') {
          // Logged in but not admin
          router.replace('/');
          return;
        }

        setAdminName(data.user.name || data.user.email || 'Admin');
        setAuthenticated(true);
      } catch {
        router.replace('/auth/login?redirect=/admin/dashboard');
      }
    }
    checkAdmin();
  }, [router]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 flex flex-col
          bg-[#0d0d10] border-r border-white/[0.06] transition-all duration-300
          ${collapsed ? 'w-[68px]' : 'w-[260px]'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 h-16 border-b border-white/[0.06] shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-sm font-bold shrink-0">
            OL
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">
                Admin Dashboard
              </p>
              <p className="text-[10px] text-gray-500">One Last AI</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5 scrollbar-thin scrollbar-thumb-white/5">
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin/dashboard' &&
                pathname?.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive
                    ? 'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                    : 'text-gray-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive
                      ? 'text-violet-400'
                      : 'text-gray-500 group-hover:text-gray-300'
                  }`}
                />
                {!collapsed && (
                  <div className="overflow-hidden">
                    <span className="block truncate">{item.label}</span>
                  </div>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <div className="border-t border-white/[0.06] p-2 hidden lg:block">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-14 border-b border-white/[0.06] bg-[#0d0d10]/80 backdrop-blur-sm flex items-center justify-between px-4 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-white/[0.06] text-gray-400"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Clock className="w-3.5 h-3.5" />
              <span className="font-mono">
                {currentTime.toLocaleString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="text-xs text-gray-500 hover:text-gray-300 px-3 py-1.5 rounded-lg hover:bg-white/[0.04] transition-colors"
            >
              ← Back to Site
            </Link>
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-[10px] font-bold">
              A
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
