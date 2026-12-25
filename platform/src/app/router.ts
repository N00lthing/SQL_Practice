import { useEffect, useState } from 'preact/hooks';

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

export function useRoute(): string[] {
  const [route, setRoute] = useState<string[]>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return route;
}
