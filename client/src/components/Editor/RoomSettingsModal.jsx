import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../Modal.jsx';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Trash2, AlertTriangle, Loader2 } from 'lucide-react';

export function RoomSettingsModal({ isOpen, onClose, room, onUpdated }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [name, setName] = useState(room?.name || '');
  const [description, setDescription] = useState(room?.description || '');
  const [accessType, setAccessType] = useState(room?.accessType || 'public');
  const [loading, setLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setLoading(true);
      const res = await api.patch(`/rooms/${room.roomId}`, {
        name: name.trim(),
        description: description.trim(),
        accessType,
      });
      if (res.data.success) {
        showToast('Room settings updated!', 'success');
        if (onUpdated) onUpdated(res.data.room);
        onClose();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRoom = async () => {
    if (!window.confirm(`Are you absolutely sure you want to delete room "${room.name}"? All files, chat history, and document versions will be permanently removed.`)) {
      return;
    }

    try {
      setIsDeleting(true);
      const res = await api.delete(`/rooms/${room.roomId}`);
      if (res.data.success) {
        showToast('Room permanently deleted', 'info');
        navigate('/dashboard');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Room Settings" maxWidth="max-w-md">
      <form onSubmit={handleUpdate} className="space-y-4 text-xs">
        <div>
          <label className="block text-[11px] font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
            Room Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-500"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500 resize-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
            Access Type
          </label>
          <select
            value={accessType}
            onChange={(e) => setAccessType(e.target.value)}
            className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500 cursor-pointer"
          >
            <option value="public">Public - Discoverable by everyone</option>
            <option value="invite">Invite Only - Accessible via URL</option>
            <option value="private">Private - Password protected</option>
          </select>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-dark-700">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-dark-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-500 text-white font-medium rounded-lg shadow-sm"
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {/* Danger Zone */}
        <div className="pt-4 mt-4 border-t border-rose-500/20">
          <h4 className="text-[11px] font-bold text-rose-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Danger Zone
          </h4>
          <p className="text-[11px] text-dark-400 mb-2">
            Deleting this room destroys all collaboration sessions, code snapshots, and active files.
          </p>
          <button
            type="button"
            onClick={handleDeleteRoom}
            disabled={isDeleting}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-semibold rounded-lg transition-colors"
          >
            {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            Delete Room Permanently
          </button>
        </div>
      </form>
    </Modal>
  );
}

