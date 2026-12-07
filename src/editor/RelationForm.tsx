import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Trash2,
} from 'lucide-react';
import { clsx } from 'clsx';
import type { Character, HandleSide, Relation } from '../db/types';
import { useEditorStore } from '../store/editor';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { RELATION_COLORS } from '../lib/format';

type RelationFormProps = {
  relation: Relation;
  source: Character;
  target: Character;
};

const labelClassName = 'mb-2 block text-[12px] font-medium text-[#5f6368]';

const HANDLE_OPTIONS: Array<{
  side: HandleSide;
  label: string;
  Icon: typeof ArrowUp;
}> = [
  { side: 'top', label: '上', Icon: ArrowUp },
  { side: 'right', label: '右', Icon: ArrowRight },
  { side: 'bottom', label: '下', Icon: ArrowDown },
  { side: 'left', label: '左', Icon: ArrowLeft },
];

export function RelationForm({ relation, source, target }: RelationFormProps) {
  const updateRelation = useEditorStore((state) => state.updateRelation);
  const deleteRelation = useEditorStore((state) => state.deleteRelation);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="space-y-6 p-5">
      <div className="rounded-[10px] bg-[#f5f5f7] px-3 py-3">
        <div className="flex items-center gap-2 text-[13px]">
          <span className="min-w-0 flex-1 truncate text-right font-medium text-[#1d1d1f]">
            {source.name || '未命名'}
          </span>
          <span className="shrink-0 text-[#8a8f98]">
            {relation.direction === 'both' ? (
              <ArrowLeftRight className="h-4 w-4" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium text-[#1d1d1f]">
            {target.name || '未命名'}
          </span>
        </div>
        <div className="mt-2 flex justify-center">
          <button
            type="button"
            onClick={() =>
              updateRelation(relation.id, {
                sourceId: target.id,
                targetId: source.id,
                sourceHandle: relation.targetHandle ?? 'left',
                targetHandle: relation.sourceHandle ?? 'right',
              })
            }
            className="inline-flex items-center gap-1 rounded text-[12px] text-[#6b7280] transition-colors hover:text-[#1d1d1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d1d1f]/25"
            title="交换起点和终点"
          >
            <ArrowLeftRight className="h-3 w-3" />
            交换方向
          </button>
        </div>
      </div>

      <div>
        <label className={labelClassName} htmlFor="relation-form-label">
          关系名称
        </label>
        <input
          id="relation-form-label"
          className="h-9 w-full rounded-[8px] border border-[#d6d6dc] bg-white px-3 text-[13px] text-[#1d1d1f] placeholder:text-[#6b7280] transition-shadow focus:border-[#1d1d1f] focus:outline-none focus:ring-[3px] focus:ring-[#1d1d1f]/12"
          value={relation.label}
          maxLength={20}
          onChange={(event) => updateRelation(relation.id, { label: event.target.value })}
          onBlur={() => {
            if (!relation.label.trim()) updateRelation(relation.id, { label: '关系' });
          }}
        />
      </div>

      <div>
        <span className={labelClassName}>关系方向</span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => updateRelation(relation.id, { direction: 'forward' })}
            className={clsx(
              'rounded-[9px] border px-3 py-2.5 text-left transition-colors',
              relation.direction === 'forward'
                ? 'border-[#1d1d1f] bg-[#f0f0f3]'
                : 'border-[#d6d6dc] hover:border-[#b8b8c0] hover:bg-[#f5f5f7]',
            )}
          >
            <span className="flex items-center gap-1 text-[13px] font-medium text-[#1d1d1f]">
              <ArrowRight className="h-3.5 w-3.5" />
              单向
            </span>
            <span className="mt-1 block truncate text-[12px] text-[#6b7280]">
              {source.name} → {target.name}
            </span>
          </button>
          <button
            type="button"
            onClick={() => updateRelation(relation.id, { direction: 'both' })}
            className={clsx(
              'rounded-[9px] border px-3 py-2.5 text-left transition-colors',
              relation.direction === 'both'
                ? 'border-[#1d1d1f] bg-[#f0f0f3]'
                : 'border-[#d6d6dc] hover:border-[#b8b8c0] hover:bg-[#f5f5f7]',
            )}
          >
            <span className="flex items-center gap-1 text-[13px] font-medium text-[#1d1d1f]">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              双向
            </span>
            <span className="mt-1 block truncate text-[12px] text-[#6b7280]">互为该关系</span>
          </button>
        </div>
      </div>

      <div>
        <span className={labelClassName}>连接位置</span>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-[12px] text-[#6b7280]">起点</span>
            <div className="grid flex-1 grid-cols-4 gap-1.5">
              {HANDLE_OPTIONS.map(({ side, label, Icon }) => (
                <button
                  key={side}
                  type="button"
                  aria-label={`起点连接到${label}`}
                  onClick={() => updateRelation(relation.id, { sourceHandle: side })}
                  className={clsx(
                    'flex h-8 items-center justify-center gap-1 rounded-[7px] border text-[12px] transition-colors',
                    (relation.sourceHandle ?? 'right') === side
                      ? 'border-[#1d1d1f] bg-[#f0f0f3] font-medium text-[#1d1d1f]'
                      : 'border-[#d6d6dc] text-[#6b7280] hover:border-[#b8b8c0] hover:bg-[#f5f5f7]',
                  )}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-[12px] text-[#6b7280]">终点</span>
            <div className="grid flex-1 grid-cols-4 gap-1.5">
              {HANDLE_OPTIONS.map(({ side, label, Icon }) => (
                <button
                  key={side}
                  type="button"
                  aria-label={`终点连接到${label}`}
                  onClick={() => updateRelation(relation.id, { targetHandle: side })}
                  className={clsx(
                    'flex h-8 items-center justify-center gap-1 rounded-[7px] border text-[12px] transition-colors',
                    (relation.targetHandle ?? 'left') === side
                      ? 'border-[#1d1d1f] bg-[#f0f0f3] font-medium text-[#1d1d1f]'
                      : 'border-[#d6d6dc] text-[#6b7280] hover:border-[#b8b8c0] hover:bg-[#f5f5f7]',
                  )}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div>
        <span className={labelClassName}>线条颜色</span>
        <div className="flex flex-wrap items-center gap-2">
          {RELATION_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`选择颜色 ${color}`}
              onClick={() => updateRelation(relation.id, { color })}
              className={clsx(
                'h-6 w-6 rounded-full border-2 transition-transform',
                relation.color === color
                  ? 'scale-110 border-[#8a8f98]'
                  : 'border-transparent hover:scale-105',
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-end border-t border-[#f0f0f3] pt-3.5">
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="inline-flex items-center gap-1 rounded text-[12px] text-[#6b7280] transition-colors hover:text-[#d92d20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
        >
          <Trash2 className="h-3.5 w-3.5" />
          删除关系
        </button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="删除这条关系？"
        description="人物本身不会删除，删除后可通过撤销恢复。"
        confirmText="删除关系"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          deleteRelation(relation.id);
        }}
      />
    </div>
  );
}
