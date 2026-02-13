import type { AppMode } from '../types/metadata';

interface HeaderProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  persistEnabled: boolean;
  onPersistToggle: (enabled: boolean) => void;
}

export default function Header({ mode, onModeChange, persistEnabled, onPersistToggle }: HeaderProps) {
  return (
    <header className="bg-bg-secondary sticky top-0 z-40">
      <div className="w-full px-5 sm:px-8 h-20 flex items-center justify-between border-b border-border-subtle">
        {/* Logo */}
        <div className="flex items-center gap-4">
          {/* 3D Shield */}
          <svg className="w-11 h-11" viewBox="0 0 32 32" fill="none" style={{ filter: 'drop-shadow(0 2px 4px rgba(255,23,68,0.4))' }}>
            {/* Outer shield shape */}
            <path
              d="M16 2L5 7.5v7c0 7.3 4.4 14 11 16 6.6-2 11-8.7 11-16v-7L16 2z"
              fill="#cc1133"
              stroke="#ff1744"
              strokeWidth="0.8"
              strokeLinejoin="round"
            />
            {/* Left half — darker for depth */}
            <path
              d="M16 2L5 7.5v7c0 7.3 4.4 14 11 16V2z"
              fill="#990d28"
            />
            {/* Inner border — inset shield outline */}
            <path
              d="M16 5.5L8 9.2v5.3c0 5.5 3.3 10.5 8 12 4.7-1.5 8-6.5 8-12V9.2L16 5.5z"
              fill="none"
              stroke="#ff1744"
              strokeWidth="0.6"
              strokeOpacity="0.5"
              strokeLinejoin="round"
            />
            {/* Center vertical line — gives the split/riveted look */}
            <line x1="16" y1="4" x2="16" y2="28" stroke="#ff1744" strokeWidth="0.7" strokeOpacity="0.35" />
            {/* Highlight on right half — specular reflection */}
            <path
              d="M16 5.5L24 9.2v5.3c0 5.5-3.3 10.5-8 12V5.5z"
              fill="#ff1744"
              fillOpacity="0.12"
            />
            {/* Top highlight edge */}
            <path
              d="M16 2L27 7.5"
              stroke="#ff4466"
              strokeWidth="0.5"
              strokeOpacity="0.4"
            />
          </svg>
          <span className="text-2xl font-black text-text-primary tracking-wider uppercase">
            Meta<span className="text-danger glow-red">Extract</span>
          </span>
        </div>

        {/* Center status */}
        <div className="hidden md:flex items-center gap-3 text-sm text-text-muted uppercase tracking-widest">
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-brand" style={{ animation: 'pulse-soft 2s ease-in-out infinite' }} />
            system online
          </span>
          <span className="text-border-default">|</span>
          <span>client-side only</span>
        </div>

        {/* Persist toggle */}
        <button
          onClick={() => onPersistToggle(!persistEnabled)}
          className="flex items-center gap-2.5 group"
          title={persistEnabled ? 'Session data saved to browser storage' : 'Session data lost on reload'}
        >
          <span className="text-xs text-text-muted uppercase tracking-wider hidden sm:inline">
            {persistEnabled ? 'persist on' : 'persist off'}
          </span>
          <div className={`relative w-9 h-5 rounded-full transition-colors ${persistEnabled ? 'bg-brand/30' : 'bg-bg-elevated border border-border-default'}`}>
            <div className={`absolute top-0.5 w-4 h-4 rounded-full transition-all ${
              persistEnabled
                ? 'left-[18px] bg-brand shadow-[0_0_6px_rgba(0,255,65,0.5)]'
                : 'left-0.5 bg-text-muted'
            }`} />
          </div>
        </button>
      </div>

      {/* Mode Tabs — full-width underline style */}
      <div className="w-full flex border-b border-border-default">
        <button
          onClick={() => onModeChange('analyze')}
          className={`flex-1 py-4 text-base font-bold uppercase tracking-widest transition-all relative ${
            mode === 'analyze'
              ? 'text-brand'
              : 'text-text-muted hover:text-text-secondary'
          }`}
        >
          <div className="flex items-center justify-center gap-2.5">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M16 16l5 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            Analyze
          </div>
          {mode === 'analyze' && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand" style={{ boxShadow: '0 0 8px rgba(0,255,65,0.5)' }} />
          )}
        </button>
        <div className="w-px bg-border-default" />
        <button
          onClick={() => onModeChange('sanitize')}
          className={`flex-1 py-4 text-base font-bold uppercase tracking-widest transition-all relative ${
            mode === 'sanitize'
              ? 'text-brand'
              : 'text-text-muted hover:text-text-secondary'
          }`}
        >
          <div className="flex items-center justify-center gap-2.5">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L4 6v5c0 5.5 3.3 10.5 8 12 4.7-1.5 8-6.5 8-12V6l-8-4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <path d="M9 12l2 2 4-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Sanitize
          </div>
          {mode === 'sanitize' && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand" style={{ boxShadow: '0 0 8px rgba(0,255,65,0.5)' }} />
          )}
        </button>
      </div>
    </header>
  );
}
