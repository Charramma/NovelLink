import { useState, type FormEvent } from 'react';
import { Plus, Tag as TagIcon, Trash2 } from 'lucide-react';
import { useEditorStore } from '../store/editor';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { TAG_COLORS } from '../lib/format';

type TagManagerProps = {
  open: boolean;
  onClose: () => void;
};

const inputClassName =
  'h-8 w-full rounded-[8px] border border-[#d6d6dc] bg-white px-2.5 text-[13px] text-[#1d1d1f] placeholder:text-[#6b7280] transition-shadow focus:border-[#1d1d1f] focus:outline-none focus:ring-[3px] focus:ring-[#1d1d1f]/12';

export function TagManager({ open, onClose }: TagManagerProps) {
  const tags = useEditorStore((state) => state.tags);
  const characters = useEditorStore((state) => state.characters);
  const addTag = useEditorStore((state) => state.addTag);
  const updateTag = useEditorStore((state) => state.updateTag);
  const deleteTag = useEditorStore((state) => state.deleteTag);

  const [name, setName] = useState('');
  const [color, setColor] = useState(TAG_COLORS[0]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    addTag(name, color);
    setName('');
    const currentIndex = TAG_COLORS.indexOf(color);
    setColor(TAG_COLORS[(currentIndex + 1) % TAG_COLORS.length]);
  };

  const pendingTag = tags.find((tag) => tag.id === pendingDeleteId);
  const usageCount = (tagId: string) =>
    characters.filter((character) => character.tagIds.includes(tagId)).length;

  return (
    <>
      <Modal
        open={open}
        title="标签管理"
        description="标签可以标记阵营、身份或剧情分组，并用于画布筛选。"
        onClose={onClose}
        widthClassName="max-w-lg"
        footer={
          <Button variant="primary" onClick={onClose}>
            完成
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="max-h-72 space-y-0.5 overflow-y-auto pr-1">
            {tags.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-[#d6d6dc] py-10 text-center">
                <TagIcon className="h-6 w-6 text-[#b8b8c0]" />
                <p className="mt-2 text-[12px] text-[#6b7280]">还没有标签，先创建一个吧</p>
              </div>
            ) : (
              tags.map((tag) => (
                <div
                  key={tag.id}
                  className="flex items-center gap-2 rounded-[8px] px-1.5 py-1 transition-colors hover:bg-[#f5f5f7]"
                >
                  <input
                    type="color"
                    value={tag.color}
                    onChange={(event) => updateTag(tag.id, { color: event.target.value })}
                    className="h-7 w-7 shrink-0 cursor-pointer rounded-[6px] border border-[#d6d6dc] bg-white p-0.5"
                    aria-label="标签颜色"
                  />
                  <input
                    value={tag.name}
                    onChange={(event) => updateTag(tag.id, { name: event.target.value })}
                    onBlur={() => {
                      if (!tag.name.trim()) updateTag(tag.id, { name: '标签' });
                    }}
                    maxLength={16}
                    className="h-8 min-w-0 flex-1 rounded-[6px] border border-transparent bg-transparent px-2 text-[13px] text-[#1d1d1f] focus:border-[#d6d6dc] focus:bg-white focus:outline-none"
                  />
                  <span className="w-14 shrink-0 text-right text-[12px] tabular-nums text-[#6b7280]">
                    {usageCount(tag.id)} 人
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(tag.id)}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#8a8f98] transition-colors hover:bg-[#fef2f2] hover:text-[#d92d20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
                    title="删除标签"
                    aria-label="删除标签"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAdd} className="space-y-2.5 rounded-[10px] bg-[#f5f5f7] p-3.5">
            <div className="text-[13px] font-medium text-[#3a3a3c]">新建标签</div>
            <div className="flex items-center gap-2">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="例如：主角团、反派、大观园"
                maxLength={16}
                className={inputClassName}
              />
              <Button type="submit" variant="primary" size="sm" className="shrink-0" disabled={!name.trim()}>
                <Plus className="h-3.5 w-3.5" />
                添加
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {TAG_COLORS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-label={`选择颜色 ${item}`}
                  onClick={() => setColor(item)}
                  className={
                    color === item
                      ? 'h-5 w-5 rounded-full border-2 border-[#8a8f98]'
                      : 'h-5 w-5 rounded-full border-2 border-transparent'
                  }
                  style={{ backgroundColor: item }}
                />
              ))}
            </div>
          </form>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingTag)}
        title={`删除标签「${pendingTag?.name ?? ''}」？`}
        description="标签会从所有人物的身上移除，人物本身不会删除。"
        confirmText="删除标签"
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) deleteTag(pendingDeleteId);
          setPendingDeleteId(null);
        }}
      />
    </>
  );
}
