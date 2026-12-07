import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link2, Network, Pencil, Plus, Tags, Trash2, Users } from 'lucide-react';
import {
  createProject,
  deleteProject,
  listProjects,
  renameProject,
  type ProjectWithStats,
} from '../db/repo';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatRelativeTime } from '../lib/format';

const inputClassName =
  'h-9 w-full rounded-[8px] border border-[#d6d6dc] bg-white px-3 text-[13px] text-[#1d1d1f] placeholder:text-[#6b7280] transition-shadow focus:border-[#1d1d1f] focus:outline-none focus:ring-[3px] focus:ring-[#1d1d1f]/12';

export function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState<ProjectWithStats | null>(null);
  const [renameName, setRenameName] = useState('');
  const [deleting, setDeleting] = useState<ProjectWithStats | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const refresh = async () => {
    setProjects(await listProjects());
    setLoading(false);
  };

  useEffect(() => {
    let alive = true;
    void listProjects().then((items) => {
      if (!alive) return;
      setProjects(items);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const project = await createProject(newName);
      setCreateOpen(false);
      setNewName('');
      navigate(`/p/${project.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRename = async (event: FormEvent) => {
    event.preventDefault();
    if (!renaming || submitting) return;
    setSubmitting(true);
    try {
      await renameProject(renaming.id, renameName);
      setRenaming(null);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await deleteProject(deleting.id);
    setDeleting(null);
    await refresh();
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <div className="mx-auto max-w-6xl px-6 py-12 lg:px-8">
        <header className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#1d1d1f] text-white shadow-[0_2px_8px_-2px_rgba(15,23,42,0.35)]">
                <Network className="h-[22px] w-[22px]" />
              </span>
              <h1 className="font-serif text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                NovelLink
              </h1>
            </div>
            <p className="mt-3 max-w-xl text-[13px] leading-6 text-[#5f6368]">
              以项目为单位梳理小说人物关系。把角色放上画布，用连线标记亲疏，用标签聚焦阵营与剧情。
            </p>
          </div>
          {!loading && projects.length > 0 ? (
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              新建项目
            </Button>
          ) : null}
        </header>

        <div className="mt-10 flex items-baseline justify-between border-b border-[#e5e5ea] pb-3">
          <h2 className="text-[13px] font-medium text-[#5f6368]">我的项目</h2>
          <span className="text-[12px] tabular-nums text-[#6b7280]">
            {loading ? '加载中…' : `${projects.length} 个项目`}
          </span>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-40 animate-pulse rounded-[16px] border border-[#e5e5ea] bg-white"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-[18px] border border-dashed border-[#d6d6dc] bg-white/70 px-6 py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#f0f0f3] text-[#5f6368]">
              <Network className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-[16px] font-semibold text-[#1d1d1f]">从一部小说开始</h2>
            <p className="mt-2 max-w-lg text-[13px] leading-6 text-[#6b7280]">
              为小说创建项目，添加人物，再把他们连起来。
            </p>
            <Button variant="primary" className="mt-6" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              新建第一个项目
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => navigate(`/p/${project.id}`)}
                className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[16px] border border-[#e5e5ea] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfcfd6] hover:shadow-[0_14px_30px_-16px_rgba(15,23,42,0.28)]"
              >
                <div className="min-w-0">
                  <h3 className="truncate text-[16px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">
                    {project.name}
                  </h3>
                  <p className="mt-1 text-[12px] text-[#6b7280]">
                    更新于 {formatRelativeTime(project.updatedAt)}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-4 text-[12px] text-[#6b7280]">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#8a8f98]" />
                    <b className="text-[13px] font-semibold tabular-nums text-[#1d1d1f]">
                      {project.characterCount}
                    </b>
                    人物
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5 text-[#8a8f98]" />
                    <b className="text-[13px] font-semibold tabular-nums text-[#1d1d1f]">
                      {project.relationCount}
                    </b>
                    关系
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Tags className="h-3.5 w-3.5 text-[#8a8f98]" />
                    <b className="text-[13px] font-semibold tabular-nums text-[#1d1d1f]">
                      {project.tagCount}
                    </b>
                    标签
                  </span>
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-[#f0f0f3] pt-3">
                  <span className="text-[12px] font-medium text-[#1d1d1f]">打开关系图 →</span>
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(event) => {
                        event.stopPropagation();
                        setRenaming(project);
                        setRenameName(project.name);
                      }}
                      title="重命名"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      重命名
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      className="text-[#8a8f98] hover:text-[#d92d20]"
                      onClick={(event) => {
                        event.stopPropagation();
                        setDeleting(project);
                      }}
                      title="删除项目"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="mt-12 text-center text-[12px] leading-5 text-[#6b7280]">
          数据保存在当前浏览器的本地存储中，可通过项目内的 JSON 备份迁移。
        </p>
      </div>

      <Modal
        open={createOpen}
        title="新建项目"
        description="一个项目对应一部小说的人物关系图。"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={handleCreate}
              disabled={!newName.trim() || submitting}
            >
              创建并进入
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreate}>
          <label className="mb-2 block text-[12px] font-medium text-[#5f6368]" htmlFor="project-name">
            项目名称
          </label>
          <input
            id="project-name"
            autoFocus
            className={inputClassName}
            placeholder="例如：红楼梦"
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            maxLength={40}
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(renaming)}
        title="重命名项目"
        onClose={() => setRenaming(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenaming(null)}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={handleRename}
              disabled={!renameName.trim() || submitting}
            >
              保存
            </Button>
          </>
        }
      >
        <form onSubmit={handleRename}>
          <input
            autoFocus
            className={inputClassName}
            value={renameName}
            onChange={(event) => setRenameName(event.target.value)}
            maxLength={40}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`删除项目「${deleting?.name ?? ''}」？`}
        description="项目内的所有人物、关系和标签都会被删除，且无法恢复。"
        confirmText="删除项目"
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
