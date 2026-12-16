import { useState } from 'react';

const ASIN_PATTERN = /^[A-Z0-9]{10}$/;

const EXAMPLES = [
  { asin: 'B00FLYWNYQ', label: 'Pressure cooker' },
  { asin: 'B07D998212', label: 'Internal SSD' },
  { asin: 'B08N5WRWNW', label: 'MacBook Pro' },
];

interface AsinFormProps {
  isLoading: boolean;
  onOptimize: (asin: string) => void;
  onViewHistory: (asin: string) => void;
}

export default function AsinForm({ isLoading, onOptimize, onViewHistory }: AsinFormProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  function changeValue(nextValue: string) {
    setValue(nextValue.toUpperCase());
    setError('');
  }

  function submit(action: (asin: string) => void) {
    const asin = value.trim();
    if (!ASIN_PATTERN.test(asin)) {
      setError('Enter exactly 10 letters and numbers. You can find the ASIN after /dp/ in the product URL.');
      return;
    }
    action(asin);
  }

  return (
    <form
      className="asin-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(onOptimize);
      }}
    >
      <label htmlFor="asin">Amazon ASIN</label>
      <div className="asin-form__controls">
        <input
          id="asin"
          value={value}
          onChange={(event) => changeValue(event.target.value)}
          placeholder="B00FLYWNYQ"
          autoComplete="off"
          spellCheck="false"
          disabled={isLoading}
          aria-invalid={Boolean(error)}
          aria-describedby="asin-help"
        />
        <button type="submit" className="button button--primary" disabled={isLoading}>
          Optimize listing
        </button>
        <button type="button" className="button" disabled={isLoading} onClick={() => submit(onViewHistory)}>
          View history
        </button>
      </div>
      <div id="asin-help" className="asin-form__help">
        {error ? (
          <p className="text-problem" role="alert">
            {error}
          </p>
        ) : (
          <>
            <span>Try an example:</span>
            {EXAMPLES.map(({ asin, label }) => (
              <button
                key={asin}
                type="button"
                className="chip"
                disabled={isLoading}
                onClick={() => changeValue(asin)}
              >
                {label}
              </button>
            ))}
          </>
        )}
      </div>
    </form>
  );
}
