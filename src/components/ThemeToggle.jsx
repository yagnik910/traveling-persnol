import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'auto', label: 'Auto (match device)', icon: Monitor },
];

export default function ThemeToggle({ compact = false }) {
  const { mode, setMode } = useTheme();

  // Phones: one button that cycles light -> dark -> auto (saves header space).
  if (compact) {
    const i = OPTIONS.findIndex((o) => o.value === mode);
    const current = OPTIONS[i === -1 ? 2 : i];
    const nextOpt = OPTIONS[(i + 1) % OPTIONS.length];
    const Icon = current.icon;
    return (
      <button
        type="button"
        onClick={() => setMode(nextOpt.value)}
        className="btn-secondary !px-3"
        aria-label={`Theme: ${current.label}. Tap to switch to ${nextOpt.label}.`}
        title={`Theme: ${current.label}`}
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div role="radiogroup" aria-label="Colour theme" className="inline-flex rounded-xl border border-line bg-card p-1">
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setMode(value)}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
              active ? 'bg-primary text-white' : 'text-ink-soft hover:bg-muted hover:text-ink'
            }`}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}
