import type { ReactNode } from 'react';

interface StatusPanelProps {
  tone?: 'neutral' | 'loading' | 'problem';
  title: string;
  children: ReactNode;
  action?: { label: string; onClick: () => void };
}

/** One look for every non-result state: idle, loading, empty and error. */
export default function StatusPanel({ tone = 'neutral', title, children, action }: StatusPanelProps) {
  return (
    <section
      className={`status-panel status-panel--${tone}`}
      role={tone === 'problem' ? 'alert' : 'status'}
      aria-busy={tone === 'loading'}
    >
      {tone === 'loading' && <span className="spinner" aria-hidden="true" />}
      <h2>{title}</h2>
      <p>{children}</p>
      {action && (
        <button type="button" className="button" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </section>
  );
}
