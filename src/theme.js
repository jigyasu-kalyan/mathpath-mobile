export const COLORS = {
  bg: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2FF',
  primary: '#3B5BDB',
  primaryDark: '#2B44B8',
  primaryLight: '#EDF2FF',
  accent: '#0CA678',
  accentLight: '#E6FCF5',
  warning: '#F08C00',
  warningLight: '#FFF9DB',
  danger: '#E03131',
  dangerLight: '#FFF5F5',
  text: '#1A1F36',
  textSecondary: '#525F7F',
  textMuted: '#8898AA',
  border: '#E3E8EE',
  shadow: '#0F172A',
};

export const RESOURCE_TYPES = {
  video: { label: 'Video Lecture', color: '#E03131', bg: '#FFF5F5', icon: 'play-circle' },
  article: { label: 'Article', color: '#1971C2', bg: '#E7F5FF', icon: 'book-open' },
  game: { label: 'Interactive Game', color: '#9C36B5', bg: '#F8F0FC', icon: 'game-controller' },
  simulation: { label: 'Visual Simulation', color: '#0CA678', bg: '#E6FCF5', icon: 'analytics' },
  problem: { label: 'Thought Problem', color: '#E8590C', bg: '#FFF4E6', icon: 'bulb' },
  application: { label: 'Practical App', color: '#3B5BDB', bg: '#EDF2FF', icon: 'rocket' },
};

export const LEVELS = [
  { id: 'beginner', label: 'Beginner', subtitle: 'Build intuition from scratch' },
  { id: 'intermediate', label: 'Intermediate', subtitle: 'Connect concepts & solve problems' },
  { id: 'explorer', label: 'Deep Explorer', subtitle: 'Proofs, theory & real-world modeling' },
];

export const GOALS = [
  { id: 'intuition', label: 'Visual Intuition', subtitle: 'Animations, games & big ideas' },
  { id: 'problems', label: 'Problem Solving', subtitle: 'Puzzles, proofs & olympiad-style thinking' },
  { id: 'applications', label: 'CS, AI & Engineering', subtitle: 'ML, graphics, cryptography & data' },
];
