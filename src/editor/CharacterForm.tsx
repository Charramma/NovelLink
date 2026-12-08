import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Link2, Settings2, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import type { Character, Tag } from '../db/types';
import { useEditorStore } from '../store/editor';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { fileToAvatar } from '../lib/image';
import { avatarColorClass, CHARACTER_BORDER_COLORS, initialOf } from '../lib/format';

type CharacterFormProps = {
  character: Character;
  tags: Tag[];
  onManageTags: () => void;
};

const labelClassName = 'mb-2 block text-[12px] font-medium text-[#5f6368]';
const inputClassName =
  'h-9 w-full rounded-[8px] border border-[#d6d6dc] bg-white px-3 text-[13px] text-[#1d1d1f] placeholder:text-[#6b7280] transition-shadow focus:border-[#1d1d1f] focus:outline-none focus:ring-[3px] focus:ring-[#1d1d1f]/12';

export function CharacterForm({ character, tags, onManageTags }: CharacterFormProps) {
  const updateCharacter = useEditorStore((state) => state.updateCharacter);
  const deleteCharacter = useEditorStore((state) => state.deleteCharacter);
  const relations = useEditorStore((state) => state.relations);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const relatedCount = relations.filter(
    (relation) => relation.sourceId === character.id || relation.targetId === character.id,
  ).length;

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('请选择图片文件');
      return;
    }
    setUploading(true);
    setUploadError(null);
    try {
      const avatar = await fileToAvatar(file);
      updateCharacter(character.id, { avatar });
    } catch {
      setUploadError('头像处理失败，请换一张图片试试');
    } finally {
      setUploading(false);
    }
  };

  const toggleTag = (tagId: string) => {
    const next = character.tagIds.includes(tagId)
      ? character.tagIds.filter((id) => id !== tagId)
      : [...character.tagIds, tagId];
    updateCharacter(character.id, { tagIds: next });
  };

  return (
    <div className="space-y-6 p-5">
      <div className="flex items-center gap-3.5">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#f0f0f3] ring-1 ring-black/[0.04]">
          {character.avatar ? (
            <img
              src={character.avatar}
              alt={character.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className={clsx(
                'flex h-full w-full items-center justify-center text-xl font-semibold text-white',
                avatarColorClass(character.name),
              )}
            >
              {initialOf(character.name)}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              {uploading ? '处理中…' : character.avatar ? '更换头像' : '上传头像'}
            </Button>
            {character.avatar ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-[#6b7280] hover:text-[#d92d20]"
                onClick={() => updateCharacter(character.id, { avatar: undefined })}
              >
                移除
              </Button>
            ) : null}
          </div>
          <span className="text-[12px] leading-4 text-[#6b7280]">
            JPG / PNG，自动压缩为 256px
          </span>
          {uploadError ? <span className="text-[12px] text-[#d92d20]">{uploadError}</span> : null}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarChange}
        />
      </div>

      <div>
        <label className={labelClassName} htmlFor="character-name">
          姓名
        </label>
        <input
          id="character-name"
          className={inputClassName}
          value={character.name}
          placeholder="例如：贾宝玉"
          maxLength={30}
          onChange={(event) => updateCharacter(character.id, { name: event.target.value })}
        />
      </div>

      <div>
        <label className={labelClassName} htmlFor="character-identity">
          身份
        </label>
        <input
          id="character-identity"
          className={inputClassName}
          value={character.identity ?? ''}
          placeholder="例如：贾府公子、丫鬟、道士"
          maxLength={30}
          onChange={(event) => updateCharacter(character.id, { identity: event.target.value })}
        />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[12px] font-medium text-[#5f6368]">标签</span>
          <button
            type="button"
            onClick={onManageTags}
            className="inline-flex items-center gap-1 rounded text-[12px] text-[#6b7280] transition-colors hover:text-[#1d1d1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d1d1f]/25"
          >
            <Settings2 className="h-3 w-3" />
            管理标签
          </button>
        </div>
        {tags.length === 0 ? (
          <button
            type="button"
            onClick={onManageTags}
            className="w-full rounded-[8px] border border-dashed border-[#d6d6dc] px-3 py-2.5 text-left text-[12px] text-[#6b7280] transition-colors hover:border-[#8e8e93] hover:text-[#1d1d1f]"
          >
            + 创建标签，例如「主角团」「反派」
          </button>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => {
              const active = character.tagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={clsx(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] transition-colors',
                    active
                      ? 'font-medium text-[#1d1d1f]'
                      : 'border-[#d6d6dc] text-[#5f6368] hover:border-[#b8b8c0] hover:bg-[#f5f5f7]',
                  )}
                  style={
                    active
                      ? {
                          borderColor: tag.color,
                          backgroundColor: `${tag.color}14`,
                        }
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
        )}
      </div>

      <div>
        <span className={labelClassName}>节点描边</span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateCharacter(character.id, { borderColor: undefined })}
            className={clsx(
              'inline-flex h-6 items-center rounded-full border px-2 text-[12px] transition-colors',
              character.borderColor
                ? 'border-[#d6d6dc] text-[#6b7280] hover:border-[#b8b8c0] hover:text-[#1d1d1f]'
                : 'border-[#1d1d1f] text-[#1d1d1f]',
            )}
          >
            无
          </button>
          {CHARACTER_BORDER_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`节点描边颜色 ${color}`}
              onClick={() =>
                updateCharacter(character.id, {
                  borderColor: character.borderColor === color ? undefined : color,
                })
              }
              className={clsx(
                'h-6 w-6 rounded-full border-2 transition-transform',
                character.borderColor === color
                  ? 'scale-110 border-[#8a8f98]'
                  : 'border-transparent hover:scale-105',
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div>
        <label className={labelClassName} htmlFor="character-chapter">
          首次出场章节
        </label>
        <input
          id="character-chapter"
          className={inputClassName}
          value={character.firstChapter}
          placeholder="例如：第五回"
          maxLength={30}
          onChange={(event) => updateCharacter(character.id, { firstChapter: event.target.value })}
        />
      </div>

      <div>
        <label className={labelClassName} htmlFor="character-description">
          描述
        </label>
        <textarea
          id="character-description"
          className={clsx(
            'w-full resize-y rounded-[8px] border border-[#d6d6dc] bg-white px-3 py-2.5 text-[13px] leading-6 text-[#1d1d1f] placeholder:text-[#6b7280]',
            'min-h-32 transition-shadow focus:border-[#1d1d1f] focus:outline-none focus:ring-[3px] focus:ring-[#1d1d1f]/12',
          )}
          value={character.description}
          placeholder="记录人物的身份、性格、经历或与其他角色的背景故事…"
          maxLength={1000}
          onChange={(event) => updateCharacter(character.id, { description: event.target.value })}
        />
      </div>

      <div className="flex items-center justify-between border-t border-[#f0f0f3] pt-3.5 text-[12px] text-[#6b7280]">
        <span className="inline-flex items-center gap-1.5">
          <Link2 className="h-3.5 w-3.5" />
          参与 {relatedCount} 条关系
        </span>
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="inline-flex items-center gap-1 rounded text-[12px] text-[#6b7280] transition-colors hover:text-[#d92d20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
        >
          <Trash2 className="h-3.5 w-3.5" />
          删除人物
        </button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`删除人物「${character.name || '未命名'}」？`}
        description={
          relatedCount > 0
            ? `该人物参与的 ${relatedCount} 条关系也会一并删除。`
            : '删除后可通过撤销恢复。'
        }
        confirmText="删除人物"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          deleteCharacter(character.id);
        }}
      />
    </div>
  );
}
