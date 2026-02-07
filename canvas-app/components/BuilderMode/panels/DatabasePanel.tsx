/**
 * DATABASE PANEL
 * Visual database schema viewer/editor for the project
 */

import React, { useState } from 'react';
import type { DatabaseConfig, ModelDefinition, FieldDefinition } from '../../../types/project';

interface DatabasePanelProps {
  database?: DatabaseConfig;
  onUpdateSchema: (schema: string) => void;
  onGenerateModel: (prompt: string) => void;
  isGenerating?: boolean;
}

const TYPE_COLORS: Record<string, string> = {
  String: 'text-emerald-400',
  Int: 'text-blue-400',
  Float: 'text-blue-300',
  Boolean: 'text-amber-400',
  DateTime: 'text-purple-400',
  Json: 'text-orange-400',
  BigInt: 'text-blue-500',
  Bytes: 'text-gray-400',
};

export const DatabasePanel: React.FC<DatabasePanelProps> = ({
  database,
  onUpdateSchema,
  onGenerateModel,
  isGenerating,
}) => {
  const [activeView, setActiveView] = useState<'visual' | 'schema'>('visual');
  const [modelPrompt, setModelPrompt] = useState('');
  const [expandedModels, setExpandedModels] = useState<Set<string>>(new Set());

  const toggleModel = (name: string) => {
    setExpandedModels(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const models = database?.models || [];

  return (
    <div className="flex flex-col h-full">
      {/* View toggle */}
      <div className="p-3 border-b border-white/[0.04] flex items-center justify-between">
        <div className="flex gap-1 bg-white/[0.04] rounded-lg p-0.5">
          <button
            onClick={() => setActiveView('visual')}
            className={`px-3 py-1 text-[11px] font-medium rounded-md transition-colors ${
              activeView === 'visual'
                ? 'bg-violet-500/15 text-violet-300'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Visual
          </button>
          <button
            onClick={() => setActiveView('schema')}
            className={`px-3 py-1 text-[11px] font-medium rounded-md transition-colors ${
              activeView === 'schema'
                ? 'bg-violet-500/15 text-violet-300'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Schema
          </button>
        </div>
        <span className="text-[11px] text-gray-500">
          {database?.provider || 'postgresql'}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeView === 'visual' ? (
          models.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-dashed border-white/[0.1] flex items-center justify-center mb-3">
                <svg className="w-8 h-8 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                </svg>
              </div>
              <p className="text-sm text-gray-400 font-medium">No database models</p>
              <p className="text-xs text-gray-600 mt-1">
                Use AI to generate database models
              </p>
            </div>
          ) : (
            <div className="p-3 space-y-2">
              {models.map((model) => (
                <div key={model.name} className="bg-white/[0.03] border border-white/[0.06] rounded-lg overflow-hidden">
                  {/* Model header */}
                  <button
                    onClick={() => toggleModel(model.name)}
                    className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <svg className={`w-3.5 h-3.5 transition-transform ${expandedModels.has(model.name) ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                      <svg className="w-4 h-4 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                      </svg>
                      <span className="text-sm font-medium text-gray-200">{model.name}</span>
                    </div>
                    <span className="text-[10px] text-gray-500">
                      {model.fields.length} fields
                    </span>
                  </button>

                  {/* Fields */}
                  {expandedModels.has(model.name) && (
                    <div className="border-t border-white/[0.04]">
                      {model.fields.map((field) => (
                        <div
                          key={field.name}
                          className="flex items-center gap-2 px-4 py-1.5 text-xs hover:bg-white/[0.02] transition-colors"
                        >
                          {field.isId && (
                            <svg className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                            </svg>
                          )}
                          {field.isUnique && !field.isId && (
                            <svg className="w-3 h-3 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                          )}
                          {!field.isId && !field.isUnique && (
                            <span className="w-3 h-3" />
                          )}
                          <span className="text-gray-300 font-mono min-w-[80px]">{field.name}</span>
                          <span className={`font-mono ${TYPE_COLORS[field.type] || 'text-gray-400'}`}>
                            {field.type}
                          </span>
                          {!field.isRequired && (
                            <span className="text-gray-600">?</span>
                          )}
                          {field.default && (
                            <span className="text-gray-600 text-[10px]">= {field.default}</span>
                          )}
                        </div>
                      ))}
                      {/* Relations */}
                      {model.relations.length > 0 && (
                        <div className="border-t border-white/[0.04] px-4 py-1.5">
                          {model.relations.map((rel) => (
                            <div key={rel.name} className="flex items-center gap-2 py-0.5 text-[11px]">
                              <span className="text-purple-400">→</span>
                              <span className="text-gray-400">{rel.name}</span>
                              <span className="text-gray-600">{rel.type}</span>
                              <span className="text-purple-300 font-mono">{rel.model}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          /* Schema view */
          <div className="p-3">
            <textarea
              value={database?.schema || '// No schema defined yet\n// Use AI to generate your database schema'}
              onChange={(e) => onUpdateSchema(e.target.value)}
              className="w-full h-[calc(100%-60px)] min-h-[200px] p-3 bg-[#12121e] border border-white/[0.06] rounded-lg text-sm font-mono text-gray-300 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500/40 resize-none"
              spellCheck={false}
            />
          </div>
        )}
      </div>

      {/* AI Model Generator */}
      <div className="p-3 border-t border-white/[0.06]">
        <div className="flex gap-2">
          <input
            type="text"
            value={modelPrompt}
            onChange={(e) => setModelPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (modelPrompt.trim()) {
                  onGenerateModel(modelPrompt.trim());
                  setModelPrompt('');
                }
              }
            }}
            placeholder="Describe a model... e.g. 'User with email, name, posts'"
            className="flex-1 px-3 py-1.5 bg-white/[0.04] border border-white/[0.08] rounded-lg text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            disabled={isGenerating}
          />
          <button
            onClick={() => {
              if (modelPrompt.trim()) {
                onGenerateModel(modelPrompt.trim());
                setModelPrompt('');
              }
            }}
            disabled={!modelPrompt.trim() || isGenerating}
            className="px-3 py-1.5 bg-violet-600 text-white text-xs font-medium rounded-lg hover:bg-violet-500 disabled:opacity-40 transition-colors"
          >
            {isGenerating ? '...' : 'Generate'}
          </button>
        </div>
      </div>
    </div>
  );
};
