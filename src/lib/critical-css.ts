// Keep critical CSS deliberately small, static and free of runtime dependencies.
// Input is trusted, repository-owned CSS; avoid quoted semicolons or newlines.
export function compactCriticalCss(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};])\s*/g, '$1').replace(/;}/g, '}').trim();
}
