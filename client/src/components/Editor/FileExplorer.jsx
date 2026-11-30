import React, { useState } from 'react';
import { useRoom } from '../../context/RoomContext.jsx';
import {
  FileCode,
  Plus,
  Trash2,
  Edit2,
  Folder,
  ChevronRight,
  ChevronDown,
  X,
  Check,
} from 'lucide-react';

export function FileExplorer() {
  const { files, activeFile, setActiveFile, createFile, deleteFile, renameFile, userRole, room } = useRoom();

  const [isCreating, setIsCreating] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [editingFileId, setEditingFileId] = useState(null);
  const [editingName, setEditingName] = useState('');

  const canEdit = userRole === 'owner' || userRole === 'editor';

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newFileName.trim()) return;

    try {
      await createFile(newFileName.trim());
      setNewFileName('');
      setIsCreating(false);
    } catch {
      // Handled by context toast
    }
  };

  const handleStartRename = (file, e) => {
    e.stopPropagation();
    setEditingFileId(file._id);
    setEditingName(file.name);
  };

  const handleSaveRename = async (fileId, e) => {
    e.stopPropagation();
    if (editingName.trim() && editingName !== activeFile?.name) {
      await renameFile(fileId, editingName.trim());
    }
    setEditingFileId(null);
  };

  const handleDelete = (fileId, e) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this file? This action cannot be undone.')) {
      deleteFile(fileId);
    }
  };

  const getFileIconColor = (name) => {
    if (name.endsWith('.js') || name.endsWith('.jsx')) return 'text-amber-400';
    if (name.endsWith('.ts') || name.endsWith('.tsx')) return 'text-blue-400';
    if (name.endsWith('.py')) return 'text-emerald-400';
    if (name.endsWith('.java')) return 'text-rose-400';
    if (name.endsWith('.cpp') || name.endsWith('.c')) return 'text-indigo-400';
    if (name.endsWith('.html')) return 'text-orange-400';
    if (name.endsWith('.css')) return 'text-cyan-400';
    if (name.endsWith('.json')) return 'text-yellow-400';
    return 'text-dark-400';
  };

  return (
    <div className="w-56 h-full bg-dark-900 border-r border-dark-700 flex flex-col select-none">
      {/* Header */}
      <div className="h-9 px-3 border-b border-dark-700 flex items-center justify-between text-xs font-semibold text-dark-300 uppercase tracking-wider bg-dark-850">
        <span className="flex items-center gap-1.5 truncate">
          <Folder className="w-3.5 h-3.5 text-brand-400 flex-shrink-0" />
          <span className="truncate">{room?.name || 'Project Files'}</span>
        </span>

        {canEdit && (
          <button
            onClick={() => setIsCreating(true)}
            className="p-1 rounded hover:bg-dark-700 text-dark-400 hover:text-white transition-colors"
            title="Create new file"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Files List */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        {/* Inline new file input */}
        {isCreating && (
          <form onSubmit={handleCreate} className="px-2 py-1 bg-dark-800 rounded border border-brand-500/50 flex items-center gap-1">
            <FileCode className="w-3.5 h-3.5 text-brand-400 flex-shrink-0" />
            <input
              type="text"
              placeholder="e.g. script.py"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              className="w-full bg-transparent text-xs text-white focus:outline-none"
              autoFocus
              onKeyDown={(e) => e.key === 'Escape' && setIsCreating(false)}
            />
            <button type="submit" className="text-emerald-400 hover:text-emerald-300">
              <Check className="w-3 h-3" />
            </button>
            <button type="button" onClick={() => setIsCreating(false)} className="text-dark-400 hover:text-white">
              <X className="w-3 h-3" />
            </button>
          </form>
        )}

        {files.map((file) => {
          const isActive = activeFile?._id === file._id;
          const isEditing = editingFileId === file._id;

          return (
            <div
              key={file._id}
              onClick={() => setActiveFile(file)}
              className={`group flex items-center justify-between px-2.5 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                isActive
                  ? 'bg-brand-600/20 text-white font-medium border-l-2 border-brand-500'
                  : 'text-dark-300 hover:text-white hover:bg-dark-800'
              }`}
            >
              <div className="flex items-center gap-2 truncate flex-1 mr-1">
                <FileCode className={`w-3.5 h-3.5 flex-shrink-0 ${getFileIconColor(file.name)}`} />

                {isEditing ? (
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={(e) => handleSaveRename(file._id, e)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveRename(file._id, e);
                      if (e.key === 'Escape') setEditingFileId(null);
                    }}
                    className="w-full bg-dark-900 border border-brand-500 px-1 rounded text-white text-xs focus:outline-none"
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span className="truncate">{file.name}</span>
                )}
              </div>

              {canEdit && !isEditing && (
                <div className="hidden group-hover:flex items-center gap-1">
                  <button
                    onClick={(e) => handleStartRename(file, e)}
                    className="p-0.5 text-dark-400 hover:text-white"
                    title="Rename"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  {files.length > 1 && (
                    <button
                      onClick={(e) => handleDelete(file._id, e)}
                      className="p-0.5 text-dark-400 hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

