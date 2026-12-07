import { useMemo, useState } from 'react';
import { FileText, Plus, Search, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import type { NoteCategory } from '../db/types';
import { useEditorStore } from '../store/editor';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatRelativeTime } from '../lib/format';

const CATEGORIES: Array<{ value: NoteCategory; label: string }> = [
  { value: 'place', label: '地点' },
  { value: 'org', label: '组织' },
  { value: 'plot', label: '剧情' },
  { value: 'setting', label: '设定' },
  { value: 'other', label: '其他' },
];

function categoryLabel(value: NoteCategory): string {
  return CATEGORIES.find((item) => item.value === value)?.label ?? '其他';
}

export function NotesWorkspace() {
  const notes = useEditorStore((state) => state.notes);
  const selectedNoteId = useEditorStore((state) => state.selectedNoteId);
  const createNote = useEditorStore((state) => state.createNote);
  const updateNote = useEditorStore((state) => state.updateNote);
  const deleteNote = useEditorStore((state) => state.deleteNote);
  const selectNote = useEditorStore((state) => state.selectNote);

  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selectedNote = notes.find((note) => note.id === selectedNoteId) ?? null;

  const visibleNotes = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return notes;
    return notes.filter(
      (note) =>
        note.title.toLowerCase().includes(keyword) ||
        note.content.toLowerCase().includes(keyword),
    );
  }, [notes, search]);

  return (
    <div className="flex min-h-0 flex-1">
      <aside className="flex w-[300px] shrink-0 flex-col border-r border-[#e5e5ea] bg-[#fbfbfd] lg:w-[324px]">
        <div className="flex items-center justify-between px-4 pb-3 pt-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#5f6368]" />
            <h2 className="text-[13px] font-medium text-[#5f6368]">世界观备忘</h2>
            <span className="text-[12px] tabular-nums text-[#6b7280]">{notes.length}</span>
          </div>
          <Button
            variant="primary"
            size="sm"
            iconOnly
            title="新建备忘"
            onClick={() => createNote()}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a8f98]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索标题或内容"
              className="h-8 w-full rounded-[8px] border border-[#d6d6dc] bg-white pl-8 pr-2.5 text-[13px] text-[#1d1d1f] placeholder:text-[#8a8f98] transition-shadow focus:border-[#1d1d1f] focus:outline-none focus:ring-[3px] focus:ring-[#1d1d1f]/10"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-[#ececf0]">
          {visibleNotes.length === 0 ? (
            <div className="px-4 py-10 text-center text-[12px] leading-5 text-[#6b7280]">
              {notes.length === 0
                ? '还没有备忘。记录地名、组织、剧情等设定，方便日后回忆。'
                : '没有匹配的备忘'}
            </div>
          ) : (
            visibleNotes.map((note) => {
              const selected = note.id === selectedNoteId;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => selectNote(note.id)}
                  className={clsx(
                    'relative flex w-full flex-col items-start gap-1 border-b border-[#f0f0f3] px-4 py-2.5 text-left transition-colors',
                    selected ? 'bg-[#f0f0f3]' : 'hover:bg-[#f5f5f7]',
                  )}
                >
                  {selected ? (
                    <span className="absolute inset-y-0 left-0 w-[3px] bg-[#1d1d1f]" />
                  ) : null}
                  <span className="w-full truncate text-[13px] font-medium text-[#1d1d1f]">
                    {note.title.trim() || '未命名备忘'}
                  </span>
                  <span className="flex items-center gap-1.5 text-[12px] text-[#6b7280]">
                    <span className="rounded-full bg-white px-1.5 py-[1px] text-[11px] leading-4 text-[#5f6368] shadow-[0_0_0_1px_#e5e5ea]">
                      {categoryLabel(note.category)}
                    </span>
                    {formatRelativeTime(note.updatedAt)}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col bg-[#f5f5f7]">
        {selectedNote ? (
          <div className="flex min-h-0 flex-1 flex-col p-5 lg:p-6">
            <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col overflow-hidden rounded-[14px] border border-[#e5e5ea] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="border-b border-[#f0f0f3] px-5 py-4">
                <input
                  value={selectedNote.title}
                  onChange={(event) =>
                    updateNote(selectedNote.id, { title: event.target.value })
                  }
                  placeholder="备忘标题"
                  maxLength={60}
                  className="w-full bg-transparent text-[20px] font-semibold tracking-[-0.01em] text-[#1d1d1f] placeholder:text-[#b8b8c0] focus:outline-none"
                />
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {CATEGORIES.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => updateNote(selectedNote.id, { category: value })}
                      className={clsx(
                        'h-7 rounded-full border px-2.5 text-[12px] transition-colors',
                        selectedNote.category === value
                          ? 'border-[#1d1d1f] bg-[#1d1d1f] text-white'
                          : 'border-[#d6d6dc] text-[#6b7280] hover:border-[#b8b8c0] hover:text-[#1d1d1f]',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={selectedNote.content}
                onChange={(event) =>
                  updateNote(selectedNote.id, { content: event.target.value })
                }
                placeholder="记录这条设定……例如：荣国府是荣国公的府邸，是故事的主要发生地。"
                className="min-h-0 flex-1 resize-none bg-transparent px-5 py-4 text-[13px] leading-7 text-[#1d1d1f] placeholder:text-[#8a8f98] focus:outline-none"
              />

              <div className="flex items-center justify-between border-t border-[#f0f0f3] px-5 py-3">
                <span className="text-[12px] text-[#6b7280]">
                  更新于 {formatRelativeTime(selectedNote.updatedAt)}
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1 rounded text-[12px] text-[#6b7280] transition-colors hover:text-[#d92d20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  删除备忘
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-[14px] border border-[#e5e5ea] bg-white text-[#5f6368] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <FileText className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-[15px] font-semibold text-[#1d1d1f]">记录小说里的设定</h2>
            <p className="mt-2 max-w-md text-[13px] leading-6 text-[#6b7280]">
              地名、组织、剧情或世界观都可以记在这里，忘记时搜一下就能想起来。
            </p>
            <Button variant="primary" size="sm" className="mt-5" onClick={() => createNote()}>
              <Plus className="h-3.5 w-3.5" />
              新建备忘
            </Button>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmDelete}
        title="删除这条备忘？"
        description="删除后可通过撤销恢复。"
        confirmText="删除备忘"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          if (selectedNote) deleteNote(selectedNote.id);
        }}
      />
    </div>
  );
}
