import { db } from './db';
import { uid } from '../lib/id';
import type { Character, Note, Project, ProjectData, Relation, Tag } from './types';

export type ProjectWithStats = Project & {
  characterCount: number;
  relationCount: number;
  tagCount: number;
};

export async function listProjects(): Promise<ProjectWithStats[]> {
  const projects = await db.projects.orderBy('updatedAt').reverse().toArray();
  return Promise.all(
    projects.map(async (project) => ({
      ...project,
      characterCount: await db.characters.where('projectId').equals(project.id).count(),
      relationCount: await db.relations.where('projectId').equals(project.id).count(),
      tagCount: await db.tags.where('projectId').equals(project.id).count(),
    })),
  );
}

export async function getProject(id: string): Promise<Project | undefined> {
  return db.projects.get(id);
}

export async function createProject(name: string): Promise<Project> {
  const now = Date.now();
  const project: Project = {
    id: uid(),
    name: name.trim() || '未命名项目',
    createdAt: now,
    updatedAt: now,
  };
  await db.projects.put(project);
  return project;
}

export async function renameProject(id: string, name: string): Promise<void> {
  const next = name.trim();
  if (!next) return;
  await db.projects.update(id, { name: next, updatedAt: Date.now() });
}

export async function deleteProject(id: string): Promise<void> {
  await db.transaction('rw', db.projects, db.characters, db.relations, db.tags, db.notes, async () => {
    await db.projects.delete(id);
    await db.characters.where('projectId').equals(id).delete();
    await db.relations.where('projectId').equals(id).delete();
    await db.tags.where('projectId').equals(id).delete();
    await db.notes.where('projectId').equals(id).delete();
  });
}

export async function loadProjectData(projectId: string): Promise<ProjectData> {
  const [characters, relations, tags, notes] = await Promise.all([
    db.characters.where('projectId').equals(projectId).toArray(),
    db.relations.where('projectId').equals(projectId).toArray(),
    db.tags.where('projectId').equals(projectId).toArray(),
    db.notes.where('projectId').equals(projectId).toArray(),
  ]);
  return { characters, relations, tags, notes };
}

export async function saveProjectData(
  projectId: string,
  characters: Character[],
  relations: Relation[],
  tags: Tag[],
  notes: Note[],
): Promise<void> {
  await db.transaction('rw', db.projects, db.characters, db.relations, db.tags, db.notes, async () => {
    await db.characters.where('projectId').equals(projectId).delete();
    await db.relations.where('projectId').equals(projectId).delete();
    await db.tags.where('projectId').equals(projectId).delete();
    await db.notes.where('projectId').equals(projectId).delete();
    if (characters.length) await db.characters.bulkPut(characters);
    if (relations.length) await db.relations.bulkPut(relations);
    if (tags.length) await db.tags.bulkPut(tags);
    if (notes.length) await db.notes.bulkPut(notes);
    await db.projects.update(projectId, { updatedAt: Date.now() });
  });
}
