import React from 'react';
import type { KnowledgeMap as MapData, MapNode, MasteryStatus } from '../../shared/types';
import { STAGE_LABEL, STATUS_META, pct } from '../lib/format';
import { useLanguage } from '../lib/language';
import { INTERFACE_NAMES } from '../lib/interface-text';
import { cn } from './ui';

const STAGES: MapNode['stage'][] = ['foundation', 'bridge', 'current', 'advanced'];

const NODE_W = 196;
const NODE_H = 62;
const COL_X = [16, 268, 520, 772];
const TOP = 44;
const ROW_GAP = 92;

const STATUS_STYLE: Record<MasteryStatus, { fill: string; stroke: string; text: string; badge: string }> = {
  strong: { fill: '#ecfdf5', stroke: '#10b981', text: '#065f46', badge: '#10b981' },
  practice: { fill: '#fffbeb', stroke: '#f59e0b', text: '#92400e', badge: '#f59e0b' },
  gap: { fill: '#fff1f4', stroke: '#f43f5e', text: '#9f1239', badge: '#f43f5e' },
  unassessed: { fill: '#f8fafc', stroke: '#cbd5e1', text: '#475569', badge: '#94a3b8' },
};

function wrap(name: string, max = 22): string[] {
  const words = name.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > max && line) {
      lines.push(line.trim());
      line = word;
    } else {
      line = `${line} ${word}`.trim();
    }
  }
  if (line) lines.push(line.trim());
  return lines.slice(0, 2);
}

export function KnowledgeMapGraph({
  data,
  selectedId,
  onSelect,
}: {
  data: MapData;
  selectedId?: string | null;
  onSelect?: (node: MapNode) => void;
}) {
  const language = useLanguage();
  const localName = (name: string) => (language === 'en' ? name : INTERFACE_NAMES[language]?.[name] ?? name);
  const select = onSelect ?? (() => undefined);
  const columns = STAGES.map((stage) => ({ stage, nodes: data.nodes.filter((n) => n.stage === stage) }));
  const maxRows = Math.max(...columns.map((column) => column.nodes.length), 1);
  const height = TOP + maxRows * ROW_GAP + 16;
  const width = 990;

  const position = new Map<string, { x: number; y: number }>();
  columns.forEach((column, columnIndex) => {
    column.nodes.forEach((node, rowIndex) => {
      position.set(node.conceptId, {
        x: COL_X[columnIndex],
        y: TOP + rowIndex * ROW_GAP + (maxRows - column.nodes.length) * (ROW_GAP / 2),
      });
    });
  });

  return (
    <div className="-mx-1 overflow-x-auto pb-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[820px]" style={{ width: '100%', height: 'auto' }} role="img" aria-label="Knowledge gap map">
        {columns.map((column, index) => (
          <g key={column.stage}>
            <text x={COL_X[index]} y={20} fontSize="11" fontWeight="700" fill="#6b6885" letterSpacing="0.08em">
              {STAGE_LABEL[column.stage].toUpperCase()}
            </text>
            <line x1={COL_X[index]} y1={28} x2={COL_X[index] + NODE_W} y2={28} stroke="#e8e5f4" strokeWidth="2" />
          </g>
        ))}

        {data.edges.map((edge) => {
          const from = position.get(edge.from);
          const to = position.get(edge.to);
          if (!from || !to) return null;
          const x1 = from.x + NODE_W;
          const y1 = from.y + NODE_H / 2;
          const x2 = to.x;
          const y2 = to.y + NODE_H / 2;
          const mid = (x1 + x2) / 2;
          const highlighted = selectedId === edge.from || selectedId === edge.to;
          return (
            <path
              key={`${edge.from}-${edge.to}`}
              d={`M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`}
              fill="none"
              stroke={highlighted ? '#7d5ffb' : '#ddd8f0'}
              strokeWidth={highlighted ? 2.4 : 1.6}
              strokeDasharray={highlighted ? undefined : '4 3'}
            />
          );
        })}

        {data.nodes.map((node) => {
          const point = position.get(node.conceptId);
          if (!point) return null;
          const style = STATUS_STYLE[node.status];
          const selected = selectedId === node.conceptId;
          const lines = wrap(localName(node.name));
          return (
            <g
              key={node.conceptId}
              transform={`translate(${point.x},${point.y})`}
              onClick={() => select(node)}
              tabIndex={0}
              role="button"
              aria-label={`${localName(node.name)}, ${STATUS_META[node.status].label}`}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  select(node);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <rect
                width={NODE_W}
                height={NODE_H}
                rx="14"
                fill={style.fill}
                stroke={selected ? '#6847f1' : style.stroke}
                strokeWidth={selected ? 3 : 1.6}
                className="transition-all hover:brightness-[0.99]"
              />
              <rect x="0" y="0" width="5" height={NODE_H} rx="2.5" fill={style.badge} />
              <text x="16" y={lines.length > 1 ? 26 : 31} fontSize="12.5" fontWeight="700" fill={style.text}>
                {lines[0]}
              </text>
              {lines[1] ? (
                <text x="16" y="42" fontSize="12.5" fontWeight="700" fill={style.text}>
                  {lines[1]}
                </text>
              ) : null}
              <text x="16" y="55" fontSize="10" fill="#6b6885">
                {node.status === 'unassessed'
                  ? 'Not yet assessed'
                  : node.masteryPercent !== null
                    ? `${node.masteryPercent}% from ${node.attempts} answers`
                    : `${node.attempts} answer${node.attempts === 1 ? '' : 's'} · limited evidence`}
                {node.status === 'gap' && node.gapConfidence ? ` · ${pct(node.gapConfidence * 100)} confidence` : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function MapLegend({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted', className)}>
      {(['strong', 'practice', 'gap', 'unassessed'] as MasteryStatus[]).map((status) => (
        <span key={status} className="inline-flex items-center gap-1.5">
          <span className={cn('h-2.5 w-2.5 rounded-full', STATUS_META[status].dot)} />
          {STATUS_META[status].label}
        </span>
      ))}
    </div>
  );
}
