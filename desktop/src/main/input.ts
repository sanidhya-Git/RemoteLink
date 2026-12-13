// Input injection wrapper for the host process.
// Dynamically loads robotjs, which must be compiled against Electron's Node ABI via electron-rebuild.
// If robotjs is unavailable the functions are no-ops — video streaming still works.

type Robot = {
  moveMouse(x: number, y: number): void
  mouseClick(button?: string, double?: boolean): void
  mouseToggle(down: string, button?: string): void
  keyTap(key: string, modifier?: string | string[]): void
  keyToggle(key: string, down: string, modifier?: string | string[]): void
  scrollMouse(x: number, y: number): void
}

let robot: Robot | null = null

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  robot = require('robotjs') as Robot
  console.log('[input] robotjs loaded — input injection enabled')
} catch {
  console.warn('[input] robotjs unavailable — run: npx electron-rebuild -f -w robotjs')
}

export function mouseMove(x: number, y: number): void {
  robot?.moveMouse(x, y)
}

export function mouseDown(button = 'left'): void {
  robot?.mouseToggle('down', button)
}

export function mouseUp(button = 'left'): void {
  robot?.mouseToggle('up', button)
}

export function mouseClick(button = 'left'): void {
  robot?.mouseClick(button)
}

export function keyTap(key: string, modifiers?: string[]): void {
  robot?.keyTap(key, modifiers)
}

export function keyDown(key: string): void {
  robot?.keyToggle(key, 'down')
}

export function keyUp(key: string): void {
  robot?.keyToggle(key, 'up')
}

export function scrollMouse(x: number, y: number): void {
  robot?.scrollMouse(x, y)
}
