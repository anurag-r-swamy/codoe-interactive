import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api.js';
import { createSocketConnection } from '../services/socket.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const RoomContext = createContext(null);

export function RoomProvider({ roomId, children }) {
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [room, setRoom] = useState(null);
  const [userRole, setUserRole] = useState('viewer');
  const [project, setProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Real-time states
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [syncStatus, setSyncStatus] = useState('saved'); // 'saved' | 'saving' | 'unsaved'

  // Code Execution states
  const [executionState, setExecutionState] = useState({
    status: 'idle', // 'idle' | 'running' | 'completed' | 'failed'
    result: null,
    stdin: '',
  });

  const socketRef = useRef(null);

  // Load initial room data from REST API
  const fetchRoomData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/rooms/${roomId}`);
      if (res.data.success) {
        setRoom(res.data.room);
        setUserRole(res.data.userRole || 'viewer');
        setProject(res.data.project);

        const loadedFiles = res.data.files || [];
        setFiles(loadedFiles);

        // Select default file or first file
        const defaultFile = loadedFiles.find((f) => f.isDefault) || loadedFiles[0] || null;
        setActiveFile(defaultFile);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [roomId, showToast]);

  // Load chat messages history
  const fetchMessages = useCallback(async () => {
    try {
      const res = await api.get(`/rooms/${roomId}/messages`);
      if (res.data.success) {
        setMessages(res.data.messages || []);
      }
    } catch (err) {
      console.warn('[Chat History] Could not load messages:', err.message);
    }
  }, [roomId]);

  useEffect(() => {
    fetchRoomData();
    fetchMessages();
  }, [fetchRoomData, fetchMessages]);

  // Initialize and manage Socket.IO lifecycle
  useEffect(() => {
    if (!token || !roomId) return;

    const s = createSocketConnection(token);
    socketRef.current = s;
    setSocket(s);

    const joinCurrentRoom = () => {
      s.emit('room:join', { roomId }, (response) => {
        if (response?.success) {
          setUserRole(response.role);
          if (response.participants) {
            setParticipants(response.participants);
          }
        }
      });
    };

    s.on('connect', () => {
      setIsConnected(true);
      joinCurrentRoom();
    });

    s.on('connect_error', (err) => {
      console.warn('[Socket Connection Error]:', err.message);
      setIsConnected(false);
    });

    if (s.connected) {
      setIsConnected(true);
      joinCurrentRoom();
    }

    s.on('disconnect', () => {
      setIsConnected(false);
    });

    s.on('room:joined', (data) => {
      setUserRole(data.role);
      setParticipants(data.participants || []);
    });

    s.on('user:joined', (data) => {
      showToast(`${data.user.displayName} joined the room`, 'info', 2500);
    });

    s.on('user:left', (data) => {
      showToast(`${data.user.displayName} left the room`, 'info', 2500);
    });

    s.on('presence:update', (updatedParticipants) => {
      setParticipants(updatedParticipants);
    });

    s.on('chat:message', (newMsg) => {
      setMessages((prev) => {
        // Prevent duplicate messages if already present
        if (prev.some((m) => m._id === newMsg._id)) return prev;
        return [...prev, newMsg];
      });
    });

    s.on('file:created', (newFile) => {
      setFiles((prev) => {
        if (prev.some((f) => f._id === newFile._id)) return prev;
        return [...prev, newFile];
      });
    });

    s.on('file:updated', (updatedFile) => {
      setFiles((prev) => prev.map((f) => (f._id === updatedFile._id ? updatedFile : f)));
      setActiveFile((curr) => (curr?._id === updatedFile._id ? updatedFile : curr));
    });

    s.on('file:deleted', ({ fileId }) => {
      setFiles((prev) => {
        const next = prev.filter((f) => f._id !== fileId);
        setActiveFile((curr) => (curr?._id === fileId ? next[0] || null : curr));
        return next;
      });
    });

    s.on('room:error', (err) => {
      showToast(err.message, 'error');
    });

    s.on('execution:status', (execData) => {
      if (execData.status === 'running') {
        showToast(`${execData.user.displayName} is running ${execData.language}...`, 'info', 3000);
      }
    });

    return () => {
      s.emit('room:leave', { roomId });
      s.disconnect();
      socketRef.current = null;
    };
  }, [token, roomId, showToast]);

  // File management operations
  const createFile = useCallback(
    async (name, language, content) => {
      try {
        const res = await api.post(`/rooms/${roomId}/files`, { name, language, content });
        if (res.data.success) {
          const newFile = res.data.file;
          setFiles((prev) => [...prev, newFile]);
          setActiveFile(newFile);
          showToast(`File "${name}" created`, 'success');
          return newFile;
        }
      } catch (err) {
        showToast(err.message, 'error');
        throw err;
      }
    },
    [roomId, showToast]
  );

  const renameFile = useCallback(
    async (fileId, newName) => {
      try {
        const res = await api.patch(`/files/${fileId}`, { name: newName });
        if (res.data.success) {
          const updated = res.data.file;
          setFiles((prev) => prev.map((f) => (f._id === fileId ? updated : f)));
          if (activeFile?._id === fileId) {
            setActiveFile(updated);
          }
          showToast(`Renamed to "${newName}"`, 'success');
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    },
    [activeFile, showToast]
  );

  const deleteFile = useCallback(
    async (fileId) => {
      try {
        const res = await api.delete(`/files/${fileId}`);
        if (res.data.success) {
          setFiles((prev) => {
            const nextList = prev.filter((f) => f._id !== fileId);
            if (activeFile?._id === fileId) {
              setActiveFile(nextList[0] || null);
            }
            return nextList;
          });
          showToast('File deleted', 'info');
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    },
    [activeFile, showToast]
  );

  // Chat message sender
  const sendMessage = useCallback(
    async (content) => {
      if (!content || !content.trim()) return;
      const trimmed = content.trim();

      // Emit via socket for instant broadcast
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('chat:send', { roomId, content: trimmed }, async (ack) => {
          if (!ack?.success) {
            // Fallback to REST API if socket acknowledgment reported failure
            try {
              const res = await api.post(`/rooms/${roomId}/messages`, { content: trimmed });
              if (res.data.success && res.data.message) {
                setMessages((prev) => {
                  if (prev.some((m) => m._id === res.data.message._id)) return prev;
                  return [...prev, res.data.message];
                });
              }
            } catch (err) {
              console.error('[Chat Fallback Error]:', err.message);
            }
          }
        });
      } else {
        // Fallback to REST API if socket not currently connected
        try {
          const res = await api.post(`/rooms/${roomId}/messages`, { content: trimmed });
          if (res.data.success && res.data.message) {
            setMessages((prev) => {
              if (prev.some((m) => m._id === res.data.message._id)) return prev;
              return [...prev, res.data.message];
            });
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    },
    [roomId, showToast]
  );

  // Run Code Execution
  const runCode = useCallback(
    async (sourceCode, language, customStdin = '') => {
      if (!sourceCode) {
        showToast('No code to execute', 'error');
        return;
      }

      setExecutionState((prev) => ({
        ...prev,
        status: 'running',
        result: null,
      }));

      // Broadcast to room peers that code execution started
      if (socketRef.current) {
        socketRef.current.emit('execution:status', {
          roomId,
          status: 'running',
          language,
        });
      }

      try {
        const res = await api.post('/execute', {
          language,
          sourceCode,
          stdin: customStdin || executionState.stdin,
        });

        if (res.data.success) {
          setExecutionState((prev) => ({
            ...prev,
            status: 'completed',
            result: res.data.result,
          }));
        }
      } catch (err) {
        setExecutionState((prev) => ({
          ...prev,
          status: 'failed',
          result: {
            stdout: '',
            stderr: `Execution failed: ${err.message}`,
            time: '0.00',
            memory: 0,
            exit_code: 1,
          },
        }));
        showToast(`Execution error: ${err.message}`, 'error');
      }
    },
    [roomId, executionState.stdin, showToast]
  );

  const clearConsole = useCallback(() => {
    setExecutionState((prev) => ({ ...prev, status: 'idle', result: null }));
  }, []);

  return (
    <RoomContext.Provider
      value={{
        roomId,
        room,
        userRole,
        project,
        files,
        activeFile,
        setActiveFile,
        createFile,
        renameFile,
        deleteFile,
        loading,
        refetchRoom: fetchRoomData,
        socket,
        isConnected,
        participants,
        messages,
        sendMessage,
        syncStatus,
        setSyncStatus,
        executionState,
        setExecutionState,
        runCode,
        clearConsole,
      }}
    >
      {children}
    </RoomContext.Provider>
  );
}

export function useRoom() {
  const context = useContext(RoomContext);
  if (!context) {
    throw new Error('useRoom must be used within a RoomProvider');
  }
  return context;
}

