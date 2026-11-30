import React, { useState, useRef, useEffect } from 'react';
import { useRoom } from '../../context/RoomContext.jsx';
import { ChevronDown, Search, Check, Play, FileCode } from 'lucide-react';

const LANGUAGES = [
  { id: 'javascript', name: 'JavaScript', monacoId: 'javascript', executable: true },
  { id: 'typescript', name: 'TypeScript', monacoId: 'typescript', executable: true },
  { id: 'python', name: 'Python 3', monacoId: 'python', executable: true },
  { id: 'java', name: 'Java 17', monacoId: 'java', executable: true },
  { id: 'cpp', name: 'C++ 20', monacoId: 'cpp', executable: true },
  { id: 'c', name: 'C (GCC)', monacoId: 'c', executable: true },
  { id: 'csharp', name: 'C#', monacoId: 'csharp', executable: true },
  { id: 'go', name: 'Go', monacoId: 'go', executable: true },
  { id: 'rust', name: 'Rust', monacoId: 'rust', executable: true },
  { id: 'php', name: 'PHP', monacoId: 'php', executable: true },
  { id: 'ruby', name: 'Ruby', monacoId: 'ruby', executable: true },
  { id: 'sql', name: 'SQL (SQLite)', monacoId: 'sql', executable: true },
  { id: 'html', name: 'HTML5', monacoId: 'html', executable: false },
  { id: 'css', name: 'CSS3', monacoId: 'css', executable: false },
  { id: 'json', name: 'JSON', monacoId: 'json', executable: false },
];

export function LanguageSelector({ currentLanguage, onSelectLanguage }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef(null);

  const selectedLang = LANGUAGES.find((l) => l.id === currentLanguage || l.monacoId === currentLanguage) || LANGUAGES[0];

  const filtered = LANGUAGES.filter((l) =>
    l.name.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-dark-800 border border-dark-700 hover:border-dark-600 text-dark-200 hover:text-white transition-colors"
      >
        <span className="w-2 h-2 rounded-full bg-brand-400" />
        <span>{selectedLang.name}</span>
        <ChevronDown className="w-3.5 h-3.5 text-dark-400" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-56 rounded-lg bg-dark-850 border border-dark-700 shadow-2xl z-50 overflow-hidden animate-scale-up">
          <div className="p-2 border-b border-dark-700 bg-dark-900/50">
            <div className="flex items-center gap-1.5 px-2 py-1 bg-dark-800 border border-dark-700 rounded-md">
              <Search className="w-3.5 h-3.5 text-dark-400" />
              <input
                type="text"
                placeholder="Search language..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent text-xs text-white placeholder-dark-500 focus:outline-none"
                autoFocus
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {filtered.map((lang) => (
              <button
                key={lang.id}
                onClick={() => {
                  onSelectLanguage(lang.id);
                  setIsOpen(false);
                  setSearch('');
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left transition-colors ${
                  selectedLang.id === lang.id
                    ? 'bg-brand-600/20 text-brand-300 font-semibold'
                    : 'text-dark-300 hover:text-white hover:bg-dark-800'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {lang.executable ? (
                    <Play className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                  ) : (
                    <FileCode className="w-3 h-3 text-dark-400 flex-shrink-0" />
                  )}
                  <span className="truncate">{lang.name}</span>
                </div>
                {selectedLang.id === lang.id && <Check className="w-3.5 h-3.5 text-brand-400" />}
              </button>
            ))}
          </div>

          <div className="px-3 py-1.5 bg-dark-900/80 border-t border-dark-750 text-[10px] text-dark-400 flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Play className="w-2.5 h-2.5 text-emerald-400" /> Executable
            </span>
            <span className="flex items-center gap-1">
              <FileCode className="w-2.5 h-2.5 text-dark-400" /> Syntax only
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

