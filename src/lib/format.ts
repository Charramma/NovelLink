export function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  if (diff < 60 * 1000) return '刚刚';
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / (60 * 1000))} 分钟前`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / (60 * 60 * 1000))} 小时前`;
  if (diff < 7 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / (24 * 60 * 60 * 1000))} 天前`;

  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').trim() || 'NovelLink';
}

const AVATAR_COLORS = [
  'bg-[#1d1d1f]',
  'bg-[#2c2c2e]',
  'bg-[#3a3a3c]',
  'bg-[#48484a]',
  'bg-[#52525b]',
  'bg-[#5f6368]',
  'bg-[#4b5563]',
  'bg-[#374151]',
];

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function avatarColorClass(name: string): string {
  return AVATAR_COLORS[hashString(name) % AVATAR_COLORS.length];
}

export function initialOf(name: string): string {
  return name.trim().slice(0, 1) || '?';
}

export const TAG_COLORS = [
  '#1d1d1f',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
];

export const RELATION_COLORS = [
  '#64748b',
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
];

export const CHARACTER_BORDER_COLORS = [
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#0ea5e9',
  '#4f46e5',
  '#ec4899',
  '#8b5cf6',
  '#64748b',
];
