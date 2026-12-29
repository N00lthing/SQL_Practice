import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Link } from '../ui/ui';
import { slide } from './router';

export type NavSection = 'home' | 'path' | 'review' | 'reference' | 'settings';

export type TopNavProps = {
  active: NavSection;
  due: number;
};

export function TopNav({ active, due }: TopNavProps) {
  const linkCls = (id: NavSection, extra?: string) =>
    ['nav-link', active === id ? 'nav-link-on' : '', extra ?? ''].filter(Boolean).join(' ');
  const header = useRef<HTMLElement>(null);
  const last = useRef<DOMRect>(undefined);

  // риска переїжджає з попереднього пункту під новий
  useLayoutEffect(() => {
    const link = header.current!.querySelector('.nav-link-on')!;
    const was = last.current, now = link.getBoundingClientRect();
    last.current = now;
    if (was) slide(link, { transform: `translateX(${was.x - now.x}px) scaleX(${was.width / now.width})` }, '::after');
  }, [active]);

  return (
    <header className="top-header" ref={header}>
      <nav className="top-nav" aria-label="Головне меню">
        <a href="#/" className="nav-brand">
          Дата-тренажер
        </a>
        <div className="nav-links">
          <a
            href="#/"
            className={linkCls('home')}
            aria-current={active === 'home' ? 'page' : undefined}
          >
            Головна
          </a>
          <a
            href="#/shliakh"
            className={linkCls('path')}
            aria-current={active === 'path' ? 'page' : undefined}
          >
            Шлях
          </a>
          <a
            href="#/povtorennia"
            className={linkCls('review')}
            aria-current={active === 'review' ? 'page' : undefined}
            aria-label={due > 0 ? `Повторення, чекають завдання: ${due}` : undefined}
          >
            <span>Повторення</span>
            {due > 0 && <span className="nav-due">{due}</span>}
          </a>
          <a
            href="#/dovidnyk"
            className={linkCls('reference')}
            aria-current={active === 'reference' ? 'page' : undefined}
          >
            Довідник
          </a>
        </div>
        <a
          href="#/dani"
          className={linkCls('settings', 'nav-right')}
          aria-current={active === 'settings' ? 'page' : undefined}
        >
          Налаштування і дані
        </a>
      </nav>
    </header>
  );
}

export type SectionItem = {
  id: string;
  name: string;
  done?: number;
  total?: number;
};

export type SectionBarProps = {
  active: string;
  items: SectionItem[];
};

export function SectionBar({ active, items }: SectionBarProps) {
  return (
    <div className="section-bar">
      <nav className="section-bar-inner" aria-label="Розділи">
        {items.map((item) => {
          const isActive = item.id === active;
          return (
            <a
              key={item.id}
              href={`#/${item.id}`}
              className={isActive ? 'section-item section-item-on' : 'section-item'}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="section-name">{item.name}</span>
              {item.total !== undefined && (
                <span className="section-count">
                  {item.done ?? 0} з {item.total}
                </span>
              )}
            </a>
          );
        })}
      </nav>
    </div>
  );
}

export type PageProps = {
  title: string;
  sub?: string;
  crumb?: { href: string; text: string };
  action?: ComponentChildren;
  children?: ComponentChildren;
};

export function Page({ title, sub, crumb, action, children }: PageProps) {
  return (
    <main className="page">
      <div className="page-hero">
        <div className="page-hero-main">
          {crumb && (
            <div className="page-crumb">
              <Link href={crumb.href}>{crumb.text}</Link>
            </div>
          )}
          <h1 className="page-title">{title}</h1>
          {sub && <p className="page-sub">{sub}</p>}
        </div>
        {action !== undefined && <div className="page-action">{action}</div>}
      </div>
      {children}
    </main>
  );
}
