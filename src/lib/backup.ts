import { db } from '../db/db';
import type {
  Character,
  HandleSide,
  Note,
  NoteCategory,
  Project,
  ProjectData,
  Relation,
  Tag,
} from '../db/types';
import { uid } from './id';

const HANDLE_SIDES: HandleSide[] = ['top', 'right', 'bottom', 'left'];

function normalizeHandleSide(value: unknown, fallback: HandleSide): HandleSide {
  return typeof value === 'string' && (HANDLE_SIDES as string[]).includes(value)
    ? (value as HandleSide)
    : fallback;
}

const NOTE_CATEGORIES: NoteCategory[] = ['place', 'org', 'plot', 'setting', 'other'];

function normalizeNoteCategory(value: unknown): NoteCategory {
  return typeof value === 'string' && (NOTE_CATEGORIES as string[]).includes(value)
    ? (value as NoteCategory)
    : 'other';
}

export type BackupFile = {
  app: 'NovelLink';
  version: 1;
  exportedAt: string;
  project: { name: string };
  characters: Character[];
  relations: Relation[];
  tags: Tag[];
  notes: Note[];
};

export function buildBackup(project: Project, data: ProjectData): BackupFile {
  return {
    app: 'NovelLink',
    version: 1,
    exportedAt: new Date().toISOString(),
    project: { name: project.name },
    characters: data.characters,
    relations: data.relations,
    tags: data.tags,
    notes: data.notes,
  };
}

export function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importBackup(file: File): Promise<string> {
  const text = await file.text();
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('文件不是有效的 JSON');
  }

  const data = raw as Partial<BackupFile>;
  if (
    !data ||
    data.app !== 'NovelLink' ||
    !Array.isArray(data.characters) ||
    !Array.isArray(data.relations) ||
    !Array.isArray(data.tags)
  ) {
    throw new Error('不是 NovelLink 的备份文件');
  }

  const projectId = uid();
  const now = Date.now();
  const project: Project = {
    id: projectId,
    name: `${data.project?.name?.trim() || '导入项目'}（导入）`,
    createdAt: now,
    updatedAt: now,
  };

  const tagIdMap = new Map<string, string>();
  (data.tags ?? []).forEach((tag) => tagIdMap.set(tag.id, uid()));
  const characterIdMap = new Map<string, string>();
  data.characters.forEach((character) => characterIdMap.set(character.id, uid()));

  const tags: Tag[] = data.tags.map((tag) => ({
    id: tagIdMap.get(tag.id)!,
    projectId,
    name: String(tag.name ?? '标签'),
    color: typeof tag.color === 'string' ? tag.color : '#1d1d1f',
  }));

  const characters: Character[] = data.characters.map((character) => ({
    id: characterIdMap.get(character.id)!,
    projectId,
    name: String(character.name ?? '未命名'),
    description: String(character.description ?? ''),
    firstChapter: String(character.firstChapter ?? ''),
    identity: String(character.identity ?? ''),
    avatar: typeof character.avatar === 'string' ? character.avatar : undefined,
    nodeWidth:
      typeof character.nodeWidth === 'number' && Number.isFinite(character.nodeWidth)
        ? character.nodeWidth
        : undefined,
    borderColor:
      typeof character.borderColor === 'string' ? character.borderColor : undefined,
    x: Number.isFinite(character.x) ? character.x : 0,
    y: Number.isFinite(character.y) ? character.y : 0,
    tagIds: Array.isArray(character.tagIds)
      ? character.tagIds
          .map((tagId) => tagIdMap.get(tagId))
          .filter((tagId): tagId is string => Boolean(tagId))
      : [],
  }));

  const relations: Relation[] = data.relations
    .map((relation) => ({
      id: uid(),
      projectId,
      sourceId: characterIdMap.get(relation.sourceId) ?? '',
      targetId: characterIdMap.get(relation.targetId) ?? '',
      label: String(relation.label ?? '关系'),
      direction: relation.direction === 'both' ? ('both' as const) : ('forward' as const),
      color: typeof relation.color === 'string' ? relation.color : '#64748b',
      sourceHandle: normalizeHandleSide(relation.sourceHandle, 'right'),
      targetHandle: normalizeHandleSide(relation.targetHandle, 'left'),
    }))
    .filter((relation) => relation.sourceId && relation.targetId);

  const notes: Note[] = (Array.isArray(data.notes) ? data.notes : []).map((note) => ({
    id: uid(),
    projectId,
    title: String(note.title ?? ''),
    content: String(note.content ?? ''),
    category: normalizeNoteCategory(note.category),
    updatedAt: Number.isFinite(note.updatedAt) ? note.updatedAt : now,
  }));

  await db.transaction(
    'rw',
    db.projects,
    db.characters,
    db.relations,
    db.tags,
    db.notes,
    async () => {
      await db.projects.put(project);
      if (characters.length) await db.characters.bulkPut(characters);
      if (relations.length) await db.relations.bulkPut(relations);
      if (tags.length) await db.tags.bulkPut(tags);
      if (notes.length) await db.notes.bulkPut(notes);
    },
  );

  return projectId;
}
