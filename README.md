# NovelLink

以项目为单位管理小说人物关系图。为每部小说建立独立项目，在画布上添加人物、连出关系，用标签把角色和剧情分组。

## 功能

- **多项目管理**：新建、重命名、删除小说项目，展示人物 / 关系 / 标签数量。
- **人物节点**：姓名、身份、描述、首次出场章节、头像，节点上直接展示头像、身份与标签。
- **关系连线**：节点四周均可拖出连线，拖到目标节点任意位置即可建立关系；支持单向、反向单向与双向箭头，可自定义关系名称和颜色，也可在关系详情中调整两端连接位置。
- **标签与筛选**：创建「主角团」「反派」或任意剧情标签，按标签淡化或隐藏无关人物，快速聚焦某个阵营或剧情。
- **世界观备忘**：在「关系图 / 世界观备忘」间切换，记录地名、组织、剧情或设定，支持分类与搜索，忘记时随时查回。
- **画布操作**：节点自由拖拽、缩放、框选、小地图；一键横向 / 纵向分层自动布局。
- **导出**：将完整关系图导出为 PNG / JPG；JSON 备份包含人物、关系、标签、备忘与头像。
- **撤销重做**：支持 Ctrl+Z / Ctrl+Shift+Z，自动保存到浏览器本地。

## 技术栈

React 18 · TypeScript · Vite · React Flow 12 · Zustand · Dexie (IndexedDB) · Dagre · Tailwind CSS 4 · html-to-image

## 本地开发

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
npm run preview
```

## 数据存储

所有数据保存在当前浏览器的 IndexedDB 中，不会上传到服务器。清除浏览器站点数据会丢失项目，建议定期使用「导出 → 备份为 JSON」，换设备时通过「导入 JSON 备份」恢复。

## 部署

仓库已配置 GitHub Actions 自动部署（`.github/workflows/deploy.yml`）。推送 `main` 分支后，在 GitHub 仓库的 **Settings → Pages** 中将 Source 设为 **GitHub Actions**，即可通过 `https://<用户名>.github.io/NovelLink/` 访问。

## 快捷键

| 快捷键 | 操作 |
| --- | --- |
| `Ctrl/Cmd + Z` | 撤销 |
| `Ctrl/Cmd + Shift + Z` / `Ctrl + Y` | 重做 |
| `Delete` / `Backspace` | 删除选中的人物或关系 |
| `Esc` | 取消选中 |
| `G` | 切换到关系图 |
| `N` | 切换到世界观备忘 |
