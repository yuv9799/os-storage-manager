// Tab Type Configuration Matrix
export const TAB_TYPES = {
  ARTICLE: {
    id: 'article',
    label: 'Article / Text Document',
    color: '#7dd3fc',
    fillColor: 'rgba(125, 211, 252, 0.6)',
    strokeColor: '#38bdf8',
    density: 0.001,
    restitution: 0.6,
    friction: 0.1,
    shape: 'rectangle',
    width: 60,
    height: 25,
    mass: 1,
    icon: '📄',
  },
  YOUTUBE: {
    id: 'youtube',
    label: 'YouTube / Video Streaming',
    color: '#f87171',
    fillColor: 'rgba(248, 113, 113, 0.6)',
    strokeColor: '#ef4444',
    density: 0.005,
    restitution: 0.8,
    friction: 0.05,
    shape: 'circle',
    radius: 28,
    mass: 5,
    icon: '🎬',
  },
  COURSE: {
    id: 'course',
    label: 'Unfinished Online Course',
    color: '#a78bfa',
    fillColor: 'rgba(167, 139, 250, 0.6)',
    strokeColor: '#8b5cf6',
    density: 0.02,
    restitution: 0.1,
    friction: 0.8,
    shape: 'rectangle',
    width: 80,
    height: 40,
    mass: 20,
    icon: '📚',
  },
  SOCIAL: {
    id: 'social',
    label: 'Social Media / Infinite Scroll',
    color: '#4ade80',
    fillColor: 'rgba(74, 222, 128, 0.6)',
    strokeColor: '#22c55e',
    density: 0.002,
    restitution: 0.5,
    friction: 0.2,
    shape: 'rectangle',
    width: 90,
    height: 20,
    mass: 3,
    icon: '📱',
  },
};

export const TAB_TYPE_ORDER = ['article', 'youtube', 'course', 'social'];

export function getTabType(id) {
  return TAB_TYPES[id.toUpperCase()] || TAB_TYPES.ARTICLE;
}