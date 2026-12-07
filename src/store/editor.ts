import { create } from 'zustand';
import type {
  Character,
  HandleSide,
  Note,
  Project,
  ProjectData,
  Relation,
  RelationDirection,
  Tag,
} from '../db/types';
import { saveProjectData } from '../db/repo';
import { uid } from '../lib/id';

export type PositionPoint = { x: number; y: number };
export type PositionUpdate = { id: string; position: PositionPoint };

export type Snapshot = ProjectData;

type EditorState = {
  project: Project | null;
  characters: Character[];
  relations: Relation[];
  tags: Tag[];
  notes: Note[];
  selectedCharacterId: string | null;
  selectedRelationId: string | null;
  selectedNoteId: string | null;
  filterTagIds: string[];
  filterMode: 'dim' | 'hide';
  past: Snapshot[];
  future: Snapshot[];
  lastHistoryAt: number;

  loadProject: (project: Project, data: ProjectData) => void;
  reset: () => void;
  captureHistory: () => void;
  undo: () => void;
  redo: () => void;

  createCharacter: (position: PositionPoint) => string;
  updateCharacter: (id: string, patch: Partial<Omit<Character, 'id' | 'projectId'>>) => void;
  deleteCharacter: (id: string) => void;
  moveCharacters: (updates: PositionUpdate[]) => void;
  setPositions: (positions: Record<string, PositionPoint>) => void;

  addRelation: (input: {
    sourceId: string;
    targetId: string;
    label: string;
    direction: RelationDirection;
    color: string;
    sourceHandle?: HandleSide;
    targetHandle?: HandleSide;
  }) => void;
  updateRelation: (id: string, patch: Partial<Omit<Relation, 'id' | 'projectId'>>) => void;
  deleteRelation: (id: string) => void;

  addTag: (name: string, color: string) => string;
  updateTag: (id: string, patch: Partial<Pick<Tag, 'name' | 'color'>>) => void;
  deleteTag: (id: string) => void;

  createNote: () => string;
  updateNote: (id: string, patch: Partial<Omit<Note, 'id' | 'projectId'>>) => void;
  deleteNote: (id: string) => void;
  selectNote: (id: string | null) => void;

  selectCharacter: (id: string | null) => void;
  selectRelation: (id: string | null) => void;
  setFilterTagIds: (ids: string[]) => void;
  setFilterMode: (mode: 'dim' | 'hide') => void;
  clearFilter: () => void;
};

const MAX_HISTORY = 50;
const HISTORY_COALESCE_MS = 700;

function snapshotOf(state: EditorState): Snapshot {
  return {
    characters: state.characters.map((character) => ({
      ...character,
      tagIds: [...character.tagIds],
    })),
    relations: state.relations.map((relation) => ({ ...relation })),
    tags: state.tags.map((tag) => ({ ...tag })),
    notes: state.notes.map((note) => ({ ...note })),
  };
}

function historyPatch(state: EditorState, force = false): Partial<EditorState> {
  const now = Date.now();
  if (!force && now - state.lastHistoryAt < HISTORY_COALESCE_MS) {
    return { future: [] };
  }
  const past = [...state.past, snapshotOf(state)];
  if (past.length > MAX_HISTORY) past.shift();
  return { past, future: [], lastHistoryAt: now };
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSave(): void {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const state = useEditorStore.getState();
    if (!state.project) return;
    void saveProjectData(
      state.project.id,
      state.characters,
      state.relations,
      state.tags,
      state.notes,
    ).catch((error) => console.error('保存失败', error));
  }, 300);
}

export function flushPendingSave(): void {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  const state = useEditorStore.getState();
  if (!state.project) return;
  void saveProjectData(
    state.project.id,
    state.characters,
    state.relations,
    state.tags,
    state.notes,
  ).catch((error) => console.error('保存失败', error));
}

