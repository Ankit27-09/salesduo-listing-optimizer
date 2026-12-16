import { useState, type ReactNode } from 'react';
import type { Issue, OptimizationRun, ReviewedCopy } from '../types.ts';
import { formatDateTime, pluralize } from '../utils/format.ts';
import CopyButton from './CopyButton.tsx';
import TitleMeter from './TitleMeter.tsx';

const ORIGINAL = 'original';

interface Field {
  key: Issue['field'];
  label: string;
  /** Returns something falsy when the listing has no text for this field. */
  render: (copy: ReviewedCopy) => ReactNode;
  toText: (copy: ReviewedCopy) => string;
}

const FIELDS: Field[] = [
  {
    key: 'title',
    label: 'Title',
    render: (copy) => (
      <>
        <p className="copy-title">{copy.title}</p>
        <TitleMeter length={copy.title.length} />
      </>
    ),
    toText: (copy) => copy.title,
  },
  {
    key: 'bullets',
    label: 'Bullet points',
    render: ({ bullets }) =>
      bullets.length > 0 && (
        <ul className="copy-bullets">
          {bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      ),
    toText: ({ bullets }) => bullets.join('\n'),
  },
  {
    key: 'description',
    label: 'Description',
    render: ({ description }) => description && <p className="copy-description">{description}</p>,
    toText: ({ description }) => description,
  },
  {
    key: 'keywords',
    label: 'Suggested keywords',
    render: ({ keywords }) =>
      keywords && (
        <ul className="copy-keywords">
          {keywords.map((keyword) => (
            <li key={keyword}>{keyword}</li>
          ))}
        </ul>
      ),
    toText: ({ keywords = [] }) => keywords.join(', '),
  },
];

interface FieldCellProps {
  field: Field;
  copy: ReviewedCopy;
  columnLabel: string;
  emptyText?: string;
  canCopy?: boolean;
}

function FieldCell({ field, copy, columnLabel, emptyText, canCopy }: FieldCellProps) {
  const issues = copy.issues.filter((issue) => issue.field === field.key);

  return (
    <div className="comparison__cell">
      <p className="comparison__cell-label">{columnLabel}</p>
      {field.render(copy) || <p className="text-muted">{emptyText}</p>}
      {issues.length > 0 && (
        <ul className="issues" aria-label={`${field.label} issues`}>
          {issues.map(({ message }) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      {canCopy && <CopyButton text={field.toText(copy)} label={field.label.toLowerCase()} />}
    </div>
  );
}

function IssueCount({ count }: { count: number }) {
  return (
    <span className={`badge ${count ? 'badge--problem' : 'badge--good'}`}>
      {count ? pluralize(count, 'issue') : 'Passes all checks'}
    </span>
  );
}

/** Compares a run with the original listing or, to see how copy evolved, with any other run. */
export default function ComparisonView({ run, runs }: { run: OptimizationRun; runs: OptimizationRun[] }) {
  const [baselineId, setBaselineId] = useState(ORIGINAL);

  const runNumber = (item: OptimizationRun) => runs.length - runs.indexOf(item);
  const otherRuns = runs.filter((item) => item.id !== run.id);
  const baselineRun = otherRuns.find((item) => String(item.id) === baselineId);

  const baseline = baselineRun?.optimized ?? run.original;
  const baselineLabel = baselineRun ? `Run ${runNumber(baselineRun)}` : 'Original';

  return (
    <section className="comparison" aria-label="Listing comparison">
      <header className="comparison__row comparison__row--head">
        <div className="comparison__cell">
          <label htmlFor="baseline" className="visually-hidden">
            Compare with
          </label>
          <select id="baseline" value={baselineId} onChange={(event) => setBaselineId(event.target.value)}>
            <option value={ORIGINAL}>Original listing</option>
            {otherRuns.map((item) => (
              <option key={item.id} value={item.id}>
                Run {runNumber(item)}, {formatDateTime(item.createdAt)}
              </option>
            ))}
          </select>
          <IssueCount count={baseline.issues.length} />
        </div>
        <div className="comparison__cell">
          <h3>AI-optimized, run {runNumber(run)}</h3>
          <IssueCount count={run.optimized.issues.length} />
        </div>
      </header>

      {FIELDS.map((field) => (
        <section key={field.key} className="comparison__row" aria-labelledby={`field-${field.key}`}>
          <h4 id={`field-${field.key}`}>{field.label}</h4>
          <FieldCell
            field={field}
            copy={baseline}
            columnLabel={baselineLabel}
            emptyText={
              field.key === 'keywords'
                ? 'Amazon does not show a listing’s search terms publicly.'
                : 'Amazon shows none for this product.'
            }
          />
          <FieldCell field={field} copy={run.optimized} columnLabel="AI-optimized" canCopy />
        </section>
      ))}
    </section>
  );
}
