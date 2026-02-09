'use client';

import { useState, useRef, useEffect } from 'react';
import {
  PlusIcon,
  TrashIcon,
  ChatBubbleLeftIcon,
  PencilIcon,
  CheckIcon,
  EllipsisVerticalIcon,
  ArrowDownTrayIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  SparklesIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import Image from 'next/image';
import { FormattedDate } from '@/components/FormattedDateTime';

interface ChatSession {
  id: string;
  name: string;
  lastMessage?: string;
  messageCount?: number;
  updatedAt?: Date;
}

interface ChatSessionSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  agentId: string;
  agentName: string;
  agentIcon?: string;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newName: string) => void;
  onExportSession?: (id: string) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  theme?: 'default' | 'neural';
}

export default function ChatSessionSidebar({
  sessions,
  activeSessionId,
  agentId,
  agentName,
  agentIcon = '🤖',
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onRenameSession,
  onExportSession,
  isCollapsed = false,
  onToggleCollapse,
  theme = 'default',
}: ChatSessionSidebarProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus input when renaming
  useEffect(() => {
    if (renamingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [renamingId]);

  const handleRenameStart = (session: ChatSession) => {
    setRenamingId(session.id);
    setRenameValue(session.name);
    setOpenMenuId(null);
  };

  const handleRenameConfirm = () => {
    if (renamingId && renameValue.trim()) {
      onRenameSession(renamingId, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue('');
  };

  const handleRenameCancel = () => {
    setRenamingId(null);
    setRenameValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleRenameConfirm();
    if (e.key === 'Escape') handleRenameCancel();
  };

  // ── Collapsed state ────────────────────────────────────
  if (isCollapsed) {
    return (
      <div className="w-12 flex-shrink-0 flex flex-col border-r bg-gray-50 border-neural-200 transition-all duration-300">
        {/* Company Logo - Collapsed */}
        <div className="p-2 flex justify-center border-b border-neural-100">
          <Image
            src="/images/logos/company-logo.png"
            alt="OnelastAI"
            width={24}
            height={24}
            className="object-contain"
          />
        </div>

        {/* Toggle button */}
        <button
          onClick={onToggleCollapse}
          className="p-3 hover:bg-neural-100 transition-colors"
          title="Expand sidebar"
        >
          <ChevronRightIcon className="w-5 h-5 text-neural-500" />
        </button>

        {/* New chat button */}
        <button
          onClick={onNewChat}
          className="p-3 hover:bg-neural-100 transition-colors"
          title="New chat"
        >
          <PlusIcon className="w-5 h-5 text-brand-500" />
        </button>

        {/* Session indicators */}
        <div className="flex-1 py-2 space-y-1">
          {sessions.slice(0, 8).map((session) => (
            <button
              key={session.id}
              onClick={() => onSelectSession(session.id)}
              className="w-full p-2 flex justify-center"
              title={session.name}
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  session.id === activeSessionId
                    ? 'bg-brand-500'
                    : 'bg-neural-300'
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-72 flex-shrink-0 flex flex-col h-full border-r bg-gray-50 border-neural-200 transition-all duration-300">
      {/* ── Company Logo Header ─────────────────────────── */}
      <div className="px-4 py-3 border-b border-neural-100 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Image
            src="/images/logos/company-logo.png"
            alt="OnelastAI"
            width={28}
            height={28}
            className="object-contain"
          />
          <p className="text-[11px] text-neural-500">AI Digital Friend</p>
        </div>
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg transition-colors hover:bg-neural-100"
            title="Collapse sidebar"
          >
            <ChevronLeftIcon className="w-4 h-4 text-neural-500" />
          </button>
        )}
      </div>

      {/* ── Agent Header ────────────────────────────────── */}
      <div className="p-4 flex-shrink-0 bg-white border-b border-neural-100">
        {/* Agent info card */}
        <div className="bg-gradient-to-r from-brand-600 to-accent-600 rounded-2xl p-4 mb-3">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">{agentIcon}</span>
            <div>
              <h3 className="font-bold text-white">{agentName}</h3>
              <p className="text-xs text-white/70">
                {sessions.length} conversation{sessions.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>

        {/* New Chat Button */}
        <button
          onClick={onNewChat}
          className="w-full py-2.5 px-4 rounded-xl font-medium transition-all flex items-center justify-center space-x-2 bg-gradient-to-r from-brand-500 to-accent-500 hover:from-brand-600 hover:to-accent-600 text-white shadow-sm hover:shadow-md"
        >
          <SparklesIcon className="w-4 h-4" />
          <span>New Conversation</span>
        </button>

        {/* Search Bar */}
        <div className="mt-3">
          {isSearchOpen ? (
            <div className="flex items-center space-x-2">
              <div className="flex-1 flex items-center rounded-xl px-3 py-2 bg-neural-50 border border-neural-200 focus-within:border-brand-300 transition-colors">
                <MagnifyingGlassIcon className="w-4 h-4 mr-2 text-neural-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chats..."
                  className="flex-1 bg-transparent outline-none text-sm text-neural-800 placeholder:text-neural-400"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="p-0.5 rounded hover:bg-neural-100"
                    title="Clear search"
                  >
                    <XMarkIcon className="w-4 h-4 text-neural-400" />
                  </button>
                )}
              </div>
              <button
                onClick={() => {
                  setIsSearchOpen(false);
                  setSearchQuery('');
                }}
                className="p-2 rounded-lg hover:bg-neural-100 text-neural-500"
                title="Close search"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setIsSearchOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 100);
              }}
              className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-xl transition-colors bg-neural-50 hover:bg-neural-100 text-neural-500 hover:text-neural-700 border border-neural-200"
            >
              <MagnifyingGlassIcon className="w-4 h-4" />
              <span className="text-sm">Search conversations</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Sessions List ───────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
        {(() => {
          // Filter sessions based on search query
          const filteredSessions = searchQuery
            ? sessions.filter(
                (s) =>
                  s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  s.lastMessage
                    ?.toLowerCase()
                    .includes(searchQuery.toLowerCase())
              )
            : sessions;

          if (sessions.length === 0) {
            return (
              <div className="text-center py-8 text-neural-400">
                <ChatBubbleLeftIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No conversations yet</p>
                <p className="text-xs mt-1">Start a new chat to begin</p>
              </div>
            );
          }

          if (filteredSessions.length === 0) {
            return (
              <div className="text-center py-8 text-neural-400">
                <MagnifyingGlassIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No matching conversations</p>
                <p className="text-xs mt-1">Try a different search term</p>
              </div>
            );
          }

          return filteredSessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const isRenaming = renamingId === session.id;

            return (
              <div
                key={session.id}
                className={`group rounded-xl border p-3 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-brand-50 border-brand-300 shadow-sm'
                    : 'bg-white border-neural-100 hover:shadow-sm hover:border-brand-200'
                }`}
                onClick={() => !isRenaming && onSelectSession(session.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    {isRenaming ? (
                      <input
                        ref={inputRef}
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={handleRenameConfirm}
                        placeholder="Rename conversation"
                        className="w-full px-2 py-1 rounded-lg text-sm border bg-white border-brand-300 text-neural-800 focus:outline-none focus:ring-2 focus:ring-brand-200"
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <>
                        <h4 className={`font-medium text-sm truncate ${isActive ? 'text-brand-700' : 'text-neural-800'}`}>
                          {session.name}
                        </h4>
                        {session.lastMessage && (
                          <p className="text-xs truncate mt-0.5 text-neural-500">
                            {session.lastMessage}
                          </p>
                        )}
                        <div className="flex items-center space-x-2 mt-1.5 text-xs text-neural-400">
                          {session.messageCount !== undefined && (
                            <span>{session.messageCount} messages</span>
                          )}
                          {session.updatedAt && (
                            <span className="flex items-center space-x-1">
                              <ClockIcon className="w-3 h-3" />
                              <FormattedDate date={session.updatedAt} />
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Action Menu */}
                  {!isRenaming && (
                    <div
                      className="relative ml-2"
                      ref={openMenuId === session.id ? menuRef : null}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(
                            openMenuId === session.id ? null : session.id
                          );
                        }}
                        className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-neural-100"
                        title="More options"
                      >
                        <EllipsisVerticalIcon className="w-4 h-4 text-neural-500" />
                      </button>

                      {openMenuId === session.id && (
                        <div className="absolute right-0 top-full mt-1 w-36 rounded-xl shadow-lg border z-50 py-1 bg-white border-neural-100">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRenameStart(session);
                            }}
                            className="w-full px-3 py-2 text-left text-sm flex items-center space-x-2 hover:bg-neural-50 text-neural-700"
                          >
                            <PencilIcon className="w-4 h-4" />
                            <span>Rename</span>
                          </button>
                          {onExportSession && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onExportSession(session.id);
                                setOpenMenuId(null);
                              }}
                              className="w-full px-3 py-2 text-left text-sm flex items-center space-x-2 hover:bg-neural-50 text-neural-700"
                            >
                              <ArrowDownTrayIcon className="w-4 h-4" />
                              <span>Export</span>
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm('Delete this conversation?')) {
                                onDeleteSession(session.id);
                              }
                              setOpenMenuId(null);
                            }}
                            className="w-full px-3 py-2 text-left text-sm flex items-center space-x-2 hover:bg-red-50 text-red-600"
                          >
                            <TrashIcon className="w-4 h-4" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          });
        })()}
      </div>

      {/* ── Footer ──────────────────────────────────────── */}
      <div className="p-3 border-t border-neural-100">
        <div className="text-xs text-neural-400 text-center flex items-center justify-center space-x-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
          <span>Powered by AI</span>
        </div>
      </div>
    </div>
  );
}
