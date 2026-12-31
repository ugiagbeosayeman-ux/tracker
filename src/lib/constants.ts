import { CoverKey, GoalCategory, PaletteId } from '../types';

export const COVER_IMAGES: Record<CoverKey, string> = {
  hearts: '/src/assets/images/folder_pink_hearts_1798719040849.jpg',
  burgundy: '/src/assets/images/folder_burgundy_leather_1798719041049.jpg',
  leopard: '/src/assets/images/folder_leopard_cream_1798719041955.jpg',
  zebra: '/src/assets/images/folder_zebra_editorial_1798719042380.jpg',
  polka: '/src/assets/images/folder_rose_polka_1798719041806.jpg',
  floral: '/src/assets/images/folder_floral_blush_1798719042215.jpg',
};

export const COVER_FALLBACK_BG: Record<CoverKey, string> = {
  hearts: 'linear-gradient(135deg, #f3dce2 0%, #e7c2cc 100%)',
  burgundy: 'linear-gradient(135deg, #6e233b 0%, #441222 100%)',
  leopard: 'linear-gradient(135deg, #dfd2c3 0%, #baa38c 100%)',
  zebra: 'linear-gradient(135deg, #f2ede6 0%, #d9cfc2 100%)',
  polka: 'linear-gradient(135deg, #ead8d9 0%, #d7bac0 100%)',
  floral: 'linear-gradient(135deg, #f4ece7 0%, #e6d6d2 100%)',
};

export const CATEGORY_COVER: Record<GoalCategory, CoverKey> = {
  Career: 'burgundy',
  Academics: 'zebra',
  Finances: 'leopard',
  Health: 'hearts',
  Personal: 'floral',
  Creative: 'polka',
};

export const PALETTE_OPTIONS: Array<{
  id: PaletteId;
  name: string;
  subtitle: string;
  swatches: [string, string, string, string];
}> = [
  {
    id: 'burgundy-blush',
    name: 'Burgundy & Blush',
    subtitle: 'Signature wine ink on soft cream paper',
    swatches: ['#6e233b', '#f3dde4', '#faf6f4', '#2c191f'],
  },
  {
    id: 'rosewater-espresso',
    name: 'Rosewater & Espresso',
    subtitle: 'Dusty petal rose with warm cocoa depth',
    swatches: ['#9e425b', '#f9e3e9', '#fdf8f6', '#341d21'],
  },
  {
    id: 'plum-champagne',
    name: 'Plum & Champagne',
    subtitle: 'Muted velvet plum on silk ivory',
    swatches: ['#522943', '#ece0e8', '#f9f6f2', '#261822'],
  },
  {
    id: 'cherry-cream',
    name: 'Cherry & Cream',
    subtitle: 'Crisp crimson berry with airy linen',
    swatches: ['#8b1e3f', '#f8dde5', '#fcf7f5', '#2b151c'],
  },
];

export const GOAL_CATEGORIES: GoalCategory[] = [
  'Career',
  'Academics',
  'Finances',
  'Health',
  'Personal',
  'Creative',
];

export const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Housing & Bills',
  'Transport',
  'Academics & Books',
  'Self-care & Beauty',
  'Shopping',
  'Subscriptions',
  'Health',
  'Savings',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Allowance',
  'Salary',
  'Freelance',
  'Scholarship',
  'Gift',
  'Side Project',
  'Other',
];

export const THROW_OFF_OPTIONS = [
  'Low energy & burnout',
  'Phone scrolling & distractions',
  'Busy exam or school weeks',
  'Overcommitting my schedule',
  'Perfectionism & procrastinating',
  'Unclear next steps',
  'Unexpected expenses',
  'Inconsistent sleep routine',
];

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(dateStr?: string): string {
  const base = dateStr || getTodayKey();
  return base.slice(0, 7);
}

export function getWeekKey(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getNextWeekKey(currentWeekKey: string): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(currentWeekKey);
  if (!match) return getWeekKey();
  const year = Number(match[1]);
  const week = Number(match[2]);
  if (week >= 52) {
    return `${year + 1}-W01`;
  }
  return `${year}-W${String(week + 1).padStart(2, '0')}`;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatLongDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return 'No date';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatCurrency(amount: number, symbol = '$'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMinutes(mins: number): string {
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function gradeToGpa(percent: number): number {
  if (percent >= 93) return 4.0;
  if (percent >= 90) return 3.7;
  if (percent >= 87) return 3.3;
  if (percent >= 83) return 3.0;
  if (percent >= 80) return 2.7;
  if (percent >= 77) return 2.3;
  if (percent >= 73) return 2.0;
  if (percent >= 70) return 1.7;
  if (percent >= 67) return 1.3;
  if (percent >= 60) return 1.0;
  return 0.0;
}

export function clampStr(str: string, maxLen: number): string {
  return (str || '').trim().slice(0, maxLen);
}

export function clampNum(val: number, minVal: number, maxVal: number, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(maxVal, Math.max(minVal, n));
}

export function formatBrandName(name?: string | null): string {
  const first = (name || '').trim().split(/\s+/)[0];
  if (!first) return 'Personal Tracker 2027';
  const possessive = /s$/i.test(first) ? `${first}’` : `${first}’s`;
  return `${possessive} 2027`;
}

