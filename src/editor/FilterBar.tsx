import { useEditorStore } from '../store/editor';
import { Filter } from 'lucide-react';
import { clsx } from 'clsx';

export function FilterBar() {
  const tags = useEditorStore((state) => state.tags);
  const characters = useEditorStore((state) => state.characters);
  const filterTagIds = useEditorStore((state) => state.filterTagIds);
  const filterMode = useEditorStore((state) => state.filterMode);
  const setFilterTagIds = useEditorStore((state) => state.setFilterTagIds);
  const setFilterMode = useEditorStore((state) => state.setFilterMode);
  const clearFilter = useEditorStore((state) => state.clearFilter);

  if (tags.length === 0) return null;

  const activeSet = new Set(filterTagIds);
  const hasFilter = filterTagIds.length > 0;
  const matchedCount = hasFilter
    ? characters.filter((character) => character.tagIds.some((tagId) => activeSet.has(tagId)))
        .length
    : characters.length;

  const toggleTag = (tagId: string) => {
    setFilterTagIds(
      activeSet.has(tagId)
        ? filterTagIds.filter((id) => id !== tagId)
        : [...filterTagIds, tagId],
    );
  };

  return (
    <div className="flex h-12 shrink-0 items-center gap-3 overflow-x-auto border-b border-[#e5e5ea] bg-white/90 px-4 backdrop-blur-sm">
      <span className="flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-[#5f6368]">
        <Filter className="h-3.5 w-3.5 text-[#8a8f98]" />
        标签筛选
      </span>

      <div className="flex items-center gap-1.5">
        {tags.map((tag) => {
          const active = activeSet.has(tag.id);
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => toggleTag(tag.id)}
              className={clsx(
                'inline-flex h-[26px] shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[12px] transition-colors',
                active
                  ? 'font-medium text-[#1d1d1f]'
                  : 'border-[#d6d6dc] text-[#5f6368] hover:border-[#b8b8c0] hover:bg-[#f5f5f7]',
              )}
              style={
                active
                  ? { borderColor: tag.color, backgroundColor: `${tag.color}14` }
                  : undefined
              }
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: tag.color }}
              />
              {tag.name}
            </button>
          );
        })}
      </div>

      {hasFilter ? (
        <div className="ml-auto flex shrink-0 items-center gap-3 pl-4">
          <span className="text-[12px] tabular-nums text-[#6b7280]">
            命中 <b className="font-semibold text-[#1d1d1f]">{matchedCount}</b> 人
          </span>
          <div className="inline-flex items-center rounded-[8px] bg-[#f0f0f3] p-0.5">
            {(
              [
                { value: 'dim', label: '淡化' },
                { value: 'hide', label: '仅显示' },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilterMode(item.value)}
                className={clsx(
                  'h-6 rounded-[6px] px-2.5 text-[12px] transition-all',
                  filterMode === item.value
                    ? 'bg-white font-medium text-[#1d1d1f] shadow-[0_1px_2px_rgba(15,23,42,0.12)]'
                    : 'text-[#6b7280] hover:text-[#1d1d1f]',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={clearFilter}
            className="rounded text-[12px] text-[#6b7280] transition-colors hover:text-[#1d1d1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d1d1f]/25"
          >
            清除筛选
          </button>
        </div>
      ) : (
        <span className="ml-auto shrink-0 text-[12px] text-[#6b7280]">
          点击标签筛选相关人物
        </span>
      )}
    </div>
  );
}
