import React, { useState } from 'react';
import { Modal } from '../Modal.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Copy, Check, Globe, Wifi, QrCode, ShieldCheck } from 'lucide-react';

export function ShareModal({ isOpen, onClose, roomId, roomName, passcode }) {
  const { showToast } = useToast();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLan, setCopiedLan] = useState(false);

  const currentUrl = window.location.href;
  const lanHost = window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' 
    ? window.location.hostname 
    : '172.17.1.20';
  const lanPort = window.location.port || '5173';
  const lanUrl = `http://${lanHost}:${lanPort}/room/${roomId}`;

  const copyToClipboard = async (text, setCopiedState) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedState(true);
      showToast('Copied to clipboard!', 'success');
      setTimeout(() => setCopiedState(false), 2000);
    } catch {
      showToast('Failed to copy', 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Share & Invite Collaborators" maxWidth="max-w-md">
      <div className="space-y-4 text-xs">
        <div>
          <label className="block text-[11px] font-semibold text-dark-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-brand-400" />
            Invitation Link
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={currentUrl}
              className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-dark-200 select-all font-mono focus:outline-none"
            />
            <button
              onClick={() => copyToClipboard(currentUrl, setCopiedLink)}
              className="flex items-center gap-1 px-3 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg font-medium transition-colors flex-shrink-0"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Local Network / Wi-Fi Demo Link */}
        <div className="p-3 rounded-lg bg-dark-900 border border-dark-750">
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-semibold text-accent-cyan uppercase tracking-wider flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-accent-cyan" />
              Local Network / LAN Demo Link
            </label>
            <span className="text-[10px] text-dark-400">Same Wi-Fi network</span>
          </div>
          <p className="text-[11px] text-dark-400 mb-2">
            Other laptops, phones, or tablets connected to your Wi-Fi can join this room instantly:
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={lanUrl}
              className="w-full px-2.5 py-1.5 bg-dark-850 border border-dark-700 rounded text-accent-cyan select-all font-mono focus:outline-none text-[11px]"
            />
            <button
              onClick={() => copyToClipboard(lanUrl, setCopiedLan)}
              className="px-2.5 py-1.5 bg-dark-750 hover:bg-dark-700 text-white rounded font-medium transition-colors flex-shrink-0"
            >
              {copiedLan ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-dark-300 uppercase tracking-wider mb-1.5">
            Room ID
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={roomId}
              className="w-full px-3 py-2 bg-dark-900 border border-dark-700 rounded-lg text-dark-200 select-all font-mono focus:outline-none"
            />
            <button
              onClick={() => copyToClipboard(roomId, setCopiedId)}
              className="px-3 py-2 bg-dark-800 hover:bg-dark-700 text-white rounded-lg font-medium transition-colors flex-shrink-0"
            >
              {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {passcode && (
          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300">
            <p className="font-semibold text-xs flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Room Passcode Protected
            </p>
            <p className="text-[11px] mt-0.5 text-amber-200/80">
              Passcode: <code className="bg-dark-900 px-1 py-0.5 rounded font-mono">{passcode}</code>
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}

