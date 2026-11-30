import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar.jsx';
import { CreateRoomModal } from '../components/CreateRoomModal.jsx';
import { JoinRoomModal } from '../components/JoinRoomModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import {
  Plus,
  LogIn,
  Search,
  Code2,
  Users,
  Clock,
  Globe,
  Lock,
  Key,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  FolderCode,
} from 'lucide-react';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' | 'owned' | 'joined'
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);

  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/rooms?filter=${filter}&search=${encodeURIComponent(search)}`);
      if (res.data.success) {
        setRooms(res.data.rooms || []);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRooms();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchRooms]);

  const copyRoomInvite = async (roomId, e) => {
    e.stopPropagation();
    const url = `${window.location.origin}/room/${roomId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(roomId);
      showToast('Invite link copied!', 'success');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast('Could not copy link', 'error');
    }
  };

  const getLanguageColor = (lang) => {
    const colors = {
      javascript: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      typescript: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      python: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      cpp: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
      java: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      go: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
      rust: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
    };
    return colors[lang] || 'bg-brand-500/20 text-brand-300 border-brand-500/30';
  };

  const formatDate = (isoString) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-900 text-dark-100">
      <Navbar onOpenCreateRoom={() => setIsCreateOpen(true)} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-dark-800">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2">
              Welcome back, {user?.displayName}!
              <span className="text-xl">👋</span>
            </h1>
            <p className="text-xs sm:text-sm text-dark-400 mt-1">
              Jump back into ongoing sessions or launch a fresh collaborative workspace.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsJoinOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-dark-800 hover:bg-dark-750 border border-dark-700 text-white transition-all"
            >
              <LogIn className="w-4 h-4 text-dark-400" />
              Join with Room ID
            </button>

            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-md shadow-brand-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              Create New Room
            </button>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 my-6">
          {/* Tabs */}
          <div className="flex items-center p-1 bg-dark-850 border border-dark-750 rounded-lg w-full sm:w-auto">
            {[
              { id: 'all', label: 'All Rooms' },
              { id: 'owned', label: 'My Rooms' },
              { id: 'joined', label: 'Joined Sessions' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  filter === tab.id
                    ? 'bg-dark-700 text-white shadow-sm'
                    : 'text-dark-400 hover:text-dark-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-dark-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search rooms or languages..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-dark-850 border border-dark-700 rounded-lg text-xs text-white placeholder-dark-500 focus:outline-none focus:border-brand-500 transition-colors"
            />
          </div>
        </div>

        {/* Room Grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-44 rounded-xl bg-dark-850 border border-dark-750 p-5 animate-pulse" />
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center py-16 px-4 bg-dark-850/50 border border-dashed border-dark-750 rounded-2xl">
            <FolderCode className="w-12 h-12 text-dark-600 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-white">No rooms found</h3>
            <p className="text-xs text-dark-400 mt-1 max-w-sm mx-auto">
              {search
                ? `No collaborative rooms match "${search}". Try another search term.`
                : filter === 'owned'
                ? "You haven't created any rooms yet. Click 'Create New Room' to start coding!"
                : "No active rooms available right now. Launch one in seconds!"}
            </p>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-500 text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Create Room
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((room) => {
              const isOwner = room.ownerId?._id === user?._id;

              return (
                <div
                  key={room._id}
                  onClick={() => navigate(`/room/${room.roomId}`)}
                  className="group relative flex flex-col justify-between p-5 rounded-xl bg-dark-850 border border-dark-750 hover:border-dark-600 hover:shadow-xl transition-all cursor-pointer"
                >
                  <div>
                    {/* Top row: Badges and Actions */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${getLanguageColor(
                          room.language
                        )}`}
                      >
                        {room.language}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-dark-400 flex items-center gap-1 bg-dark-900 px-2 py-0.5 rounded border border-dark-750">
                          {room.accessType === 'public' && <Globe className="w-3 h-3 text-emerald-400" />}
                          {room.accessType === 'invite' && <Key className="w-3 h-3 text-blue-400" />}
                          {room.accessType === 'private' && <Lock className="w-3 h-3 text-amber-400" />}
                          <span className="capitalize">{room.accessType}</span>
                        </span>

                        <button
                          onClick={(e) => copyRoomInvite(room.roomId, e)}
                          className="p-1 rounded bg-dark-800 hover:bg-dark-700 text-dark-400 hover:text-white transition-colors"
                          title="Copy invitation link"
                        >
                          {copiedId === room.roomId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Room Name and Description */}
                    <h3 className="font-semibold text-sm text-white group-hover:text-brand-300 transition-colors line-clamp-1">
                      {room.name}
                    </h3>
                    <p className="text-xs text-dark-400 mt-1 line-clamp-2 leading-relaxed">
                      {room.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Bottom Footer Details */}
                  <div className="pt-4 mt-4 border-t border-dark-800 flex items-center justify-between text-[11px] text-dark-400">
                    {/* Owner avatar & name */}
                    <div className="flex items-center gap-1.5 truncate max-w-[150px]">
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[9px] text-white uppercase flex-shrink-0"
                        style={{ backgroundColor: room.ownerId?.color || '#6366f1' }}
                      >
                        {room.ownerId?.displayName?.charAt(0) || 'U'}
                      </div>
                      <span className="truncate">
                        {isOwner ? 'Created by you' : room.ownerId?.displayName || 'Unknown'}
                      </span>
                    </div>

                    {/* Updated time */}
                    <span className="flex items-center gap-1 flex-shrink-0">
                      <Clock className="w-3 h-3 text-dark-500" />
                      {formatDate(room.updatedAt)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modals */}
      <CreateRoomModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => fetchRooms()}
      />
      <JoinRoomModal isOpen={isJoinOpen} onClose={() => setIsJoinOpen(false)} />
    </div>
  );
}

