import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

function decodePart(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

function parseHash(hash: string): string[] {
  const clean = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  if (!clean) return [];
  return clean.split('/').filter(Boolean).map(decodePart);
}

export function go(path: string): void {
  const normalized = path.replace(/^#?\/?/, '');
  window.location.hash = normalized ? `#/${normalized}` : '#/';
}

// порядок, у якому пункти стоять у меню та в рядку розділів
const ORDER = ['', 'shliakh', 'povtorennia', 'dovidnyk', 'dani', 'sql', 'python', 'git'];

/** Куди рухається екран: 1 вперед або глибше, -1 назад, 0 той самий рівень і місце. */
export function way([a = '', b = '']: string[], [c = '', d = '']: string[]): number {
  const depth = (x: string, y: string) =>
    ['zaniattia', 'perevirka', 'start'].includes(x) || (x === 'povtorennia' && y) ? 3 : y ? 2 : ORDER.indexOf(x) > 4 ? 1 : 0;
  return Math.sign(depth(c, d) - depth(a, b) || ORDER.indexOf(c) - ORDER.indexOf(a) || d.localeCompare(b));
}

/** Короткий рух елемента на своє місце. Натискання й клавіші він не затримує. */
export function slide(el: Element | null, from: Keyframe, pseudoElement?: string): void {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el?.animate([still ? { ...from, transform: 'none' } : from, {}], { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement });
}

export function useRoute(): string[] {
  const [route, setRoute] = useState<string[]>(() => parseHash(window.location.hash));
  const shown = useRef(route);
  const hadBar = useRef(false);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useLayoutEffect(() => {
    const bar = document.querySelector('.section-bar'), newBar = bar && !hadBar.current;
    hadBar.current = !!bar;
    if (shown.current === route) return; // перше відкриття без руху
    if (newBar) slide(bar, { opacity: 0 });
    window.scrollTo(0, 0);
    slide(document.querySelector('.page, .lesson-body'), { opacity: 0, transform: `translateX(${16 * way(shown.current, route)}px)` });
    shown.current = route;
  }, [route]);

  return route;
}
