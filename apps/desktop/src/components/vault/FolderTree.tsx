import { useState } from 'react';

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  children?: Folder[];
}

interface FolderTreeProps {
  folders: Folder[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onCreateFolder: (name: string, parentId: string | null) => void;
  onDeleteFolder: (id: string) => void;
}

export function FolderTree({ folders, selectedId, onSelect, onCreateFolder, onDeleteFolder }: FolderTreeProps) {
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const roots = folders.filter((f) => !f.parentId);

  return (
    <div className="flex flex-col gap-0.5">
      {/* All entries */}
      <button
        onClick={() => onSelect(null)}
        className={['flex items-center gap-2 px-2 py-1.5 rounded-[var(--kv-r-sm)] text-sm transition-colors w-full text-left',
          selectedId === null ? 'bg-[var(--kv-accent-ghost)] text-[var(--kv-accent)]' : 'text-[var(--kv-ink-2)] hover:bg-[var(--kv-surface-el)]',
        ].join(' ')}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          <rect x="2" y="2" width="10" height="10" rx="2" />
          <path d="M5 7h4M5 5h2M5 9h3" />
        </svg>
        All entries
      </button>

      {roots.map((f) => (
        <FolderNode
          key={f.id}
          folder={f}
          allFolders={folders}
          selectedId={selectedId}
          onSelect={onSelect}
          onDelete={onDeleteFolder}
          depth={0}
        />
      ))}

      {/* Create folder */}
      {creating ? (
        <div className="flex items-center gap-1 px-2 py-1">
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newName.trim()) {
                onCreateFolder(newName.trim(), null);
                setNewName('');
                setCreating(false);
              }
              if (e.key === 'Escape') { setNewName(''); setCreating(false); }
            }}
            placeholder="Folder name…"
            className="flex-1 bg-[var(--kv-surface-el)] border border-[var(--kv-accent)] rounded-[var(--kv-r-sm)] px-2 py-1 text-xs text-[var(--kv-ink)] focus:outline-none"
          />
        </div>
      ) : (
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 px-2 py-1.5 text-xs text-[var(--kv-ink-3)] hover:text-[var(--kv-accent)] transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M6 2v8M2 6h8" />
          </svg>
          New folder
        </button>
      )}
    </div>
  );
}

function FolderNode({ folder, allFolders, selectedId, onSelect, onDelete, depth }: {
  folder: Folder;
  allFolders: Folder[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  depth: number;
}) {
  const [open, setOpen] = useState(true);
  const children = allFolders.filter((f) => f.parentId === folder.id);

  return (
    <div style={{ paddingLeft: depth * 12 }}>
      <div className={['flex items-center gap-1 px-2 py-1.5 rounded-[var(--kv-r-sm)] group',
        selectedId === folder.id ? 'bg-[var(--kv-accent-ghost)] text-[var(--kv-accent)]' : 'text-[var(--kv-ink-2)] hover:bg-[var(--kv-surface-el)]',
      ].join(' ')}>
        {children.length > 0 && (
          <button onClick={() => setOpen(!open)} className="p-0.5 text-[var(--kv-ink-3)]">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" style={{ transform: open ? 'rotate(90deg)' : '' }}>
              <path d="M3 2l4 3-4 3" />
            </svg>
          </button>
        )}
        <button onClick={() => onSelect(folder.id)} className="flex-1 text-left text-sm flex items-center gap-1.5">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
            <path d="M1 4a1 1 0 0 1 1-1h3l1 1.5h5a1 1 0 0 1 1 1V10a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V4z" />
          </svg>
          {folder.name}
        </button>
        <button
          onClick={() => onDelete(folder.id)}
          className="opacity-0 group-hover:opacity-100 p-0.5 text-[var(--kv-ink-3)] hover:text-[var(--kv-danger)] transition-all"
          title="Delete folder"
        >
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <path d="M1.5 1.5l8 8M9.5 1.5l-8 8" />
          </svg>
        </button>
      </div>
      {open && children.map((child) => (
        <FolderNode key={child.id} folder={child} allFolders={allFolders} selectedId={selectedId} onSelect={onSelect} onDelete={onDelete} depth={depth + 1} />
      ))}
    </div>
  );
}
