import type { Storyboard, Timeline } from './timeline.js';

export interface Section {
  id: string;
  title: string;
  job: string;
  shots?: string[];
  start: number;
  end: number;
  derived: boolean;
}

export function secs(t: number): string;
export function checkSections(storyboard: Storyboard): string[];
export function sectionsOf(storyboard: Storyboard, options?: { words?: unknown[]; timeline?: Timeline | null }): Section[];
export interface Lane {
  id: string;
  label: string;
  items: { start: number; end: number; label: string; detail?: string; at?: number; point?: boolean; hidden?: boolean }[];
}
export function lanesOf(storyboard: Storyboard, timeline: Timeline): Lane[];
export function sectionAt(sections: Section[], t: number): Section | undefined;
export function touching(sections: Section[], start: number, end: number): Section[];
