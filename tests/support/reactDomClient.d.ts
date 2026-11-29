declare module 'react-dom/client' {
  export type Root = { render(node: unknown): void; unmount(): void };
  export function createRoot(container: Element): Root;
}
