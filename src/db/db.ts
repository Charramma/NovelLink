import Dexie, { type Table } from 'dexie';
import type { Character, Note, Project, Relation, Tag } from './types';

class NovelLinkDB extends Dexie {
  projects!: Table<Project, string>;
  characters!: Table<Character, string>;
  relations!: Table<Relation, string>;
  tags!: Table<Tag, string>;
  notes!: Table<Note, string>;

  constructor() {
    super('novellink');
    this.version(1).stores({
      projects: 'id, updatedAt',
      characters: 'id, projectId',
      relations: 'id, projectId',
      tags: 'id, projectId',
    });
    this.version(2).stores({
      notes: 'id, projectId',
    });
  }
}

export const db = new NovelLinkDB();
