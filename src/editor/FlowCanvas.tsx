import { useCallback, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  useReactFlow,
  type Connection,
  type Edge,
  type FinalConnectionState,
  type Node,
  type NodeChange,
} from '@xyflow/react';
import { Plus } from 'lucide-react';
import type { Character, HandleSide, Tag } from '../db/types';
import { useEditorStore } from '../store/editor';
import {
  CHARACTER_NODE_HEIGHT,
  CharacterNode,
  resolveCharacterNodeWidth,
  type CharacterFlowNode,
  type CharacterNodeData,
} from './CharacterNode';
import { RelationEdge, type RelationFlowEdge } from './RelationEdge';
import { RelationDialog } from './RelationDialog';
import { Button } from '../components/ui/Button';
import { findFreePosition } from '../lib/placement';

const nodeTypes = { character: CharacterNode };
const edgeTypes = { relation: RelationEdge };

function asHandleSide(value: string | null | undefined, fallback: HandleSide): HandleSide {
  return value === 'top' || value === 'right' || value === 'bottom' || value === 'left'
    ? value
    : fallback;
}

export function FlowCanvas() {
  const characters = useEditorStore((state) => state.characters);
  const relations = useEditorStore((state) => state.relations);
  const tags = useEditorStore((state) => state.tags);
  const selectedCharacterId = useEditorStore((state) => state.selectedCharacterId);
  const selectedRelationId = useEditorStore((state) => state.selectedRelationId);
  const filterTagIds = useEditorStore((state) => state.filterTagIds);
  const filterMode = useEditorStore((state) => state.filterMode);
  const moveCharacters = useEditorStore((state) => state.moveCharacters);
  const captureHistory = useEditorStore((state) => state.captureHistory);
  const selectCharacter = useEditorStore((state) => state.selectCharacter);
  const selectRelation = useEditorStore((state) => state.selectRelation);
  const createCharacter = useEditorStore((state) => state.createCharacter);
  const addRelation = useEditorStore((state) => state.addRelation);

  const { screenToFlowPosition } = useReactFlow();
  const [pending, setPending] = useState<{
    sourceId: string;
    targetId: string;
    sourceHandle: HandleSide;
    targetHandle: HandleSide;
  } | null>(null);

  const tagMap = useMemo(() => new Map(tags.map((tag) => [tag.id, tag])), [tags]);
  const characterMap = useMemo(
    () => new Map(characters.map((character) => [character.id, character])),
    [characters],
  );

  const activeFilterIds = useMemo(
    () => new Set(filterTagIds.filter((id) => tags.some((tag) => tag.id === id))),
    [filterTagIds, tags],
  );
  const hasFilter = activeFilterIds.size > 0;

  const isMatch = useCallback(
    (character: Character | undefined) => {
      if (!character) return false;
      if (!hasFilter) return true;
      return character.tagIds.some((tagId) => activeFilterIds.has(tagId));
    },
    [activeFilterIds, hasFilter],
  );

  const visibleCharacters = useMemo(
    () =>
      filterMode === 'hide' && hasFilter
        ? characters.filter((character) => isMatch(character))
        : characters,
    [characters, filterMode, hasFilter, isMatch],
  );

  const nodes = useMemo<CharacterFlowNode[]>(() => {
    return visibleCharacters.map((character) => ({
      id: character.id,
      type: 'character',
      position: { x: character.x, y: character.y },
      width: resolveCharacterNodeWidth(character),
      height: CHARACTER_NODE_HEIGHT,
      data: {
        character,
        tags: character.tagIds
          .map((tagId) => tagMap.get(tagId))
          .filter((tag): tag is Tag => Boolean(tag)),
        dimmed: hasFilter && !isMatch(character),
      },
      selected: character.id === selectedCharacterId,
    }));
  }, [visibleCharacters, tagMap, hasFilter, isMatch, selectedCharacterId]);

  const edges = useMemo<RelationFlowEdge[]>(() => {
    const visibleIds = new Set(visibleCharacters.map((character) => character.id));
    return relations
      .filter(
        (relation) => visibleIds.has(relation.sourceId) && visibleIds.has(relation.targetId),
      )
      .map((relation) => {
        const selected = relation.id === selectedRelationId;
        const dimmed =
          hasFilter &&
          filterMode === 'dim' &&
          !(
            isMatch(characterMap.get(relation.sourceId)) &&
            isMatch(characterMap.get(relation.targetId))
          );
        return {
          id: relation.id,
          source: relation.sourceId,
          target: relation.targetId,
          type: 'relation',
          data: {
            label: relation.label,
            direction: relation.direction,
            color: selected ? '#1d1d1f' : relation.color,
            dimmed,
          },
          selected,
          sourceHandle: relation.sourceHandle ?? 'right',
          targetHandle: relation.targetHandle ?? 'left',
          interactionWidth: 24,
        };
      });
  }, [relations, visibleCharacters, selectedRelationId, hasFilter, filterMode, isMatch, characterMap]);

  const onNodesChange = useCallback(
    (changes: NodeChange<CharacterFlowNode>[]) => {
      const updates = changes.flatMap((change) =>
        change.type === 'position' && change.position
          ? [{ id: change.id, position: change.position }]
          : [],
      );
      if (updates.length) moveCharacters(updates);
    },
    [moveCharacters],
  );

  const isValidConnection = useCallback(
    (connection: Edge | Connection) => {
      const { source, target } = connection;
      if (!source || !target || source === target) return false;
      return !relations.some(
        (relation) =>
          (relation.sourceId === source && relation.targetId === target) ||
          (relation.sourceId === target && relation.targetId === source),
      );
    },
    [relations],
  );

  const handleConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return;
    setPending({
      sourceId: connection.source,
      targetId: connection.target,
      sourceHandle: asHandleSide(connection.sourceHandle, 'right'),
      targetHandle: asHandleSide(connection.targetHandle, 'left'),
    });
  }, []);

  // 拖拽落在节点任意位置都能建立关系；若两点之间已有关系，则选中它便于修改
  const handleConnectEnd = useCallback(
    (event: MouseEvent | TouchEvent, state: FinalConnectionState) => {
      if (state.isValid || !state.fromNode) return;
      const point = 'changedTouches' in event ? event.changedTouches[0] : event;
      if (!point) return;
      const element = document.elementFromPoint(point.clientX, point.clientY);
      const nodeElement = element?.closest<HTMLElement>('.react-flow__node');
      if (!nodeElement) return;
      const targetId = nodeElement.dataset.id;
      const sourceId = state.fromNode.id;
      if (!targetId || targetId === sourceId || !characterMap.has(targetId)) return;

      const existing = relations.find(
        (relation) =>
          (relation.sourceId === sourceId && relation.targetId === targetId) ||
          (relation.sourceId === targetId && relation.targetId === sourceId),
      );
      if (existing) {
        selectRelation(existing.id);
        return;
      }

      const rect = nodeElement.getBoundingClientRect();
      const distances: Array<{ side: HandleSide; distance: number }> = [
        { side: 'left', distance: Math.abs(point.clientX - rect.left) },
        { side: 'right', distance: Math.abs(point.clientX - rect.right) },
        { side: 'top', distance: Math.abs(point.clientY - rect.top) },
        { side: 'bottom', distance: Math.abs(point.clientY - rect.bottom) },
      ];
      const targetHandle = distances.sort((a, b) => a.distance - b.distance)[0].side;
      const sourceHandle = asHandleSide(state.fromHandle?.id, 'right');
      const connection: Connection = {
        source: sourceId,
        target: targetId,
        sourceHandle,
        targetHandle,
      };
      if (!isValidConnection(connection)) return;
      setPending({ sourceId, targetId, sourceHandle, targetHandle });
    },
    [characterMap, isValidConnection, relations, selectRelation],
  );

  const handleCreateFirst = () => {
    const canvas = document.querySelector('.react-flow');
    const rect = canvas?.getBoundingClientRect();
    const screenX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const screenY = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    const position = screenToFlowPosition({ x: screenX, y: screenY });
    createCharacter(findFreePosition(characters, position));
  };

  const pendingSource = pending ? characterMap.get(pending.sourceId) : undefined;
  const pendingTarget = pending ? characterMap.get(pending.targetId) : undefined;

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onNodeClick={(_, node) => selectCharacter(node.id)}
        onEdgeClick={(_, edge) => selectRelation(edge.id)}
        onPaneClick={() => selectCharacter(null)}
        onNodeDragStart={() => captureHistory()}
        onConnect={handleConnect}
        onConnectEnd={handleConnectEnd}
        isValidConnection={isValidConnection}
        connectionMode={ConnectionMode.Loose}
        fitView
        fitViewOptions={{ padding: 0.16, maxZoom: 1.1 }}
        minZoom={0.15}
        maxZoom={2.5}
        deleteKeyCode={null}
        proOptions={{ hideAttribution: true }}
        connectionLineStyle={{ stroke: '#8e8e93', strokeWidth: 1.8, strokeDasharray: '5 4' }}
        connectionRadius={40}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.5} color="#d8d8df" />
        <Controls position="bottom-left" showInteractive={false} />
        {characters.length > 0 ? (
          <MiniMap
            position="bottom-right"
            pannable
            zoomable
            nodeColor={(node: Node) => {
              const data = node.data as CharacterNodeData;
              return data.tags?.[0]?.color ?? '#cbd5e1';
            }}
            maskColor="rgb(245 245 247 / 0.72)"
            style={{ width: 150, height: 100 }}
          />
        ) : null}
      </ReactFlow>

      {characters.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="pointer-events-auto flex max-w-sm flex-col items-center rounded-[18px] border border-dashed border-[#d6d6dc] bg-white/95 px-8 py-10 text-center shadow-[0_18px_40px_-24px_rgba(15,23,42,0.3)] backdrop-blur-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#f0f0f3] text-[#1d1d1f]">
              <Plus className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-[15px] font-semibold text-[#1d1d1f]">画布还是空的</h3>
            <p className="mt-1.5 text-[13px] leading-6 text-[#6b7280]">
              添加第一个人物，再从节点边缘的圆点拖到另一个节点即可建立关系。
            </p>
            <Button variant="primary" size="sm" className="mt-5" onClick={handleCreateFirst}>
              <Plus className="h-3.5 w-3.5" />
              添加人物
            </Button>
          </div>
        </div>
      ) : relations.length === 0 ? (
        <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full border border-[#e5e5ea] bg-white/90 px-3.5 py-1.5 text-[12px] text-[#5f6368] shadow-[0_2px_8px_-4px_rgba(15,23,42,0.2)] backdrop-blur-sm">
          从节点边缘的圆点拖到另一个节点，即可建立关系
        </div>
      ) : null}

      <RelationDialog
        open={Boolean(pending && pendingSource && pendingTarget)}
        sourceName={pendingSource?.name || '未命名'}
        targetName={pendingTarget?.name || '未命名'}
        onCancel={() => setPending(null)}
        onConfirm={({ label, direction, color, reverse }) => {
          if (!pending) return;
          addRelation({
            sourceId: reverse ? pending.targetId : pending.sourceId,
            targetId: reverse ? pending.sourceId : pending.targetId,
            sourceHandle: reverse ? pending.targetHandle : pending.sourceHandle,
            targetHandle: reverse ? pending.sourceHandle : pending.targetHandle,
            label,
            direction,
            color,
          });
          setPending(null);
        }}
      />
    </div>
  );
}
