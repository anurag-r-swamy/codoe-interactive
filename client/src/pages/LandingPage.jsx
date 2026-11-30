import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar.jsx';
import { CreateRoomModal } from '../components/CreateRoomModal.jsx';
import { JoinRoomModal } from '../components/JoinRoomModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  Code2,
  Users,
  Terminal,
  Zap,
  ShieldCheck,
  Globe,
  Sparkles,
  ArrowRight,
  Layers,
  CheckCircle,
  Play,
  Share2,
} from 'lucide-react';

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);

  const handleStartCoding = () => {
    if (isAuthenticated) {
      setIsCreateOpen(true);
    } else {
      navigate('/register');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-900 text-dark-100">
      <Navbar onOpenCreateRoom={() => setIsCreateOpen(true)} />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 md:pt-24 md:pb-28 px-4 border-b border-dark-800">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-tr from-brand-600/15 via-accent-cyan/15 to-transparent blur-3xl pointer-events-none -z-10" />

        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-accent-cyan" />
            <span>Real-Time Collaborative IDE Powered by Yjs CRDT</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Code Together. <span className="bg-gradient-to-r from-brand-400 via-accent-cyan to-emerald-400 bg-clip-text text-transparent">Build Together.</span> Ship Together.
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-dark-300 leading-relaxed">
            The high-performance, real-time collaborative code editor platform for engineering teams, pair programming, technical interviews, and classrooms.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <button
              onClick={handleStartCoding}
              className="flex items-center gap-2 px-6 py-3 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 transition-all transform hover:-translate-y-0.5"
            >
              Start Coding Now
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsJoinOpen(true)}
              className="flex items-center gap-2 px-6 py-3 rounded-lg bg-dark-800 hover:bg-dark-750 border border-dark-700 text-white font-semibold text-sm transition-all"
            >
              Join Room with Code
            </button>
          </div>

          {/* Feature Badges */}
          <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-dark-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-400" /> Conflict-Free Concurrent Editing
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-400" /> 12+ Language Execution Engines
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-400" /> Multi-Device LAN Collaboration
            </span>
          </div>
        </div>

        {/* Visual Mockup Preview */}
        <div className="max-w-4xl mx-auto mt-12 rounded-xl border border-dark-700 bg-dark-950 shadow-2xl overflow-hidden shadow-black/80">
          <div className="h-9 px-4 bg-dark-850 border-b border-dark-750 flex items-center justify-between text-xs text-dark-400">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
              <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
              <span className="ml-2 font-mono text-dark-300 font-semibold">codesync-workspace // main.js</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-emerald-400 text-[11px] font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                Live Sync (3 Users)
              </span>
            </div>
          </div>
          <div className="p-6 font-mono text-xs text-dark-200 leading-relaxed bg-[#0d1117] grid md:grid-cols-2 gap-4">
            <div>
              <span className="text-dark-500">// Real-time CRDT Document Synchronization</span><br />
              <span className="text-brand-400">async function</span> <span className="text-yellow-300">collaborate</span>() &#123;<br />
              &nbsp;&nbsp;<span className="text-purple-400">const</span> engine = <span className="text-accent-cyan">new</span> Y.Doc();<br />
              &nbsp;&nbsp;<span className="text-purple-400">const</span> state = engine.getText(<span className="text-emerald-400">'monaco'</span>);<br />
              &nbsp;&nbsp;<span className="text-dark-400">// Concurrent changes resolve automatically!</span><br />
              &nbsp;&nbsp;console.log(<span className="text-emerald-400">"Code together seamlessly."</span>);<br />
              &#125;
            </div>
            <div className="p-3 bg-dark-900 rounded border border-dark-750 flex flex-col justify-between">
              <div>
                <span className="text-dark-500 uppercase text-[10px] tracking-wider block mb-1">Execution Sandbox Output:</span>
                <p className="text-emerald-400 font-bold">&gt; Code together seamlessly.</p>
                <p className="text-dark-400 text-[11px] mt-1">Status: Execution Success (0.04s) | Exit Code: 0</p>
              </div>
              <div className="pt-3 border-t border-dark-800 flex items-center justify-between text-[11px] text-dark-400">
                <span>Active: Alice, Bob, Charlie</span>
                <span className="text-brand-400 font-semibold">Run Code</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-16 px-4 max-w-6xl mx-auto w-full">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Engineered for Modern Engineering Teams
          </h2>
          <p className="text-dark-400 text-sm mt-2">
            Every feature required for a smooth, production-grade pair programming experience.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl bg-dark-850 border border-dark-750 hover:border-dark-600 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-4">
              <Zap className="w-5 h-5 text-brand-400" />
            </div>
            <h3 className="font-semibold text-base text-white mb-2">Yjs CRDT Engine</h3>
            <p className="text-xs text-dark-400 leading-relaxed">
              Conflict-free concurrent document synchronization. Multiple developers type concurrently with zero race conditions and automatic offline recovery.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-dark-850 border border-dark-750 hover:border-dark-600 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
              <Terminal className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="font-semibold text-base text-white mb-2">Secure Code Execution</h3>
            <p className="text-xs text-dark-400 leading-relaxed">
              Integrated Judge0 execution backend adapter supporting Python, C++, Java, Go, Rust, C#, TypeScript, and more with timeouts and stdin.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-dark-850 border border-dark-750 hover:border-dark-600 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-accent-cyan/10 border border-accent-cyan/20 flex items-center justify-center mb-4">
              <Users className="w-5 h-5 text-accent-cyan" />
            </div>
            <h3 className="font-semibold text-base text-white mb-2">Live Presence & Cursors</h3>
            <p className="text-xs text-dark-400 leading-relaxed">
              Colored collaborator cursors, selection awareness, owner/editor/viewer access controls, and integrated persistent room chat.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-dark-800 text-center text-xs text-dark-500">
        <p>© 2026 CodeSync. Code Together. Build Together. Ship Together.</p>
        <p className="mt-1 text-[11px] text-dark-600">Built with MERN Stack + Monaco Editor + Yjs CRDT + Socket.IO</p>
      </footer>

      {/* Modals */}
      <CreateRoomModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
      <JoinRoomModal isOpen={isJoinOpen} onClose={() => setIsJoinOpen(false)} />
    </div>
  );
}

