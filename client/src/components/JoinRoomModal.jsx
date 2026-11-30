import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './Modal.jsx';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { LogIn, Loader2, Key } from 'lucide-react';

export function JoinRoomModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [roomIdInput, setRoomIdInput] = useState('');
  const [passcode, setPasscode] = useState('');
  const [requiresPasscode, setRequiresPasscode] = useState(false);
  const [loading, setLoading] = useState(false);

  const cleanRoomId = (input) => {
    let id = input.trim();
    if (id.includes('/room/')) {
      id = id.split('/room/')[1].split('?')[0].split('#')[0];
    }
    return id;
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const parsedId = cleanRoomId(roomIdInput);

    if (!parsedId) {
      showToast('Please enter a valid Room ID or link', 'error');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post(`/rooms/${parsedId}/join`, { passcode });
      if (res.data.success) {
        showToast('Joined room successfully!', 'success');
        onClose();
        navigate(`/room/${parsedId}`);
      }
    } catch (err) {
      if (err.message.includes('passcode') || err.message.includes('private')) {
        setRequiresPasscode(true);
      }
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Join Collaborative Room" maxWidth="max-w-md">
      <form onSubmit={handleJoin} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
            Room ID or Invite URL
          </label>
          <input
            type="text"
            placeholder="e.g. room-7f2e-4b91 or paste full link"
            value={roomIdInput}
            onChange={(e) => setRoomIdInput(e.target.value)}
            className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:border-brand-500 font-mono"
            required
            autoFocus
          />
        </div>

        {requiresPasscode && (
          <div className="animate-fade-in">
            <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-400" />
              Room Passcode Required
            </label>
            <input
              type="password"
              placeholder="Enter room passcode"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:border-brand-500"
              required
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-dark-700">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-dark-300 hover:text-white rounded-md hover:bg-dark-750 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-500 text-white rounded-md shadow-md transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogIn className="w-3.5 h-3.5" />}
            Join Room
          </button>
        </div>
      </form>
    </Modal>
  );
}

