import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, ArrowRight } from 'lucide-react';
import { clsx } from 'clsx';
import type { RelationDirection } from '../db/types';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { RELATION_COLORS } from '../lib/format';

type RelationDialogProps = {
  open: boolean;
  sourceName: string;
  targetName: string;
  onCancel: () => void;
  onConfirm: (input: {
    label: string;
    direction: RelationDirection;
    color: string;
    reverse: boolean;
  }) => void;
};

type DialogDirection = 'forward' | 'reverse' | 'both';

export function RelationDialog({
  open,
  sourceName,
  targetName,
  onCancel,
  onConfirm,
}: RelationDialogProps) {
  const [label, setLabel] = useState('');
  const [direction, setDirection] = useState<DialogDirection>('forward');
  const [color, setColor] = useState(RELATION_COLORS[0]);

  useEffect(() => {
    if (open) {
      setLabel('');
      setDirection('forward');
      setColor(RELATION_COLORS[0]);
    }
  }, [open]);

  const isReverse = direction === 'reverse';
  const leftName = isReverse ? targetName : sourceName;
  const rightName = isReverse ? sourceName : targetName;

  const submit = () => {
    if (!label.trim()) return;
    onConfirm({
      label: label.trim(),
      direction: direction === 'both' ? 'both' : 'forward',
      color,
      reverse: isReverse,
    });
  };

  return (
    <Modal
      open={open}
      title="建立关系"
      description={`为“${sourceName}”和“${targetName}”添加一条关系连线。`}
      onClose={onCancel}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            取消
          </Button>
          <Button variant="primary" onClick={submit} disabled={!label.trim()}>
            添加关系
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center justify-center gap-3 rounded-[10px] bg-[#f5f5f7] px-4 py-3">
          <span className="max-w-[40%] truncate text-[13px] font-medium text-[#1d1d1f]">
            {leftName}
          </span>
          <span className="text-[#8a8f98]">
            {direction === 'both' ? (
              <ArrowLeftRight className="h-4 w-4" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
          </span>
          <span className="max-w-[40%] truncate text-[13px] font-medium text-[#1d1d1f]">
            {rightName}
          </span>
        </div>

        <div>
          <label
            className="mb-2 block text-[12px] font-medium text-[#5f6368]"
            htmlFor="relation-label"
          >
            关系名称
          </label>
          <input
            id="relation-label"
            autoFocus
            className="h-9 w-full rounded-[8px] border border-[#d6d6dc] bg-white px-3 text-[13px] text-[#1d1d1f] placeholder:text-[#6b7280] transition-shadow focus:border-[#1d1d1f] focus:outline-none focus:ring-[3px] focus:ring-[#1d1d1f]/12"
            placeholder="例如：父亲、朋友、师父"
            value={label}
            maxLength={20}
            onChange={(event) => setLabel(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit();
            }}
          />
        </div>

        <div>
          <span className="mb-2 block text-[12px] font-medium text-[#5f6368]">关系方向</span>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setDirection('forward')}
              className={clsx(
                'flex w-full items-center gap-3 rounded-[9px] border px-3 py-2.5 text-left transition-colors',
                direction === 'forward'
                  ? 'border-[#1d1d1f] bg-[#f0f0f3]'
                  : 'border-[#d6d6dc] hover:border-[#b8b8c0] hover:bg-[#f5f5f7]',
              )}
            >
              <ArrowRight className="h-4 w-4 shrink-0 text-[#5f6368]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-[#1d1d1f]">
                  {sourceName} → {targetName}
                </span>
                <span className="mt-0.5 block text-[12px] text-[#6b7280]">单向关系</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDirection('reverse')}
              className={clsx(
                'flex w-full items-center gap-3 rounded-[9px] border px-3 py-2.5 text-left transition-colors',
                direction === 'reverse'
                  ? 'border-[#1d1d1f] bg-[#f0f0f3]'
                  : 'border-[#d6d6dc] hover:border-[#b8b8c0] hover:bg-[#f5f5f7]',
              )}
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-[#5f6368]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-[#1d1d1f]">
                  {targetName} → {sourceName}
                </span>
                <span className="mt-0.5 block text-[12px] text-[#6b7280]">单向关系</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDirection('both')}
              className={clsx(
                'flex w-full items-center gap-3 rounded-[9px] border px-3 py-2.5 text-left transition-colors',
                direction === 'both'
                  ? 'border-[#1d1d1f] bg-[#f0f0f3]'
                  : 'border-[#d6d6dc] hover:border-[#b8b8c0] hover:bg-[#f5f5f7]',
              )}
            >
              <ArrowLeftRight className="h-4 w-4 shrink-0 text-[#5f6368]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-[#1d1d1f]">
                  {sourceName} ↔ {targetName}
                </span>
                <span className="mt-0.5 block text-[12px] text-[#6b7280]">两人互为该关系</span>
              </span>
            </button>
          </div>
        </div>

        <div>
          <span className="mb-2 block text-[12px] font-medium text-[#5f6368]">线条颜色</span>
          <div className="flex items-center gap-2">
            {RELATION_COLORS.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={`选择颜色 ${item}`}
                onClick={() => setColor(item)}
                className={clsx(
                  'h-6 w-6 rounded-full border-2 transition-transform',
                  color === item
                    ? 'scale-110 border-[#8a8f98]'
                    : 'border-transparent hover:scale-105',
                )}
                style={{ backgroundColor: item }}
              />
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
