import React, { useState } from 'react';
import { useRoom } from '../../context/RoomContext.jsx';
import {
  Terminal,
  Play,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  Clock,
  Cpu,
  CheckCircle,
  AlertTriangle,
  Info,
  Layers,
  Send,
  Loader2,
} from 'lucide-react';

export function ExecutionConsole({ onRunCode }) {
  const { executionState, setExecutionState, clearConsole, activeFile } = useRoom();

  const [activeTab, setActiveTab] = useState('output'); // 'output' | 'errors' | 'stdin' | 'details'
  const [isCollapsed, setIsCollapsed] = useState(false);

  const { status, result, stdin } = executionState;
  const isRunning = status === 'running';

  const hasOutput = result && (result.stdout || result.stderr || result.compile_output);

  return (
    <div
      className={`border-t border-dark-700 bg-dark-900 flex flex-col transition-all duration-200 ${
        isCollapsed ? 'h-9' : 'h-64'
      }`}
    >
      {/* Console Toolbar */}
      <div className="h-9 px-3 border-b border-dark-750 bg-dark-850 flex items-center justify-between select-none">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded text-dark-400 hover:text-white mr-1"
            title={isCollapsed ? 'Expand Console' : 'Collapse Console'}
          >
            {isCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <span className="flex items-center gap-1.5 text-xs font-semibold text-dark-300 uppercase tracking-wider mr-3">
            <Terminal className="w-3.5 h-3.5 text-brand-400" />
            Console
          </span>

          {/* Console Tabs */}
          <div className="flex items-center gap-1 text-xs">
            <button
              onClick={() => {
                setActiveTab('output');
                setIsCollapsed(false);
              }}
              className={`px-2.5 py-1 rounded transition-colors ${
                activeTab === 'output' && !isCollapsed
                  ? 'bg-dark-700 text-white font-medium'
                  : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              Output
            </button>

            <button
              onClick={() => {
                setActiveTab('errors');
                setIsCollapsed(false);
              }}
              className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
                activeTab === 'errors' && !isCollapsed
                  ? 'bg-dark-700 text-rose-300 font-medium'
                  : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              Errors
              {result?.stderr && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('stdin');
                setIsCollapsed(false);
              }}
              className={`px-2.5 py-1 rounded transition-colors ${
                activeTab === 'stdin' && !isCollapsed
                  ? 'bg-dark-700 text-white font-medium'
                  : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              Input (stdin)
            </button>

            <button
              onClick={() => {
                setActiveTab('details');
                setIsCollapsed(false);
              }}
              className={`px-2.5 py-1 rounded transition-colors ${
                activeTab === 'details' && !isCollapsed
                  ? 'bg-dark-700 text-white font-medium'
                  : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              Details
            </button>
          </div>
        </div>

        {/* Right Execution Actions */}
        <div className="flex items-center gap-2">
          {result && (
            <span className="text-[11px] text-dark-400 hidden sm:flex items-center gap-2 mr-2">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-dark-500" />
                {result.time || '0.00'}s
              </span>
              <span className="flex items-center gap-1">
                <Cpu className="w-3 h-3 text-dark-500" />
                {result.memory ? `${Math.round(result.memory / 1024)}MB` : '0MB'}
              </span>
            </span>
          )}

          <button
            onClick={clearConsole}
            disabled={!hasOutput}
            className="p-1 rounded text-dark-400 hover:text-white disabled:opacity-30 transition-colors"
            title="Clear console"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onRunCode}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded shadow-sm transition-all disabled:opacity-50"
            title="Execute code (Ctrl+Enter)"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Run Code
              </>
            )}
          </button>
        </div>
      </div>

      {/* Console Tab Content */}
      {!isCollapsed && (
        <div className="flex-1 overflow-auto p-3 font-mono text-xs text-dark-200 leading-relaxed bg-[#0a0d14]">
          {activeTab === 'output' && (
            <div>
              {isRunning && (
                <div className="flex items-center gap-2 text-brand-400 py-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending payload to execution sandbox...
                </div>
              )}

              {!isRunning && !result && (
                <div className="text-dark-500 italic select-none py-2">
                  Click "Run Code" or press Ctrl+Enter to compile and run {activeFile?.name || 'current file'}.
                </div>
              )}

              {result?.stdout && (
                <pre className="whitespace-pre-wrap text-emerald-300 selection:bg-emerald-500/20">
                  {result.stdout}
                </pre>
              )}

              {result?.stderr && !result?.stdout && (
                <pre className="whitespace-pre-wrap text-rose-300">
                  {result.stderr}
                </pre>
              )}

              {result?.compile_output && (
                <div className="mt-2 pt-2 border-t border-dark-800 text-amber-300">
                  <span className="font-bold uppercase text-[10px] tracking-wider block mb-1">
                    Compilation Log:
                  </span>
                  <pre className="whitespace-pre-wrap">{result.compile_output}</pre>
                </div>
              )}
            </div>
          )}

          {activeTab === 'errors' && (
            <div>
              {result?.stderr || result?.compile_output ? (
                <pre className="whitespace-pre-wrap text-rose-400">
                  {result.stderr || result.compile_output}
                </pre>
              ) : (
                <div className="text-dark-500 italic">No runtime or compilation errors reported.</div>
              )}
            </div>
          )}

          {activeTab === 'stdin' && (
            <div className="flex flex-col h-full">
              <p className="text-[11px] text-dark-400 mb-2">
                Provide custom standard input for programs that read from standard in (e.g. `input()` or `cin`):
              </p>
              <textarea
                value={stdin}
                onChange={(e) =>
                  setExecutionState((prev) => ({ ...prev, stdin: e.target.value }))
                }
                placeholder="Enter input parameters here (one per line)..."
                rows={5}
                className="w-full flex-1 p-2 bg-dark-900 border border-dark-700 rounded text-xs text-white placeholder-dark-600 focus:outline-none focus:border-brand-500 resize-none font-mono"
              />
            </div>
          )}

          {activeTab === 'details' && (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-2.5 rounded bg-dark-850 border border-dark-750">
                  <span className="text-dark-500 text-[10px] uppercase block">Status</span>
                  <span className="text-white font-medium">
                    {result?.status?.description || status}
                  </span>
                </div>
                <div className="p-2.5 rounded bg-dark-850 border border-dark-750">
                  <span className="text-dark-500 text-[10px] uppercase block">Exit Code</span>
                  <span className={result?.exit_code === 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {result?.exit_code ?? '-'}
                  </span>
                </div>
                <div className="p-2.5 rounded bg-dark-850 border border-dark-750">
                  <span className="text-dark-500 text-[10px] uppercase block">Wall Clock Time</span>
                  <span className="text-white font-medium">{result?.time ? `${result.time}s` : '-'}</span>
                </div>
                <div className="p-2.5 rounded bg-dark-850 border border-dark-750">
                  <span className="text-dark-500 text-[10px] uppercase block">Memory Usage</span>
                  <span className="text-white font-medium">
                    {result?.memory ? `${Math.round(result.memory / 1024)} MB` : '-'}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-dark-500 pt-2">
                Code execution runs inside an isolated, sandboxed environment with CPU limits (5s) and memory limits (128MB).
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

