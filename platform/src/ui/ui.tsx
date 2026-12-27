import type { ButtonHTMLAttributes, ComponentChildren } from 'preact';

export type Metal = 'bronze' | 'silver' | 'gold';

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'class' | 'className'> & {
  kind?: 'main' | 'line' | 'danger';
  full?: boolean;
  href?: string;
};

export function Button({ kind = 'main', full, href, children, ...rest }: ButtonProps) {
  const cls = `btn btn-${kind}${full ? ' btn-full' : ''}`;
  if (href) return <a href={href} className={cls}>{children}</a>;
  return <button type="button" className={cls} {...rest}>{children}</button>;
}

export type LinkProps = {
  href?: string;
  onClick?: (e: MouseEvent) => void;
  children: ComponentChildren;
  className?: string;
};

export function Link({ href, onClick, children, className }: LinkProps) {
  const cls = className ? `link ${className}` : 'link';
  if (href) {
    return (
      <a href={href} className={cls} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick}>
      {children}
    </button>
  );
}

export type CardProps = {
  hot?: boolean;
  children: ComponentChildren;
  class?: string;
};

export function Card({ hot, children, class: cls }: CardProps) {
  const classes = ['card', hot ? 'card-hot' : '', cls ?? ''].filter(Boolean).join(' ');
  return <div className={classes}>{children}</div>;
}

export type PlateProps = {
  metal?: Metal;
  poured?: boolean;
  title?: ComponentChildren;
  children?: ComponentChildren;
};

export function Plate({ metal = 'bronze', poured, title, children }: PlateProps) {
  return (
    <div className={`plate plate-${metal}${poured ? ' poured' : ''}`}>
      {title && <h1 className="plate-title">{title}</h1>}
      {children !== undefined && <div className="plate-body">{children}</div>}
    </div>
  );
}

export type IngotState = 'none' | 'learning' | 'bronze' | 'silver' | 'gold' | 'soon';

export type IngotProps = {
  state: IngotState;
  poured?: boolean;
  w?: number;
  h?: number;
};

export function Ingot({ state, poured, w = 36, h = 44 }: IngotProps) {
  return (
    <span
      className={`ingot ingot-${state}${poured ? ' poured' : ''}`}
      style={{ width: `${w}px`, height: `${h}px` }}
      aria-hidden="true"
    />
  );
}

export type StepsProps = {
  label?: string;
  total: number;
  current: number;
  metal?: Metal;
};

export function Steps({ label, total, current, metal = 'bronze' }: StepsProps) {
  const items = Array.from({ length: total }, (_, i) => {
    const n = i + 1;
    if (n < current) return `step step-done-${metal}`;
    if (n === current) return 'step step-now';
    return 'step';
  });
  return (
    <div
      className="steps"
      role="progressbar"
      aria-valuenow={Math.min(current, total)}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-label={label ?? `Завдання ${current} з ${total}`}
    >
      {items.map((cls, i) => (
        <span key={i} className={cls} />
      ))}
    </div>
  );
}

export type DataTableProps = {
  columns: string[];
  rows: (string | null)[][];
  bad?: boolean[][];
  tone?: 'fix' | 'ok';
  caption?: string;
};

export function DataTable({ columns, rows, bad, tone = 'fix', caption }: DataTableProps) {
  // числа й дати праворуч, текст ліворуч
  const text = columns.map((_, c) => rows.some((r) => r[c] !== null && !/^-?[\d.:\- ]+$/.test(r[c]!)));
  return (
    <div className="table-wrap">
      <table className="data-table">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={i} scope="col" className={text[i] ? 'cell-text' : undefined}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => {
                const isBad = bad?.[r]?.[c] === true;
                const cls = [
                  cell === null ? 'cell-null' : '',
                  text[c] ? 'cell-text' : '',
                  isBad ? `cell-bad-${tone}` : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <td key={c} className={cls || undefined}>
                    {cell === null ? 'NULL' : cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type AnswerProps = {
  tone: 'ok' | 'fix' | 'plain';
  title: string;
  children?: ComponentChildren;
};

export function Answer({ tone, title, children }: AnswerProps) {
  const mark = tone === 'ok' ? '✓' : tone === 'fix' ? '✕' : null;
  return (
    <div className={`answer answer-${tone}`} role="status">
      <div className="answer-head">
        {mark && (
          <span className="answer-mark" aria-hidden="true">
            {mark}
          </span>
        )}
        <h2 className="answer-title">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export type TagProps = {
  kind: 'ok' | 'fix' | 'wait' | 'back';
  children: ComponentChildren;
};

const TAG_MARKS: Record<TagProps['kind'], string> = {
  ok: '✓',
  fix: '✕',
  wait: '○',
  back: '↻',
};

export function Tag({ kind, children }: TagProps) {
  return (
    <span className={`tag tag-${kind}`}>
      <span className="tag-mark" aria-hidden="true">
        {TAG_MARKS[kind]}
      </span>
      <span>{children}</span>
    </span>
  );
}

export type ChipsProps = {
  items: string[];
  value: number;
  onChange: (i: number) => void;
};

export function Chips({ items, value, onChange }: ChipsProps) {
  return (
    <div className="chips" role="group">
      {items.map((label, i) => {
        const selected = i === value;
        return (
          <button
            key={i}
            type="button"
            className={selected ? 'chip chip-on' : 'chip'}
            aria-pressed={selected}
            onClick={() => onChange(i)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export type BlockProps = {
  title: string;
  children: ComponentChildren;
};

export function Block({ title, children }: BlockProps) {
  return (
    <section className="block">
      <h2 className="block-title">{title}</h2>
      {children}
    </section>
  );
}

export type ListProps = {
  items: string[];
};

export function List({ items }: ListProps) {
  return (
    <ul className="list">
      {items.map((item, i) => (
        <li key={i}>
          <span className="list-mark" aria-hidden="true">
            –
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
