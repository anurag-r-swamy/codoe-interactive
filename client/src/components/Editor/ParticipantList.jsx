import React from 'react';
import { useRoom } from '../../context/RoomContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Users, Crown, Shield, Eye, MoreVertical } from 'lucide-react';

export function ParticipantList() {
  const { participants, room, userRole, refetchRoom } = useRoom();
  const { user } = useAuth();
  const { showToast } = useToast();

  const isOwner = userRole === 'owner';

  const handleRoleChange = async (targetUserId, newRole) => {
    try {
      const res = await api.patch(`/rooms/${room.roomId}/role`, {
        targetUserId,
        role: newRole,
      });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        refetchRoom();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="w-64 h-full bg-dark-900 border-l border-dark-700 flex flex-col select-none">
      {/* Header */}
      <div className="h-9 px-3 border-b border-dark-700 bg-dark-850 flex items-center justify-between text-xs font-semibold text-dark-300 uppercase tracking-wider">
        <span className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-brand-400" />
          Participants
        </span>
        <span className="px-1.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-bold">
          {participants.length} online
        </span>
      </div>

      {/* Participants List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {participants.map((p, idx) => {
          const isCurrentUser = p.user._id === user?._id;
          const role = p.role || 'viewer';

          return (
            <div
              key={p.user._id || idx}
              className="flex items-center justify-between p-2 rounded-lg bg-dark-800/40 hover:bg-dark-800 transition-colors"
            >
              <div className="flex items-center gap-2 truncate">
                <div className="relative flex-shrink-0">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white uppercase shadow-sm"
                    style={{ backgroundColor: p.user.color || '#6366f1' }}
                  >
                    {p.user.displayName?.charAt(0) || 'U'}
                  </div>
                  <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400 border border-dark-900" />
                </div>

                <div className="truncate">
                  <p className="text-xs font-medium text-white truncate flex items-center gap-1">
                    {p.user.displayName}
                    {isCurrentUser && (
                      <span className="text-[10px] text-dark-400">(you)</span>
                    )}
                  </p>
                  <p className="text-[10px] text-dark-400 truncate">@{p.user.username}</p>
                </div>
              </div>

              {/* Role Badge / Actions */}
              <div className="flex items-center gap-1">
                {role === 'owner' ? (
                  <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    <Crown className="w-2.5 h-2.5" /> Owner
                  </span>
                ) : isOwner && !isCurrentUser ? (
                  <select
                    value={role}
                    onChange={(e) => handleRoleChange(p.user._id, e.target.value)}
                    className="text-[10px] font-medium bg-dark-900 border border-dark-700 text-dark-200 rounded px-1.5 py-0.5 focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                ) : (
                  <span
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      role === 'editor'
                        ? 'bg-brand-500/20 text-brand-300 border border-brand-500/30'
                        : 'bg-dark-700 text-dark-300 border border-dark-600'
                    }`}
                  >
                    {role === 'editor' ? <Shield className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

