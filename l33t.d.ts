export type Theme = 'blue' | 'cobalt' | 'ice';
export interface PaletteItem { title: string; detail?: string; keywords?: string; select: () => void }
export interface PaletteOptions { canOpen?: () => boolean; placeholder?: string; empty?: string }
export interface Palette { open(): void; close(): void; toggle(): void; readonly isOpen: boolean }
export interface Look {
  theme: Theme;
  motion: boolean;
  onChange(listener: (look: Look) => void): () => void;
}

export function $<T extends Element = HTMLElement>(selector: string, scope?: ParentNode): T;
export function setText(node: Node, text: string): void;
export function escape(value: unknown): string;
export const prefs: { get(key: string): string | null; set(key: string, value: string): void };
export const themes: readonly Theme[];
export const look: Look;
export function token(name: string): string;
export function toast(message: string, seconds?: number): void;
export function copy(text: string, message?: string): Promise<void>;
export function step(key: string, at: number, count: number): number;
export function tabs(list: Element, onChange?: (id: string) => void): { show(id: string, focus?: boolean): void };
export function matches(text: string, query: string): boolean;
export function palette(items: readonly PaletteItem[], options?: PaletteOptions): Palette;
export function showValues(scope?: ParentNode): void;
export function openSheet(sheet: Element, open?: boolean): void;
export function start(): void;
