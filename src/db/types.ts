export type Project = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
};

export type Character = {
  id: string;
  projectId: string;
  name: string;
  description: string;
  firstChapter: string;
  identity: string;
  avatar?: string;
  nodeWidth?: number;
  borderColor?: string;
  x: number;
  y: number;
  tagIds: string[];
};

export type RelationDirection = 'forward' | 'both';

export type HandleSide = 'top' | 'right' | 'bottom' | 'left';

export type Relation = {
  id: string;
  projectId: string;
  sourceId: string;
  targetId: string;
  label: string;
  direction: RelationDirection;
  color: string;
  sourceHandle?: HandleSide;
  targetHandle?: HandleSide;
};

export type Tag = {
  id: string;
  projectId: string;
  name: string;
  color: string;
};

export type NoteCategory = 'place' | 'org' | 'plot' | 'setting' | 'other';

export type Note = {
  id: string;
  projectId: string;
  title: string;
  content: string;
  category: NoteCategory;
  updatedAt: number;
};

export type ProjectData = {
  characters: Character[];
  relations: Relation[];
  tags: Tag[];
  notes: Note[];
};
