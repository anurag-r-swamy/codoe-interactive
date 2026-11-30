import React, { useState } from 'react';
import { Navbar } from '../components/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { User, Mail, Calendar, Palette, Sparkles, Check, Loader2 } from 'lucide-react';

const AVATAR_COLORS = [
  '#6366f1', '#06b6d4', '#10b981', '#f59e0b',
  '#ec4899', '#8b5cf6', '#14b8a6', '#f97316',
  '#3b82f6', '#ef4444'
];

export function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [color, setColor] = useState(user?.color || '#6366f1');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast('Display name cannot be empty', 'error');
      return;
    }

    try {
      setLoading(true);
      const res = await api.patch('/users/me', {
        displayName: displayName.trim(),
        bio: bio.trim(),
        color,
      });

      if (res.data.success) {
        updateUser(res.data.user);
        showToast('Profile updated successfully!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-900 text-dark-100">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white tracking-tight">User Profile & Settings</h1>
          <p className="text-xs text-dark-400 mt-1">
            Personalize your presence, cursor avatar, and account details.
          </p>
        </div>

        <div className="bg-dark-850 border border-dark-700 rounded-xl p-6 shadow-xl">
          {/* Header Avatar Preview */}
          <div className="flex items-center gap-4 pb-6 border-b border-dark-750">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-2xl text-white uppercase shadow-lg shadow-black/40"
              style={{ backgroundColor: color }}
            >
              {displayName.charAt(0) || user?.username?.charAt(0) || 'U'}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">{displayName || user?.displayName}</h2>
              <p className="text-xs text-dark-400">@{user?.username}</p>
              <span className="inline-flex items-center gap-1 text-[11px] text-dark-500 mt-1">
                <Mail className="w-3 h-3" /> {user?.email}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 pt-6">
            <div>
              <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
                About / Bio
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Software engineer, open source contributor..."
                rows={3}
                className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-dark-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-brand-400" />
                Collaborator Cursor & Avatar Color
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center transition-transform hover:scale-110 shadow-sm"
                    style={{ backgroundColor: c }}
                  >
                    {color === c && <Check className="w-4 h-4 text-white drop-shadow" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-dark-750 flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow-md transition-all disabled:opacity-50"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Profile
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

