import { EntryMetadata } from '../../lib/ipc';

const TAG_COLORS = [
  'var(--kv-accent)',
  'var(--kv-warning)',
  '#60a5fa',
  '#f472b6',
  '#34d399',
  '#a78bfa',
];

interface TagCloudProps {
  entries: EntryMetadata[];
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
}

export function TagCloud({ entries, selectedTags, onToggleTag }: TagCloudProps) {
  // Build tag frequency map
  const tagMap = new Map<string, number>();
  entries.forEach((e) => {
    e.tags?.split(',').forEach((t) => {
      const trimmed = t.trim();
      if (trimmed) tagMap.set(trimmed, (tagMap.get(trimmed) ?? 0) + 1);
    });
  });

  const tags = Array.from(tagMap.entries()).sort((a, b) => b[1] - a[1]);

  if (tags.length === 0) {
    return <p className="text-xs text-[var(--kv-ink-3)] px-2 py-3">No tags yet</p>;
  }

  return (
    <div className="flex flex-wrap gap-1.5 px-2 py-2">
      {tags.map(([tag, count], i) => {
        const color = TAG_COLORS[i % TAG_COLORS.length];
        const active = selectedTags.includes(tag);
        return (
          <button
            key={tag}
            onClick={() => onToggleTag(tag)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-[var(--kv-r-full)] text-[11px] font-mono transition-all"
            style={{
              backgroundColor: active ? color : `color-mix(in srgb, ${color} 15%, transparent)`,
              color: active ? 'var(--kv-bg)' : color,
              border: `1px solid ${color}40`,
            }}
          >
            {tag}
            <span className="opacity-60">{count}</span>
          </button>
        );
      })}
    </div>
  );
}
