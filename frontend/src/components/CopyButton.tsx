import { useState } from 'react';

const RESET_DELAY_MS = 1800;

interface CopyButtonProps {
  text: string;
  label: string;
}

export default function CopyButton({ text, label }: CopyButtonProps) {
  const [status, setStatus] = useState('Copy');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied');
    } catch {
      setStatus('Copy failed');
    }
    setTimeout(() => setStatus('Copy'), RESET_DELAY_MS);
  }

  return (
    <button type="button" className="link-button" onClick={copy} aria-label={`${status} ${label}`}>
      {status}
    </button>
  );
}
