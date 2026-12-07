import { useRef, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useReactFlow } from '@xyflow/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Download,
  FileImage,
  FileJson,
  Image as ImageIcon,
  Redo2,
  Undo2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useEditorStore, flushPendingSave } from '../store/editor';
import { Button } from '../components/ui/Button';
import { Menu } from '../components/ui/Menu';
import { computeLayout, type LayoutDirection } from '../lib/layout';
import { getNodesBounds, getViewportForBounds } from '@xyflow/react';
import { toJpeg, toPng } from 'html-to-image';
import { buildBackup, downloadJson, importBackup } from '../lib/backup';
import { sanitizeFilename } from '../lib/format';

type TopBarProps = {
  view: 'graph' | 'notes';
  onViewChange: (view: 'graph' | 'notes') => void;
};

export function TopBar({ view, onViewChange }: TopBarProps) {
  const navigate = useNavigate();
  const project = useEditorStore((state) => state.project);
  const characters = useEditorStore((state) => state.characters);
  const relations = useEditorStore((state) => state.relations);
  const tags = useEditorStore((state) => state.tags);
  const notes = useEditorStore((state) => state.notes);
  const past = useEditorStore((state) => state.past);
  const future = useEditorStore((state) => state.future);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const setPositions = useEditorStore((state) => state.setPositions);

  const { getNodes, fitView } = useReactFlow();
  const importInputRef = useRef<HTMLInputElement>(null);

  const applyLayout = (direction: LayoutDirection) => {
    if (!characters.length) {
      window.alert('画布上还没有人物，先添加人物再进行自动布局');
      return;
    }
    const sizes = new Map(
      getNodes().map((node) => [
        node.id,
        { width: node.measured?.width, height: node.measured?.height },
      ]),
    );
    const positions = computeLayout(characters, relations, direction, sizes);
    setPositions(positions);
    window.setTimeout(() => {
      void fitView({ padding: 0.2, duration: 350 });
    }, 60);
  };

  const exportImage = async (type: 'png' | 'jpg') => {
    const nodes = getNodes();
    if (!nodes.length) {
      window.alert('画布上还没有人物，先添加人物再导出');
      return;
    }
    try {
      await document.fonts.ready;
      const bounds = getNodesBounds(nodes);
      const padding = 64;
      const width = Math.ceil(bounds.width + padding * 2);
      const height = Math.ceil(bounds.height + padding * 2);
      const viewport = getViewportForBounds(bounds, width, height, 0.1, 2, 0);
      const element = document.querySelector<HTMLElement>('.react-flow__viewport');
      if (!element) return;
      const pixelRatio = width > 3600 || height > 3600 ? 1 : 2;
      const options = {
        backgroundColor: '#ffffff',
        width,
        height,
        pixelRatio,
        style: {
          width: `${width}px`,
          height: `${height}px`,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        },
      };
      const dataUrl =
        type === 'png'
          ? await toPng(element, options)
          : await toJpeg(element, { ...options, quality: 0.95 });
      const link = document.createElement('a');
      link.download = `${sanitizeFilename(project?.name ?? 'NovelLink')}-人物关系图.${type}`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error(error);
      window.alert('导出失败，请稍后重试');
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const projectId = await importBackup(file);
      flushPendingSave();
      navigate(`/p/${projectId}`);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : '导入失败');
    }
  };

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#e5e5ea] bg-white/85 px-4 backdrop-blur-md lg:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          to="/"
          className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#5f6368] transition-colors hover:bg-black/[0.05] hover:text-[#1d1d1f]"
          title="返回项目列表"
          aria-label="返回项目列表"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="h-5 w-px bg-[#e5e5ea]" />
        <div className="min-w-0">
          <h1 className="truncate text-[14px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">
            {project?.name ?? 'NovelLink'}
          </h1>
          <p className="truncate text-[12px] tabular-nums text-[#6b7280]">
            {characters.length} 人物 · {relations.length} 关系 · {tags.length} 标签 ·{' '}
            {notes.length} 备忘
            <span className="hidden sm:inline"> · 自动保存</span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <div
          className="mr-1 flex rounded-[8px] bg-[#f0f0f3] p-0.5"
          role="tablist"
          aria-label="视图切换"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'graph'}
            aria-keyshortcuts="G"
            title="关系图（快捷键 G）"
            onClick={() => onViewChange('graph')}
            className={
              view === 'graph'
                ? 'rounded-[7px] bg-white px-2.5 py-1 text-[12px] font-medium text-[#1d1d1f] shadow-[0_1px_2px_rgba(15,23,42,0.12)]'
                : 'rounded-[7px] px-2.5 py-1 text-[12px] text-[#6b7280] transition-colors hover:text-[#1d1d1f]'
            }
          >
            关系图
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'notes'}
            aria-keyshortcuts="N"
            title="世界观备忘（快捷键 N）"
            onClick={() => onViewChange('notes')}
            className={
              view === 'notes'
                ? 'rounded-[7px] bg-white px-2.5 py-1 text-[12px] font-medium text-[#1d1d1f] shadow-[0_1px_2px_rgba(15,23,42,0.12)]'
                : 'rounded-[7px] px-2.5 py-1 text-[12px] text-[#6b7280] transition-colors hover:text-[#1d1d1f]'
            }
          >
            世界观备忘
          </button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          title="撤销（Ctrl+Z）"
          disabled={!past.length}
          onClick={undo}
        >
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          title="重做（Ctrl+Shift+Z）"
          disabled={!future.length}
          onClick={redo}
        >
          <Redo2 className="h-4 w-4" />
        </Button>
        <div className="mx-1 h-5 w-px bg-[#e5e5ea]" />
        {view === 'graph' ? (
          <Menu
            label="自动布局"
            icon={<Wand2 className="h-3.5 w-3.5" />}
            items={[
              {
                label: '横向分层布局',
                icon: <ArrowRight className="h-3.5 w-3.5 text-[#8a8f98]" />,
                onClick: () => applyLayout('LR'),
              },
              {
                label: '纵向分层布局',
                icon: <ArrowDown className="h-3.5 w-3.5 text-[#8a8f98]" />,
                onClick: () => applyLayout('TB'),
              },
            ]}
          />
        ) : null}
        <Menu
          label="导出"
          icon={<Download className="h-3.5 w-3.5" />}
          items={[
            ...(view === 'graph'
              ? [
                  {
                    label: '导出为 PNG',
                    icon: <ImageIcon className="h-3.5 w-3.5 text-[#8a8f98]" />,
                    onClick: () => void exportImage('png'),
                  },
                  {
                    label: '导出为 JPG',
                    icon: <FileImage className="h-3.5 w-3.5 text-[#8a8f98]" />,
                    onClick: () => void exportImage('jpg'),
                  },
                ]
              : []),
            {
              label: '备份为 JSON',
              icon: <FileJson className="h-3.5 w-3.5 text-[#8a8f98]" />,
              onClick: () => {
                if (!project) return;
                downloadJson(
                  buildBackup(project, { characters, relations, tags, notes }),
                  `${sanitizeFilename(project.name)}-NovelLink备份.json`,
                );
              },
            },
            {
              label: '导入 JSON 备份',
              icon: <Upload className="h-3.5 w-3.5 text-[#8a8f98]" />,
              onClick: () => importInputRef.current?.click(),
            },
          ]}
        />
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImport}
        />
      </div>
    </header>
  );
}
