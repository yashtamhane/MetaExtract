import { useEffect, useState } from 'react';

interface HackerStatsProps {
  filesScanned: number;
  filesProtected: number;
  totalTags: number;
}

function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const h = time.getHours().toString().padStart(2, '0');
  const m = time.getMinutes().toString().padStart(2, '0');
  const s = time.getSeconds().toString().padStart(2, '0');

  return (
    <div className="text-right">
      <div className="text-xs text-text-muted uppercase tracking-wider mb-0.5">Local Time</div>
      <div className="text-brand glow-green text-base font-bold tabular-nums">{h}:{m}:<span style={{ animation: 'pulse-soft 1s ease-in-out infinite' }}>{s}</span></div>
    </div>
  );
}

export default function HackerStats({ filesScanned, filesProtected, totalTags }: HackerStatsProps) {
  const [uptime, setUptime] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setUptime((u) => u + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const uptimeStr = `${Math.floor(uptime / 60).toString().padStart(2, '0')}:${(uptime % 60).toString().padStart(2, '0')}`;

  return (
    <div className="w-full px-5 sm:px-8 py-3 flex items-center gap-5 overflow-x-auto border-b border-border-subtle bg-bg-secondary/50">
      <StatBlock label="Files Scanned" value={filesScanned.toString()} color="text-brand" />
      <Sep />
      <StatBlock label="Protected" value={filesProtected.toString()} color="text-danger" />
      <Sep />
      <StatBlock label="Tags Found" value={totalTags.toString()} color="text-warning" />
      <Sep />
      <StatBlock label="Session" value={uptimeStr} color="text-text-secondary" />
      <div className="ml-auto flex items-center gap-4">
        <span className="text-xs text-text-muted hidden md:inline uppercase tracking-wider">
          {Intl.DateTimeFormat().resolvedOptions().timeZone}
        </span>
        <LiveClock />
      </div>
    </div>
  );
}

function StatBlock({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center gap-2 whitespace-nowrap">
      <span className="text-xs text-text-muted uppercase tracking-wider">{label}</span>
      <span className={`font-bold text-sm ${color}`}>{value}</span>
    </div>
  );
}

function Sep() {
  return <span className="text-border-default select-none text-sm">/</span>;
}
