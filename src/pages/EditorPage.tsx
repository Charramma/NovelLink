import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ReactFlowProvider } from '@xyflow/react';
import { FileQuestion, Loader2 } from 'lucide-react';
import { getProject, loadProjectData } from '../db/repo';
import { flushPendingSave, useEditorStore } from '../store/editor';
import { TopBar } from '../editor/TopBar';
import { LeftPanel } from '../editor/LeftPanel';
import { FilterBar } from '../editor/FilterBar';
import { FlowCanvas } from '../editor/FlowCanvas';
import { NotesWorkspace } from '../editor/NotesWorkspace';

export function EditorPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const loadProject = useEditorStore((state) => state.loadProject);
  const reset = useEditorStore((state) => state.reset);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const deleteCharacter = useEditorStore((state) => state.deleteCharacter);
  const deleteRelation = useEditorStore((state) => state.deleteRelation);
  const selectCharacter = useEditorStore((state) => state.selectCharacter);
  const selectRelation = useEditorStore((state) => state.selectRelation);
  const project = useEditorStore((state) => state.project);

  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [view, setView] = useState<'graph' | 'notes'>('graph');

  const handleViewChange = useCallback(
    (next: 'graph' | 'notes') => {
      if (next === 'notes') {
        selectCharacter(null);
        selectRelation(null);
      }
      setView(next);
    },
    [selectCharacter, selectRelation],
  );

  useEffect(() => {
    if (!projectId) {
      setStatus('missing');
      return;
    }
    let alive = true;
    setStatus('loading');

    void (async () => {
      const found = await getProject(projectId);
      if (!alive) return;
      if (!found) {
        setStatus('missing');
        return;
      }
      const data = await loadProjectData(projectId);
      if (!alive) return;
      loadProject(found, data);
      setStatus('ready');
    })();

    return () => {
      alive = false;
      flushPendingSave();
      reset();
    };
  }, [projectId, loadProject, reset]);

  useEffect(() => {
    const handleBeforeUnload = () => flushPendingSave();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPendingSave();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!project) return;
    const previous = document.title;
    document.title = `${project.name} · NovelLink`;
    return () => {
      document.title = previous;
    };
  }, [project]);

  useEffect(() => {
    if (status !== 'ready') return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return;
      }
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (
        !mod &&
        !event.altKey &&
        !event.shiftKey &&
        !document.querySelector('[role="dialog"]')
      ) {
        const key = event.key.toLowerCase();
        if (key === 'g') {
          event.preventDefault();
          handleViewChange('graph');
          return;
        }
        if (key === 'n') {
          event.preventDefault();
          handleViewChange('notes');
          return;
        }
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        const state = useEditorStore.getState();
        if (state.selectedCharacterId) {
          event.preventDefault();
          deleteCharacter(state.selectedCharacterId);
        } else if (state.selectedRelationId) {
          event.preventDefault();
          deleteRelation(state.selectedRelationId);
        }
        return;
      }
      if (event.key === 'Escape') {
        selectCharacter(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    status,
    undo,
    redo,
    deleteCharacter,
    deleteRelation,
    selectCharacter,
    selectRelation,
    handleViewChange,
  ]);

  if (status === 'loading') {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f5f5f7]">
        <div className="flex items-center gap-2 text-[13px] text-[#6b7280]">
          <Loader2 className="h-4 w-4 animate-spin" />
          正在打开项目…
        </div>
      </div>
    );
  }

  if (status === 'missing') {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-5 bg-[#f5f5f7] px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-[14px] border border-[#e5e5ea] bg-white text-[#b8b8c0] shadow-[0_2px_8px_-4px_rgba(15,23,42,0.2)]">
          <FileQuestion className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">
            项目不存在
          </h1>
          <p className="mt-1.5 text-[13px] text-[#6b7280]">它可能已经被删除，或链接不正确。</p>
        </div>
        <Link
          to="/"
          className="inline-flex h-9 items-center justify-center rounded-[9px] bg-[#1d1d1f] px-3.5 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.14)] transition-colors hover:bg-[#3a3a3c]"
        >
          返回项目列表
        </Link>
      </div>
    );
  }

  return (
    <ReactFlowProvider>
      <div className="flex h-screen flex-col overflow-hidden bg-[#f5f5f7]">
        <TopBar view={view} onViewChange={handleViewChange} />
        {view === 'graph' ? (
          <div className="flex min-h-0 flex-1">
            <LeftPanel />
            <div className="flex min-w-0 flex-1 flex-col">
              <FilterBar />
              <div className="relative min-h-0 flex-1">
                <FlowCanvas />
              </div>
            </div>
          </div>
        ) : (
          <NotesWorkspace />
        )}
      </div>
    </ReactFlowProvider>
  );
}
