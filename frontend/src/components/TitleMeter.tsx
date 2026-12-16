const TITLE_LIMIT = 75;

/** Shows how a title measures against Amazon's cap; anything past the mark gets cut or rewritten. */
export default function TitleMeter({ length }: { length: number }) {
  const scale = Math.max(length, TITLE_LIMIT);
  const within = Math.min(length, TITLE_LIMIT);
  const over = length - within;

  return (
    <div className="title-meter">
      <div className="title-meter__track" aria-hidden="true">
        <span className="title-meter__within" style={{ width: `${(within / scale) * 100}%` }} />
        <span className="title-meter__over" style={{ width: `${(over / scale) * 100}%` }} />
      </div>
      <p className={over ? 'text-problem' : 'text-muted'}>
        {length} of {TITLE_LIMIT} characters
      </p>
    </div>
  );
}
