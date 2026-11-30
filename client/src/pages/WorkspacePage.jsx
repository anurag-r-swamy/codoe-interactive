import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { RoomProvider, useRoom } from '../context/RoomContext.jsx';
import { MonacoWorkspace } from '../components/Editor/MonacoWorkspace.jsx';
import { FileExplorer } from '../components/Editor/FileExplorer.jsx';
import { LanguageSelector } from '../components/Editor/LanguageSelector.jsx';
import { ExecutionConsole } from '../components/Editor/ExecutionConsole.jsx';
import { ChatPanel } from '../components/Editor/ChatPanel.jsx';
import { ParticipantList } from '../components/Editor/ParticipantList.jsx';
import { ShareModal } from '../components/Editor/ShareModal.jsx';
import { RoomSettingsModal } from '../components/Editor/RoomSettingsModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import {
  Code2,
  Play,
  Share2,
  Settings,
  Users,
  MessageSquare,
  Folder,
  Download,
  Copy,
  Check,
  Loader2,
  ArrowLeft,
  Sun,
  Moon,
  AlignLeft,
  Map,
  Shield,
  Crown,
  Eye,
  Lock,
} from 'lucide-react';

function WorkspaceContent() {
  const {
    room,
    roomId,
    activeFile,
    userRole,
    loading,
    isConnected,
    syncStatus,
    runCode,
    executionState,
    participants,
    refetchRoom,
  } = useRoom();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Panels visibility toggles
  const [showExplorer, setShowExplorer] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [rightTab, setRightTab] = useState('chat'); // 'chat' | 'participants'

  // Editor settings
  const [fontSize, setFontSize] = useState(14);
  const [minimap, setMinimap] = useState(false);
  const [wordWrap, setWordWrap] = useState('on');
  const [editorTheme, setEditorTheme] = useState('vs-dark');

  // Modals
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const editorInstanceRef = React.useRef(null);

  // Trigger code execution
  const handleExecute = (codeOverride) => {
    if (!activeFile) {
      showToast('No active file to execute', 'error');
      return;
    }
    const liveCode =
      typeof codeOverride === 'string'
        ? codeOverride
        : editorInstanceRef.current
        ? editorInstanceRef.current.getValue()
        : activeFile.content;

    runCode(liveCode, activeFile.language);
  };

  // Download active file
  const handleDownload = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content || ''], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.name;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${activeFile.name}`, 'info');
  };

  // Language update for active file
  const handleSelectLanguage = async (newLang) => {
    if (!activeFile) return;
    try {
      await api.patch(`/files/${activeFile._id}`, { language: newLang });
      activeFile.language = newLang;
      showToast(`Language set to ${newLang}`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-dark-950 text-dark-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
        <p className="text-sm font-medium">Entering collaborative workspace...</p>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-dark-950 text-dark-300 p-4 text-center">
        <Code2 className="w-12 h-12 text-dark-600 mb-3" />
        <h2 className="text-xl font-bold text-white">Room Not Found or Access Denied</h2>
        <p className="text-xs text-dark-400 mt-1 max-w-sm">
          The requested coding room might be private, deleted, or does not exist.
        </p>
        <Link
          to="/dashboard"
          className="mt-4 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-dark-950 text-dark-100 overflow-hidden select-none">
      {/* Top IDE Toolbar */}
      <header className="h-12 border-b border-dark-750 bg-dark-900 px-3 flex items-center justify-between z-30 flex-shrink-0">
        {/* Left Section: Back, Brand, Room Name, Sync Status */}
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="p-1.5 rounded-md text-dark-400 hover:text-white hover:bg-dark-800 transition-colors"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="flex items-center gap-2">
            <h1 className="font-semibold text-sm text-white truncate max-w-[200px] sm:max-w-[280px]">
              {room.name}
            </h1>

            {/* Connection and Sync Status Pill */}
            <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-dark-850 border border-dark-700 text-[10px]">
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
                }`}
              />
              <span className="text-dark-300 font-medium">
                {isConnected ? 'Synced' : 'Connecting...'}
              </span>
              {syncStatus === 'saving' && (
                <span className="text-brand-400 flex items-center gap-1">
                  • <Loader2 className="w-2.5 h-2.5 animate-spin" /> Saving
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Language Selector */}
        <div className="hidden md:flex items-center gap-2">
          {activeFile && (
            <LanguageSelector
              currentLanguage={activeFile.language}
              onSelectLanguage={handleSelectLanguage}
            />
          )}
        </div>

        {/* Right Section: Run Code, Share, Settings, View Toggles */}
        <div className="flex items-center gap-2">
          {/* Run Code Button */}
          <button
            onClick={handleExecute}
            disabled={executionState.status === 'running'}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
            title="Compile & Run Code (Ctrl+Enter)"
          >
            {executionState.status === 'running' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span className="hidden sm:inline">Run Code</span>
          </button>

          {/* Share / Invite Button */}
          <button
            onClick={() => setIsShareOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-brand-600/20 hover:bg-brand-600/30 border border-brand-500/40 text-brand-300 rounded-md text-xs font-semibold transition-all"
            title="Invite collaborators & show LAN link"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* Download File */}
          <button
            onClick={handleDownload}
            className="p-1.5 rounded-md text-dark-400 hover:text-white hover:bg-dark-800 transition-colors"
            title="Download active file"
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Room Settings (if owner) */}
          {userRole === 'owner' && (
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-1.5 rounded-md text-dark-400 hover:text-white hover:bg-dark-800 transition-colors"
              title="Room Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          {/* Toggle Panel Buttons */}
          <div className="flex items-center gap-1 pl-2 border-l border-dark-750">
            <button
              onClick={() => setShowExplorer(!showExplorer)}
              className={`p-1.5 rounded-md transition-colors ${
                showExplorer
                  ? 'text-brand-400 bg-dark-800'
                  : 'text-dark-400 hover:text-white hover:bg-dark-800'
              }`}
              title="Toggle File Explorer"
            >
              <Folder className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                if (!showRightPanel) {
                  setShowRightPanel(true);
                  setRightTab('chat');
                } else if (rightTab === 'chat') {
                  setShowRightPanel(false);
                } else {
                  setRightTab('chat');
                }
              }}
              className={`p-1.5 rounded-md transition-colors ${
                showRightPanel && rightTab === 'chat'
                  ? 'text-brand-400 bg-dark-800'
                  : 'text-dark-400 hover:text-white hover:bg-dark-800'
              }`}
              title="Toggle Chat Panel"
            >
              <MessageSquare className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                if (!showRightPanel) {
                  setShowRightPanel(true);
                  setRightTab('participants');
                } else if (rightTab === 'participants') {
                  setShowRightPanel(false);
                } else {
                  setRightTab('participants');
                }
              }}
              className={`relative p-1.5 rounded-md transition-colors ${
                showRightPanel && rightTab === 'participants'
                  ? 'text-brand-400 bg-dark-800'
                  : 'text-dark-400 hover:text-white hover:bg-dark-800'
              }`}
              title="Toggle Collaborators List"
            >
              <Users className="w-4 h-4" />
              {participants.length > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: File Explorer Drawer */}
        {showExplorer && <FileExplorer />}

        {/* Center: Code Editor & Execution Console */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          {/* Active File Bar */}
          <div className="h-8 px-4 bg-dark-850 border-b border-dark-750 flex items-center justify-between text-xs text-dark-300">
            <div className="flex items-center gap-2 truncate">
              <span className="font-mono text-white font-medium truncate">
                {activeFile?.name || 'Untitled'}
              </span>
              <span className="text-[10px] text-dark-500 uppercase">
                {activeFile?.language}
              </span>
            </div>

            {/* Editor Quick Configs */}
            <div className="flex items-center gap-3 text-xs text-dark-400">
              <button
                onClick={() => setMinimap(!minimap)}
                className={`text-[11px] hover:text-white transition-colors ${
                  minimap ? 'text-brand-400 font-semibold' : ''
                }`}
                title="Toggle Minimap"
              >
                Minimap
              </button>

              <button
                onClick={() => setWordWrap(wordWrap === 'on' ? 'off' : 'on')}
                className={`text-[11px] hover:text-white transition-colors ${
                  wordWrap === 'on' ? 'text-brand-400 font-semibold' : ''
                }`}
                title="Toggle Word Wrap"
              >
                Wrap
              </button>

              <button
                onClick={() => setEditorTheme(editorTheme === 'vs-dark' ? 'light' : 'vs-dark')}
                className="hover:text-white transition-colors p-0.5"
                title="Toggle Editor Light/Dark Theme"
              >
                {editorTheme === 'vs-dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>

              <span className="text-[10px] text-dark-500">
                Font: {fontSize}px
              </span>
            </div>
          </div>

          {/* Monaco Editor Component */}
          <div className="flex-1 overflow-hidden relative">
            <MonacoWorkspace
              fontSize={fontSize}
              minimap={minimap}
              wordWrap={wordWrap}
              theme={editorTheme}
              onExecuteShortcut={handleExecute}
              onEditorReady={(editor) => {
                editorInstanceRef.current = editor;
              }}
            />
          </div>

          {/* Bottom Execution Console */}
          <ExecutionConsole onRunCode={handleExecute} />
        </div>

        {/* Right: Collapsible Drawer (Chat or Participants) */}
        {showRightPanel && (
          <div className="h-full flex-shrink-0">
            {rightTab === 'chat' && <ChatPanel />}
            {rightTab === 'participants' && <ParticipantList />}
          </div>
        )}
      </div>

      {/* Share Modal */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        roomId={roomId}
        roomName={room.name}
        passcode={room.passcode}
      />

      {/* Settings Modal */}
      <RoomSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        room={room}
        onUpdated={refetchRoom}
      />
    </div>
  );
}

export function WorkspacePage() {
  const { roomId } = useParams();

  return (
    <RoomProvider roomId={roomId}>
      <WorkspaceContent />
    </RoomProvider>
  );
}
