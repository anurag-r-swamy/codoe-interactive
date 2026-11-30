import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './Modal.jsx';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Globe, Lock, Key, Code, Sparkles, Loader2 } from 'lucide-react';

const POPULAR_LANGUAGES = [
  { id: 'javascript', name: 'JavaScript', icon: 'JS', executable: true },
  { id: 'typescript', name: 'TypeScript', icon: 'TS', executable: true },
  { id: 'python', name: 'Python', icon: 'PY', executable: true },
  { id: 'java', name: 'Java', icon: 'JV', executable: true },
  { id: 'cpp', name: 'C++', icon: 'C++', executable: true },
  { id: 'c', name: 'C', icon: 'C', executable: true },
  { id: 'csharp', name: 'C#', icon: 'C#', executable: true },
  { id: 'go', name: 'Go', icon: 'GO', executable: true },
  { id: 'rust', name: 'Rust', icon: 'RS', executable: true },
  { id: 'php', name: 'PHP', icon: 'PHP', executable: true },
  { id: 'ruby', name: 'Ruby', icon: 'RB', executable: true },
  { id: 'sql', name: 'SQL', icon: 'SQL', executable: true },
  { id: 'html', name: 'HTML', icon: 'HTML', executable: false },
  { id: 'css', name: 'CSS', icon: 'CSS', executable: false },
  { id: 'json', name: 'JSON', icon: 'JSON', executable: false },
];

export function CreateRoomModal({ isOpen, onClose, onCreated }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    language: 'javascript',
    accessType: 'public',
    passcode: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('Please enter a room name', 'error');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/rooms', formData);
      if (res.data.success) {
        showToast('Room created successfully!', 'success');
        onClose();
        if (onCreated) onCreated(res.data.room);
        navigate(`/room/${res.data.room.roomId}`);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Collaborative Room" maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
            Room Name <span className="text-rose-400">*</span>
          </label>
          <input
            type="text"
            placeholder="e.g. Algorithms & Data Structures Team"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
            required
            autoFocus
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
            Description <span className="text-dark-500 font-normal lowercase">(optional)</span>
          </label>
          <textarea
            placeholder="Briefly describe what your team will build or solve..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
            Primary Programming Language
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-44 overflow-y-auto p-1 border border-dark-750 rounded-lg bg-dark-900/60">
            {POPULAR_LANGUAGES.map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => setFormData({ ...formData, language: lang.id })}
                className={`flex flex-col items-center justify-center p-2 rounded-md border text-center transition-all ${
                  formData.language === lang.id
                    ? 'bg-brand-600/20 border-brand-500 text-brand-300 shadow-sm'
                    : 'bg-dark-800/40 border-dark-700 text-dark-300 hover:text-white hover:border-dark-600'
                }`}
              >
                <span className="text-[11px] font-bold font-mono uppercase">{lang.icon}</span>
                <span className="text-[10px] mt-0.5 truncate w-full">{lang.name}</span>
                {lang.executable ? (
                  <span className="text-[8px] text-emerald-400 mt-0.5">runnable</span>
                ) : (
                  <span className="text-[8px] text-dark-500 mt-0.5">syntax</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
            Access Permissions
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'public', label: 'Public', icon: Globe, desc: 'Anyone can discover & join' },
              { id: 'invite', label: 'Invite Link', icon: Key, desc: 'Anyone with URL can join' },
              { id: 'private', label: 'Passcode', icon: Lock, desc: 'Requires secret passcode' },
            ].map((type) => {
              const Icon = type.icon;
              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, accessType: type.id })}
                  className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-all ${
                    formData.accessType === type.id
                      ? 'bg-brand-600/20 border-brand-500 text-white'
                      : 'bg-dark-800/40 border-dark-700 text-dark-400 hover:border-dark-600'
                  }`}
                >
                  <Icon className="w-4 h-4 mb-1 text-brand-400" />
                  <span className="text-xs font-medium text-dark-200">{type.label}</span>
                  <span className="text-[10px] text-dark-400 leading-tight mt-0.5">{type.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {formData.accessType === 'private' && (
          <div className="animate-fade-in">
            <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
              Room Passcode <span className="text-rose-400">*</span>
            </label>
            <input
              type="password"
              placeholder="Set a password for collaborators"
              value={formData.passcode}
              onChange={(e) => setFormData({ ...formData, passcode: e.target.value })}
              className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:border-brand-500"
              required={formData.accessType === 'private'}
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
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Create & Enter Room
          </button>
        </div>
      </form>
    </Modal>
  );
}

