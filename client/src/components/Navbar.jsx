import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Code2, Plus, LogOut, User, LayoutDashboard, Share2, Sparkles } from 'lucide-react';

export function Navbar({ onOpenCreateRoom }) {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="h-14 border-b border-dark-700 bg-dark-900/90 backdrop-blur-md sticky top-0 z-40 px-4 md:px-6 flex items-center justify-between">
      {/* Brand */}
      <div className="flex items-center gap-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-accent-cyan p-0.5 shadow-lg shadow-brand-500/20 group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-dark-900 rounded-[7px] flex items-center justify-center">
              <Code2 className="w-4 h-4 text-brand-400 group-hover:text-accent-cyan transition-colors" />
            </div>
          </div>
          <div>
            <span className="font-bold text-base tracking-tight text-white flex items-center gap-1.5">
              CodeSync
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300 border border-brand-500/30">
                v1.0
              </span>
            </span>
          </div>
        </Link>

        {isAuthenticated && (
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <Link
              to="/dashboard"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-dark-300 hover:text-white hover:bg-dark-800 transition-colors"
            >
              <LayoutDashboard className="w-4 h-4 text-dark-400" />
              Dashboard
            </Link>
          </nav>
        )}
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        {isAuthenticated ? (
          <>
            {onOpenCreateRoom && (
              <button
                onClick={onOpenCreateRoom}
                className="hidden sm:flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md bg-brand-600 hover:bg-brand-500 text-white shadow-sm transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                New Room
              </button>
            )}

            {/* User Profile dropdown / pill */}
            <div className="flex items-center gap-2 pl-2 border-l border-dark-700">
              <Link
                to="/profile"
                className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-dark-800 transition-colors"
                title="View Profile"
              >
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white uppercase shadow"
                  style={{ backgroundColor: user.color || '#6366f1' }}
                >
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.displayName} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    user.displayName?.charAt(0) || user.username?.charAt(0) || 'U'
                  )}
                </div>
                <div className="hidden sm:block text-left text-xs">
                  <p className="font-medium text-dark-100 leading-none truncate max-w-[110px]">
                    {user.displayName}
                  </p>
                  <p className="text-[10px] text-dark-400 leading-none mt-0.5">@{user.username}</p>
                </div>
              </Link>

              <button
                onClick={handleLogout}
                className="p-1.5 rounded-md text-dark-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="text-xs font-medium px-3 py-1.5 rounded-md text-dark-300 hover:text-white hover:bg-dark-800 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-xs font-semibold px-3 py-1.5 rounded-md bg-brand-600 hover:bg-brand-500 text-white shadow-sm transition-all"
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

