import React, { useRef, useEffect, useState, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import * as Y from 'yjs';
import { MonacoBinding } from 'y-monaco';
import { useRoom } from '../../context/RoomContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { Lock, RefreshCw } from 'lucide-react';

const COLOR_MAP = {
  '#6366f1': 0, // Indigo
  '#10b981': 1, // Emerald
  '#06b6d4': 2, // Cyan
  '#f59e0b': 3, // Amber
  '#f43f5e': 4, // Rose
  '#a855f7': 5, // Purple
  '#3b82f6': 6, // Blue
  '#f97316': 7, // Orange
  '#14b8a6': 8, // Teal
  '#ec4899': 9, // Pink
};

function getColorIndex(color, userId) {
  if (color && COLOR_MAP[color] !== undefined) return COLOR_MAP[color];
  let hash = 0;
  const str = userId || color || 'user';
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 10;
}

function toUint8Array(data) {
  if (data instanceof Uint8Array) return data;
  if (typeof data === 'string') {
    const binaryString = atob(data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }
  if (data?.buffer) return new Uint8Array(data.buffer);
  if (Array.isArray(data)) return new Uint8Array(data);
  return new Uint8Array(data);
}

function toBase64(bytes) {
  if (typeof bytes === 'string') return bytes;
  let binary = '';
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const len = u8.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(u8[i]);
  }
  return btoa(binary);
}

export function MonacoWorkspace({
  fontSize = 14,
  minimap = false,
  wordWrap = 'on',
  theme = 'vs-dark',
  onExecuteShortcut,
  onEditorReady,
}) {
  const { room, activeFile, userRole, socket, setSyncStatus } = useRoom();
  const { user } = useAuth();

  const [isEditorMounted, setIsEditorMounted] = useState(false);
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const ydocRef = useRef(null);
  const bindingRef = useRef(null);
  const cursorDecorationsRef = useRef([]);
  const remoteCursorsMap = useRef(new Map()); // userId => { cursor, selection, colorIdx, displayName }
  const lastCursorEmitRef = useRef(0);
  const syncTimeoutRef = useRef(null);
  const isApplyingRemoteRef = useRef(false);
  const rafIdRef = useRef(null);

  const activeFileRef = useRef(activeFile);
  activeFileRef.current = activeFile;
  const roomRef = useRef(room);
  roomRef.current = room;

  const isReadOnly = userRole === 'viewer';

  // Handle Monaco Editor Mount
  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setIsEditorMounted(true);

    if (onEditorReady) {
      onEditorReady(editor);
    }

    // Keyboard shortcut for Run Code: Ctrl+Enter / Cmd+Enter
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (onExecuteShortcut) {
        onExecuteShortcut(editor.getValue());
      }
    });

    // Throttled cursor & selection broadcast (max once per 80ms)
    const broadcastCursorThrottled = () => {
      // Don't emit cursor events if they were caused by remote edits applying
      if (isApplyingRemoteRef.current) return;
      if (!socket || !activeFileRef.current || !roomRef.current) return;

      const now = Date.now();
      if (now - lastCursorEmitRef.current < 80) return;
      lastCursorEmitRef.current = now;

      const pos = editor.getPosition();
      const sel = editor.getSelection();

      socket.emit('cursor:move', {
        roomId: roomRef.current.roomId,
        fileId: activeFileRef.current._id,
        cursor: pos ? { lineNumber: pos.lineNumber, column: pos.column } : null,
        selection:
          sel && !sel.isEmpty()
            ? {
                startLineNumber: sel.startLineNumber,
                startColumn: sel.startColumn,
                endLineNumber: sel.endLineNumber,
                endColumn: sel.endColumn,
              }
            : null,
      });
    };

    editor.onDidChangeCursorPosition(broadcastCursorThrottled);
    editor.onDidChangeCursorSelection(broadcastCursorThrottled);
  };

  // Re-render remote cursor decorations directly in Monaco using requestAnimationFrame
  const updateRemoteDecorations = useCallback(() => {
    if (!editorRef.current || !monacoRef.current) return;
    const monaco = monacoRef.current;
    const editor = editorRef.current;

    const newDecorations = [];

    for (const [peerId, peerData] of remoteCursorsMap.current.entries()) {
      if (peerId === (user?._id || user?.id)) continue;

      const { cursor, selection, colorIdx, displayName } = peerData;

      // Render vertical caret
      if (cursor && cursor.lineNumber && cursor.column) {
        newDecorations.push({
          range: new monaco.Range(
            cursor.lineNumber,
            cursor.column,
            cursor.lineNumber,
            cursor.column
          ),
          options: {
            className: `remote-caret remote-caret-${colorIdx}`,
            hoverMessage: { value: `**${displayName}** is editing here` },
          },
        });
      }

      // Render selection
      if (selection) {
        newDecorations.push({
          range: new monaco.Range(
            selection.startLineNumber,
            selection.startColumn,
            selection.endLineNumber,
            selection.endColumn
          ),
          options: {
            className: `remote-selection remote-sel-${colorIdx}`,
          },
        });
      }
    }

    cursorDecorationsRef.current = editor.deltaDecorations(
      cursorDecorationsRef.current,
      newDecorations
    );
  }, [user?._id, user?.id]);

  const scheduleDecorationsUpdate = useCallback(() => {
    if (rafIdRef.current) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      updateRemoteDecorations();
    });
  }, [updateRemoteDecorations]);

  // Setup Yjs Real-Time Collaboration per Active File
  useEffect(() => {
    if (!editorRef.current || !activeFile || !socket || !room) return;

    // Clean up previous binding & doc
    if (bindingRef.current) {
      try {
        bindingRef.current.destroy();
      } catch {}
      bindingRef.current = null;
    }
    if (ydocRef.current) {
      try {
        ydocRef.current.destroy();
      } catch {}
      ydocRef.current = null;
    }

    const editor = editorRef.current;
    const model = editor.getModel();
    if (!model) return;

    // Create a fresh Yjs Doc for this file
    const ydoc = new Y.Doc();
    ydocRef.current = ydoc;
    const ytext = ydoc.getText('monaco');

    let isInitialized = false;

    // 1. Initial State Sync from Server
    socket.emit(
      'document:sync',
      { roomId: room.roomId, fileId: activeFile._id },
      (res) => {
        if (!ydocRef.current || ydocRef.current !== ydoc) return;

        if (res?.update) {
          const updateBuffer = toUint8Array(res.update);
          Y.applyUpdate(ydoc, updateBuffer, 'server');
        }

        // If doc is still completely empty and file has content, seed it
        if (ytext.length === 0 && activeFile.content) {
          ytext.insert(0, activeFile.content);
        }

        // Attach MonacoBinding now that ytext is authoritatively seeded
        const binding = new MonacoBinding(ytext, model, new Set([editor]));
        bindingRef.current = binding;
        isInitialized = true;
      }
    );

    // 2. Listen to local Yjs changes and broadcast immediately
    const handleYdocUpdate = (update, origin) => {
      if (origin !== 'server') {
        const base64Update = toBase64(update);

        socket.emit('document:update', {
          roomId: room.roomId,
          fileId: activeFile._id,
          update: base64Update,
        });

        // Debounce saved indicator without thrashing React state
        if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = setTimeout(() => {
          setSyncStatus('saved');
        }, 1200);
      }
    };
    ydoc.on('update', handleYdocUpdate);

    // 3. Listen to incoming remote updates from other collaborators
    const handleRemoteUpdate = (data) => {
      if (
        data.roomId === room.roomId &&
        data.fileId === activeFile._id &&
        data.senderSocketId !== socket.id
      ) {
        if (!ydocRef.current || ydocRef.current !== ydoc) return;

        const updateBuffer = toUint8Array(data.update);
        isApplyingRemoteRef.current = true;
        try {
          Y.applyUpdate(ydoc, updateBuffer, 'server');
        } finally {
          setTimeout(() => {
            isApplyingRemoteRef.current = false;
          }, 40);
        }
      }
    };
    socket.on('document:update', handleRemoteUpdate);

    // 4. Fallback listener for document:sync push
    const handleSyncPush = (data) => {
      if (
        data.roomId === room.roomId &&
        data.fileId === activeFile._id &&
        !isInitialized
      ) {
        const updateBuffer = toUint8Array(data.update);
        isApplyingRemoteRef.current = true;
        try {
          Y.applyUpdate(ydoc, updateBuffer, 'server');
          if (!bindingRef.current) {
            bindingRef.current = new MonacoBinding(ytext, model, new Set([editor]));
          }
          isInitialized = true;
        } finally {
          setTimeout(() => {
            isApplyingRemoteRef.current = false;
          }, 40);
        }
      }
    };
    socket.on('document:sync', handleSyncPush);

    // 5. Lightweight cursor listener directly in editor (zero React re-renders)
    const handleRemoteCursor = (data) => {
      if (data.fileId !== activeFile._id) return;
      const colorIdx = getColorIndex(data.color, data.userId);

      remoteCursorsMap.current.set(data.userId, {
        cursor: data.cursor,
        selection: data.selection,
        colorIdx,
        displayName: data.displayName,
      });

      scheduleDecorationsUpdate();
    };
    socket.on('cursor:move', handleRemoteCursor);

    return () => {
      socket.off('document:update', handleRemoteUpdate);
      socket.off('document:sync', handleSyncPush);
      socket.off('cursor:move', handleRemoteCursor);
      ydoc.off('update', handleYdocUpdate);
      if (bindingRef.current) {
        try {
          bindingRef.current.destroy();
        } catch {}
        bindingRef.current = null;
      }
      if (ydocRef.current) {
        try {
          ydocRef.current.destroy();
        } catch {}
        ydocRef.current = null;
      }
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (editorRef.current) {
        cursorDecorationsRef.current = editorRef.current.deltaDecorations(
          cursorDecorationsRef.current,
          []
        );
      }
      remoteCursorsMap.current.clear();
    };
  }, [isEditorMounted, activeFile?._id, socket, room?.roomId, setSyncStatus, scheduleDecorationsUpdate]);

  return (
    <div className="relative w-full h-full flex flex-col bg-dark-900">
      {/* Read-only / Viewer Alert Banner */}
      {isReadOnly && (
        <div className="h-8 bg-amber-500/10 border-b border-amber-500/20 px-4 flex items-center justify-between text-xs text-amber-300">
          <span className="flex items-center gap-1.5 font-medium">
            <Lock className="w-3.5 h-3.5" />
            Viewer Mode: You have read-only access to this document. Contact the room owner to edit.
          </span>
          <span className="text-[11px] opacity-75">Viewing live</span>
        </div>
      )}

      {/* Monaco React Editor */}
      <div className="flex-1 w-full overflow-hidden">
        <Editor
          height="100%"
          language={activeFile?.language || 'javascript'}
          theme={theme}
          onMount={handleEditorDidMount}
          options={{
            readOnly: isReadOnly,
            fontSize,
            fontFamily: "'Fira Code', 'JetBrains Mono', Consolas, monospace",
            fontLigatures: true,
            tabSize: 2,
            minimap: { enabled: minimap },
            wordWrap,
            automaticLayout: true,
            cursorBlinking: 'smooth',
            smoothScrolling: true,
            scrollBeyondLastLine: false,
            renderLineHighlight: 'all',
            padding: { top: 12, bottom: 12 },
            lineNumbers: 'on',
            scrollbar: {
              vertical: 'visible',
              horizontal: 'visible',
              useShadows: false,
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
            },
          }}
          loading={
            <div className="flex items-center justify-center h-full text-dark-400 text-sm gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-brand-500" />
              Initializing collaborative editor...
            </div>
          }
        />
      </div>
    </div>
  );
}
