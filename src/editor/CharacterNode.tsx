import {
  memo,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Handle, Position, useReactFlow, type Node, type NodeProps } from '@xyflow/react';
import { clsx } from 'clsx';
import type { Character, HandleSide, Tag } from '../db/types';
import { useEditorStore } from '../store/editor';
import { avatarColorClass, initialOf } from '../lib/format';

export type CharacterNodeData = {
  character: Character;
  tags: Tag[];
  dimmed: boolean;
};

export type CharacterFlowNode = Node<CharacterNodeData, 'character'>;

export const CHARACTER_NODE_WIDTH = 216;
export const CHARACTER_NODE_HEIGHT = 96;
export const CHARACTER_NODE_MIN_WIDTH = 160;
export const CHARACTER_NODE_MAX_WIDTH = 520;

export function resolveCharacterNodeWidth(character: Character): number {
  const width = character.nodeWidth ?? CHARACTER_NODE_WIDTH;
  return Math.min(Math.max(width, CHARACTER_NODE_MIN_WIDTH), CHARACTER_NODE_MAX_WIDTH);
}

const HANDLE_SIDES: HandleSide[] = ['top', 'right', 'bottom', 'left'];
const HANDLE_POSITIONS: Record<HandleSide, Position> = {
  top: Position.Top,
  right: Position.Right,
  bottom: Position.Bottom,
  left: Position.Left,
};

export const CharacterNode = memo(function CharacterNode({
  data,
  selected,
}: NodeProps<CharacterFlowNode>) {
  const { character, tags, dimmed } = data;
  const updateCharacter = useEditorStore((state) => state.updateCharacter);
  const { getZoom } = useReactFlow();
  const width = resolveCharacterNodeWidth(character);
  const customBorder = selected ? undefined : character.borderColor;

  const handleResizeStart = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth = width;
    const zoom = getZoom() || 1;

    const onMove = (moveEvent: PointerEvent) => {
      const next = Math.round(startWidth + (moveEvent.clientX - startX) / zoom);
      updateCharacter(character.id, {
        nodeWidth: Math.min(
          Math.max(next, CHARACTER_NODE_MIN_WIDTH),
          CHARACTER_NODE_MAX_WIDTH,
        ),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleResizeKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    const delta = event.key === 'ArrowRight' ? 16 : -16;
    updateCharacter(character.id, {
      nodeWidth: Math.min(
        Math.max(width + delta, CHARACTER_NODE_MIN_WIDTH),
        CHARACTER_NODE_MAX_WIDTH,
      ),
    });
  };

  return (
    <div
      className={clsx(
        'group relative h-full rounded-[12px] border bg-white px-3.5 py-3 transition-[opacity,box-shadow,border-color] duration-150',
        selected
          ? 'border-[#1d1d1f] shadow-[0_6px_18px_-8px_rgba(15,23,42,0.35)] ring-[3px] ring-[#1d1d1f]/10'
          : 'border-[#e5e5ea] shadow-[0_1px_2px_rgba(15,23,42,0.05),0_4px_12px_-8px_rgba(15,23,42,0.18)] hover:border-[#cfcfd6] hover:shadow-[0_6px_16px_-10px_rgba(15,23,42,0.25)]',
        dimmed && 'opacity-30',
      )}
      style={{
        width,
        ...(customBorder ? { borderColor: customBorder, borderWidth: 2 } : null),
      }}
      title={character.description || character.name}
    >
      {HANDLE_SIDES.map((side) => (
        <Handle
          key={side}
          id={side}
          type="source"
          position={HANDLE_POSITIONS[side]}
          className={clsx(
            '!h-2.5 !w-2.5 transition-opacity',
            selected ? 'opacity-100' : 'opacity-50 group-hover:opacity-100',
          )}
        />
      ))}
      <div className="flex h-full flex-col justify-center gap-1">
        <div className="flex items-center gap-2.5">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#f0f0f3]">
            {character.avatar ? (
              <img
                src={character.avatar}
                alt={character.name}
                className="h-full w-full object-cover"
                draggable={false}
              />
            ) : (
              <div
                className={clsx(
                  'flex h-full w-full items-center justify-center text-base font-semibold text-white',
                  avatarColorClass(character.name),
                )}
              >
                {initialOf(character.name)}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-semibold leading-5 tracking-[-0.01em] text-[#1d1d1f]">
              {character.name || '未命名'}
            </div>
            {tags.length > 0 ? (
              <div className="mt-1.5 flex max-h-[22px] flex-nowrap gap-1 overflow-hidden">
                {tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-full bg-[#f5f5f7] px-1.5 py-[1px] text-[12px] leading-4 text-[#5f6368]"
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: tag.color }}
                    />
                    <span className="min-w-0 truncate">{tag.name}</span>
                  </span>
                ))}
                {tags.length > 2 ? (
                  <span className="shrink-0 text-[12px] leading-4 text-[#6b7280]">
                    +{tags.length - 2}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        {character.identity ? (
          <div className="truncate text-[12px] leading-4 text-[#6b7280]">
            {character.identity}
          </div>
        ) : null}
      </div>
      <button
        type="button"
        className={clsx(
          'nodrag absolute bottom-1 right-1 z-10 h-2.5 w-2.5 cursor-ew-resize touch-none rounded-[2px] border border-white bg-[#b8b8c0] shadow-sm transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d1d1f]/25',
          selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
        )}
        aria-label="调整节点宽度，双击恢复默认"
        title="拖动调整宽度，双击恢复默认"
        onPointerDown={handleResizeStart}
        onDoubleClick={(event) => {
          event.stopPropagation();
          updateCharacter(character.id, { nodeWidth: undefined });
        }}
        onKeyDown={handleResizeKeyDown}
      />
    </div>
  );
});
