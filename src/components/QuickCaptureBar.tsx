import { FormEvent, useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Plus } from 'lucide-react';

interface QuickCaptureBarProps {
  onAdd: (rawInput: string) => boolean;
}

const SMART_TAGS = [
  { tag: '!1', hint: 'Top 3' },
  { tag: '#quick', hint: 'Quick Wins' },
  { tag: '@wait', hint: 'Waiting On' },
];

export function QuickCaptureBar({ onAdd }: QuickCaptureBarProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditable) {
        if (e.key === 'Escape' && target === inputRef.current) {
          inputRef.current?.blur();
        }
        return;
      }

      if (e.key === '/' || e.key.toLowerCase() === 'n') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    const added = onAdd(value);
    if (added) {
      setValue('');
    }
  };

  const insertTag = (tag: string) => {
    setValue((prev) => {
      const trimmed = prev.trimEnd();
      if (trimmed.toLowerCase().split(/\s+/).includes(tag.toLowerCase())) {
        return prev;
      }
      return trimmed ? `${trimmed} ${tag} ` : `${tag} `;
    });
    inputRef.current?.focus();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="relative flex items-center rounded-xl border border-zinc-200 bg-white shadow-xs transition-all focus-within:border-zinc-400 focus-within:ring-2 focus-within:ring-zinc-900/5 dark:border-zinc-800 dark:bg-zinc-900 dark:focus-within:border-zinc-600 dark:focus-within:ring-zinc-100/5">
        <Plus className="ml-3.5 h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Add a task… try !1, #quick, or @wait"
          aria-label="Quick capture task"
          className="w-full bg-transparent px-3 py-3 text-sm text-zinc-900 placeholder-zinc-400 outline-none dark:text-zinc-100 dark:placeholder-zinc-500"
        />
        <div className="mr-2 flex items-center gap-1.5">
          <kbd className="hidden rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[11px] font-medium text-zinc-400 sm:inline-block dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-500">
            /
          </kbd>
          <button
            type="submit"
            disabled={!value.trim()}
            aria-label="Add task"
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-zinc-900 px-2.5 text-xs font-medium text-white transition-opacity hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <span className="hidden sm:inline">Add</span>
            <CornerDownLeft className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span className="mr-0.5 text-zinc-400 dark:text-zinc-500">Tags:</span>
        {SMART_TAGS.map((item) => (
          <button
            key={item.tag}
            type="button"
            onClick={() => insertTag(item.tag)}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-200/80 bg-zinc-100/70 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-200/70 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
          >
            <span>{item.tag}</span>
            <span className="font-sans text-zinc-400 dark:text-zinc-500">
              {item.hint}
            </span>
          </button>
        ))}
      </div>
    </form>
  );
}