export const useEditorStore = create<EditorState>()((set) => ({
  project: null,
  characters: [],
  relations: [],
  tags: [],
  notes: [],
  selectedCharacterId: null,
  selectedRelationId: null,
  selectedNoteId: null,
  filterTagIds: [],
  filterMode: 'dim',
  past: [],
  future: [],
  lastHistoryAt: 0,

  loadProject: (project, data) => {
    set({
      project,
      characters: data.characters,
      relations: data.relations,
      tags: data.tags,
      notes: data.notes,
      selectedCharacterId: null,
      selectedRelationId: null,
      selectedNoteId: null,
      filterTagIds: [],
      filterMode: 'dim',
      past: [],
      future: [],
      lastHistoryAt: 0,
    });
  },

  reset: () => {
    set({
      project: null,
      characters: [],
      relations: [],
      tags: [],
      notes: [],
      selectedCharacterId: null,
      selectedRelationId: null,
      selectedNoteId: null,
      filterTagIds: [],
      filterMode: 'dim',
      past: [],
      future: [],
      lastHistoryAt: 0,
    });
  },

  captureHistory: () => {
    set((state) => historyPatch(state, true));
  },

  undo: () => {
    set((state) => {
      if (!state.past.length) return {};
      const previous = state.past[state.past.length - 1];
      const past = state.past.slice(0, -1);
      const future = [snapshotOf(state), ...state.future].slice(0, MAX_HISTORY);
      const characterIds = new Set(previous.characters.map((character) => character.id));
      return {
        characters: previous.characters,
        relations: previous.relations.filter(
          (relation) => characterIds.has(relation.sourceId) && characterIds.has(relation.targetId),
        ),
        tags: previous.tags,
        notes: previous.notes,
        past,
        future,
        lastHistoryAt: 0,
        selectedCharacterId:
          state.selectedCharacterId && characterIds.has(state.selectedCharacterId)
            ? state.selectedCharacterId
            : null,
        selectedRelationId: null,
        selectedNoteId:
          state.selectedNoteId && previous.notes.some((note) => note.id === state.selectedNoteId)
            ? state.selectedNoteId
            : null,
        filterTagIds: state.filterTagIds.filter((id) => previous.tags.some((tag) => tag.id === id)),
      };
    });
    scheduleSave();
  },

  redo: () => {
    set((state) => {
      if (!state.future.length) return {};
      const next = state.future[0];
      const future = state.future.slice(1);
      const past = [...state.past, snapshotOf(state)].slice(-MAX_HISTORY);
      const characterIds = new Set(next.characters.map((character) => character.id));
      return {
        characters: next.characters,
        relations: next.relations.filter(
          (relation) => characterIds.has(relation.sourceId) && characterIds.has(relation.targetId),
        ),
        tags: next.tags,
        notes: next.notes,
        past,
        future,
        lastHistoryAt: 0,
        selectedCharacterId:
          state.selectedCharacterId && characterIds.has(state.selectedCharacterId)
            ? state.selectedCharacterId
            : null,
        selectedRelationId: null,
        selectedNoteId:
          state.selectedNoteId && next.notes.some((note) => note.id === state.selectedNoteId)
            ? state.selectedNoteId
            : null,
        filterTagIds: state.filterTagIds.filter((id) => next.tags.some((tag) => tag.id === id)),
      };
    });
    scheduleSave();
  },

  createCharacter: (position) => {
    const id = uid();
    set((state) => {
      if (!state.project) return {};
      const character: Character = {
        id,
        projectId: state.project.id,
        name: '新人物',
        description: '',
        firstChapter: '',
        identity: '',
        x: position.x,
        y: position.y,
        tagIds: [],
      };
      return {
        ...historyPatch(state, true),
        characters: [...state.characters, character],
        selectedCharacterId: id,
        selectedRelationId: null,
      };
    });
    scheduleSave();
    return id;
  },

  updateCharacter: (id, patch) => {
    set((state) => ({
      ...historyPatch(state),
      characters: state.characters.map((character) =>
        character.id === id ? { ...character, ...patch } : character,
      ),
    }));
    scheduleSave();
  },

  deleteCharacter: (id) => {
    set((state) => ({
      ...historyPatch(state, true),
      characters: state.characters.filter((character) => character.id !== id),
      relations: state.relations.filter(
        (relation) => relation.sourceId !== id && relation.targetId !== id,
      ),
      selectedCharacterId: state.selectedCharacterId === id ? null : state.selectedCharacterId,
    }));
    scheduleSave();
  },

  moveCharacters: (updates) => {
    if (!updates.length) return;
    const map = new Map(updates.map((update) => [update.id, update.position]));
    set((state) => ({
      characters: state.characters.map((character) => {
        const position = map.get(character.id);
        if (!position) return character;
        return { ...character, x: position.x, y: position.y };
      }),
    }));
    scheduleSave();
  },

  setPositions: (positions) => {
    set((state) => ({
      ...historyPatch(state, true),
      characters: state.characters.map((character) => {
        const position = positions[character.id];
        if (!position) return character;
        return { ...character, x: position.x, y: position.y };
      }),
    }));
    scheduleSave();
  },

  addRelation: ({ sourceId, targetId, label, direction, color, sourceHandle, targetHandle }) => {
    set((state) => {
      if (!state.project) return {};
      const relation: Relation = {
        id: uid(),
        projectId: state.project.id,
        sourceId,
        targetId,
        label: label.trim() || '关系',
        direction,
        color,
        sourceHandle: sourceHandle ?? 'right',
        targetHandle: targetHandle ?? 'left',
      };
      return {
        ...historyPatch(state, true),
        relations: [...state.relations, relation],
        selectedRelationId: relation.id,
        selectedCharacterId: null,
      };
    });
    scheduleSave();
  },

  updateRelation: (id, patch) => {
    set((state) => ({
      ...historyPatch(state),
      relations: state.relations.map((relation) =>
        relation.id === id ? { ...relation, ...patch } : relation,
      ),
    }));
    scheduleSave();
  },

  deleteRelation: (id) => {
    set((state) => ({
      ...historyPatch(state, true),
      relations: state.relations.filter((relation) => relation.id !== id),
      selectedRelationId: state.selectedRelationId === id ? null : state.selectedRelationId,
    }));
    scheduleSave();
  },

  addTag: (name, color) => {
    const id = uid();
    set((state) => {
      if (!state.project) return {};
      const tag: Tag = {
        id,
        projectId: state.project.id,
        name: name.trim() || '新标签',
        color,
      };
      return {
        ...historyPatch(state, true),
        tags: [...state.tags, tag],
      };
    });
    scheduleSave();
    return id;
  },

  updateTag: (id, patch) => {
    set((state) => ({
      ...historyPatch(state),
      tags: state.tags.map((tag) => (tag.id === id ? { ...tag, ...patch } : tag)),
    }));
    scheduleSave();
  },

  deleteTag: (id) => {
    set((state) => ({
      ...historyPatch(state, true),
      tags: state.tags.filter((tag) => tag.id !== id),
      characters: state.characters.map((character) =>
        character.tagIds.includes(id)
          ? { ...character, tagIds: character.tagIds.filter((tagId) => tagId !== id) }
          : character,
      ),
      filterTagIds: state.filterTagIds.filter((tagId) => tagId !== id),
    }));
    scheduleSave();
  },

  createNote: () => {
    const id = uid();
    set((state) => {
      if (!state.project) return {};
      const note: Note = {
        id,
        projectId: state.project.id,
        title: '',
        content: '',
        category: 'other',
        updatedAt: Date.now(),
      };
      return {
        ...historyPatch(state, true),
        notes: [note, ...state.notes],
        selectedNoteId: id,
      };
    });
    scheduleSave();
    return id;
  },

  updateNote: (id, patch) => {
    set((state) => ({
      ...historyPatch(state),
      notes: state.notes.map((note) =>
        note.id === id ? { ...note, ...patch, updatedAt: Date.now() } : note,
      ),
    }));
    scheduleSave();
  },

  deleteNote: (id) => {
    set((state) => ({
      ...historyPatch(state, true),
      notes: state.notes.filter((note) => note.id !== id),
      selectedNoteId: state.selectedNoteId === id ? null : state.selectedNoteId,
    }));
    scheduleSave();
  },

  selectNote: (id) => {
    set({ selectedNoteId: id });
  },

  selectCharacter: (id) => {
    set({ selectedCharacterId: id, selectedRelationId: null });
  },

  selectRelation: (id) => {
    set({ selectedRelationId: id, selectedCharacterId: null });
  },

  setFilterTagIds: (ids) => {
    set({ filterTagIds: ids });
  },

  setFilterMode: (mode) => {
    set({ filterMode: mode });
  },

  clearFilter: () => {
    set({ filterTagIds: [] });
  },
}));

// 编辑器 store 是全局单例：该模块热更新时强制整页刷新，避免新旧 store 实例同时存在
// 导致输入写到一个实例、界面读另一个实例（表现为输入内容无法保存）。
const hot = (import.meta as ImportMeta & { hot?: { decline: () => void } }).hot;
hot?.decline();
