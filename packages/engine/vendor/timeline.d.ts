// Hand-written types for the vendored module. The storyboard is user-authored
// JSON, so it is typed loosely here and checked at run time by the functions below.

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Storyboard = Record<string, any>;
export type Timeline = Record<string, any>;

/** What a storyboard may reference in one theme. */
export interface LibrarySets {
  pieces: Set<string>;
  captions: Set<string>;
  effects: Set<string>;
  transitions: Set<string>;
}

export const STATUSES: string[];
export const DEFAULT_THEME: string;
export const DEFAULT_FORMAT: { width: number; height: number; fps: number };
export const LAYOUT_PRESETS: Record<string, any>;
export const VISUAL_REGION: { x: number; y: number; width: number; height: number };

export function describe(candidate: any): string;
export function pickOf(shot: any): number;
export function soundCues(storyboard: Storyboard, duration: number, cutTimes?: number[]): any[];
export function buildTimeline(storyboard: Storyboard, cut?: 'all' | 'usable', voice?: any, viewing?: any): Timeline;
export function buildFootageTimeline(storyboard: Storyboard, words?: any[], faces?: any): Timeline;
export function checkStoryboard(
  storyboard: Storyboard,
  library: LibrarySets,
  sfx?: Set<string> | null,
  libraryOf?: ((theme: string) => LibrarySets) | null,
): string[];
export function checkFootageStoryboard(
  storyboard: Storyboard,
  library: LibrarySets,
  libraryOf?: (theme: string) => LibrarySets,
  sfx?: Set<string> | null,
): string[];
export function projectStats(storyboard: Storyboard, edl?: any): Record<string, any>;
export function effectPlan(timeline: Timeline, scale?: number): any[];
export function transitionPlan(timeline: Timeline): any[];
export function authoredEvents(storyboard: Storyboard, edl?: any, merge?: number): number[];
export function voiceProvider(storyboard: Storyboard, voice: any, settings: any): string | undefined;
/** The clip's windows the combiner draws at time t, or null where the clip simply fills the frame at its own size. */
export function windowsAt(storyboard: Storyboard, track: any, t: number, format?: { width: number; height: number; fps?: number }): {
  backdrop: string;
  full: boolean;
  panes: { x: number; y: number; width: number; height: number; m: number[]; [key: string]: any }[];
} | null;
