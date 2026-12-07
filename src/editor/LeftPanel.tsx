import { useEffect, useMemo, useState } from 'react';
import { useReactFlow } from '@xyflow/react';
import { MousePointerClick, Plus, Search, Tags, Users } from 'lucide-react';
import { clsx } from 'clsx';
import { useEditorStore } from '../store/editor';
import { Button } from '../components/ui/Button';
import { CharacterForm } from './CharacterForm';
import { RelationForm } from './RelationForm';
import { TagManager } from './TagManager';
import { avatarColorClass, initialOf } from '../lib/format';
import { findFreePosition } from '../lib/placement';

export function LeftPanel() {
  const characters = useEditorStore((state) => state.characters);
  const tags = useEditorStore((state) => state.tags);
  const relations = useEditorStore((state) => state.relations);
  const selectedCharacterId = useEditorStore((state) => state.selectedCharacterId);
  const selectedRelationId = useEditorStore((state) => state.selectedRelationId);
  const selectCharacter = useEditorStore((state) => state.selectCharacter);
  const createCharacter = useEditorStore((state) => state.createCharacter);

  const { screenToFlowPosition } = useReactFlow();
  const [search, setSearch] = useState('');
  const [tagManagerOpen, setTagManagerOpen] = useState(false);
  const [panelView, setPanelView] = useState<'list' | 'detail'>('list');

  useEffect(() => {
    if (selectedCharacterId || selectedRelationId) setPanelView('detail');
  }, [selectedCharacterId, selectedRelationId]);

  const tagMap = useMemo(() => new Map(tags.map((tag) => [tag.id, tag])), [tags]);
  const selectedCharacter = characters.find((character) => character.id === selectedCharacterId);
  const selectedRelation = relations.find((relation) => relation.id === selectedRelationId);
  const relationSource = selectedRelation
    ? characters.find((character) => character.id === selectedRelation.sourceId)
    : undefined;
  const relationTarget = selectedRelation
    ? characters.find((character) => character.id === selectedRelation.targetId)
    : undefined;

  const keyword = search.trim().toLowerCase();
  const visibleCharacters = keyword
    ? characters.filter(
        (character) =>
          character.name.toLowerCase().includes(keyword) ||
          character.firstChapter.toLowerCase().includes(keyword),
      )
    : characters;

  const handleCreate = () => {
    const canvas = document.querySelector('.react-flow');
    const rect = canvas?.getBoundingClientRect();
    const screenX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const screenY = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    const position = screenToFlowPosition({ x: screenX, y: screenY });
    createCharacter(findFreePosition(characters, position));
  };

  return (
    <aside className="flex w-[300px] shrink-0 flex-col border-r border-[#e5e5ea] bg-[#fbfbfd] lg:w-[324px] xl:w-[348px]">
      <div className="flex items-center justify-between px-4 pb-3 pt-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#8a8f98]" />
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">人物</h2>
          <span className="rounded-full bg-[#f0f0f3] px-2 py-0.5 text-[12px] tabular-nums text-[#5f6368]">
            {characters.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            title="标签管理"
            onClick={() => setTagManagerOpen(true)}
          >
            <Tags className="h-4 w-4" />
          </Button>
          <Button
            variant="primary"
            size="sm"
            iconOnly
            title="新建人物"
            onClick={handleCreate}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="px-4 pb-3">
        <div className="flex rounded-[8px] bg-[#f0f0f3] p-0.5" role="tablist" aria-label="左侧面板视图">
          <button
            type="button"
            role="tab"
            aria-selected={panelView === 'list'}
            onClick={() => setPanelView('list')}
            className={clsx(
              'flex-1 rounded-[7px] px-3 py-1.5 text-[12px] transition-colors',
              panelView === 'list'
                ? 'bg-white font-medium text-[#1d1d1f] shadow-[0_1px_2px_rgba(15,23,42,0.12)]'
                : 'text-[#6b7280] hover:text-[#1d1d1f]',
            )}
          >
            人物列表
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelView === 'detail'}
            onClick={() => setPanelView('detail')}
            className={clsx(
              'flex-1 rounded-[7px] px-3 py-1.5 text-[12px] transition-colors',
              panelView === 'detail'
                ? 'bg-white font-medium text-[#1d1d1f] shadow-[0_1px_2px_rgba(15,23,42,0.12)]'
                : 'text-[#6b7280] hover:text-[#1d1d1f]',
            )}
          >
            编辑详情
          </button>
        </div>
      </div>

      {panelView === 'list' ? (
        <>
          <div className="px-4 pb-3">
            <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a8f98]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索人物或出场章节"
            className="h-8 w-full rounded-[8px] border border-[#d6d6dc] bg-white pl-8 pr-3 text-[13px] text-[#1d1d1f] placeholder:text-[#6b7280] transition-shadow focus:border-[#1d1d1f] focus:outline-none focus:ring-[3px] focus:ring-[#1d1d1f]/12"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-t border-[#ececf0]">
        {visibleCharacters.length === 0 ? (
          <div className="px-4 py-8 text-center text-[12px] leading-5 text-[#6b7280]">
            {characters.length === 0 ? '还没有人物，点击右上角 + 新建' : '没有匹配的人物'}
          </div>
        ) : (
          visibleCharacters.map((character) => {
            const characterTags = character.tagIds
              .map((tagId) => tagMap.get(tagId))
              .filter((tag): tag is NonNullable<typeof tag> => Boolean(tag));
            const selected = character.id === selectedCharacterId;
            return (
              <button
                key={character.id}
                type="button"
                onClick={() => {
                  selectCharacter(character.id);
                  setPanelView('detail');
                }}
                className={clsx(
                  'flex w-full items-center gap-2.5 border-l-2 px-4 py-2.5 text-left transition-colors',
                  selected
                    ? 'border-[#1d1d1f] bg-[#f0f0f3]'
                    : 'border-transparent hover:bg-[#f5f5f7]',
                )}
              >
                <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-[#f0f0f3]">
                  {character.avatar ? (
                    <img
                      src={character.avatar}
                      alt={character.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span
                      className={clsx(
                        'flex h-full w-full items-center justify-center text-xs font-semibold text-white',
                        avatarColorClass(character.name),
                      )}
                    >
                      {initialOf(character.name)}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-[#1d1d1f]">
                      {character.name || '未命名'}
                    </span>
                    {characterTags.length > 0 ? (
                      <span className="flex shrink-0 items-center gap-0.5">
                        {characterTags.slice(0, 3).map((tag) => (
                          <span
                            key={tag.id}
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: tag.color }}
                            title={tag.name}
                          />
                        ))}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-[#6b7280]">
                    {character.firstChapter || '未填写出场章节'}
                  </span>
                </span>
              </button>
            );
          })
        )}
        </div>
        </>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-[#e5e5ea] bg-white">
        {selectedCharacter ? (
          <CharacterForm
            key={selectedCharacter.id}
            character={selectedCharacter}
            tags={tags}
            onManageTags={() => setTagManagerOpen(true)}
          />
        ) : selectedRelation && relationSource && relationTarget ? (
          <RelationForm
            key={selectedRelation.id}
            relation={selectedRelation}
            source={relationSource}
            target={relationTarget}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f0f0f3] text-[#8a8f98]">
              <MousePointerClick className="h-5 w-5" />
            </div>
            <p className="text-[13px] font-medium text-[#3a3a3c]">选择人物或连线进行编辑</p>
            <p className="text-[12px] leading-5 text-[#6b7280]">
              在右侧画布中点击人物，可编辑头像、描述、出场章节与标签；点击关系连线，可修改关系名称和方向。
            </p>
          </div>
        )}
      </div>
      )}

      <TagManager open={tagManagerOpen} onClose={() => setTagManagerOpen(false)} />
    </aside>
  );
}
