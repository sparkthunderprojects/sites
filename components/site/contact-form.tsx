'use client';

import { useState } from 'react';

export function ContactForm({
  siteId,
  pageSlug,
  buttonLabel,
  successMessage,
  preview,
}: {
  siteId: string;
  pageSlug: string;
  buttonLabel: string;
  successMessage: string;
  preview: boolean;
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (preview) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    setState('sending');
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          siteId,
          page: pageSlug,
          hp: String(fd.get('website') ?? ''),
          fields: {
            name: String(fd.get('name') ?? ''),
            email: String(fd.get('email') ?? ''),
            message: String(fd.get('message') ?? ''),
          },
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || 'Something went wrong. Please try again.');
      }
      form.reset();
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setState('error');
    }
  }

  if (state === 'done') {
    return (
      <div className="sp-form">
        <p className="sp-form-msg" role="status">
          {successMessage}
        </p>
      </div>
    );
  }

  return (
    <form className="sp-form" onSubmit={onSubmit}>
      <label>
        Name
        <input name="name" required maxLength={120} autoComplete="name" />
      </label>
      <label>
        Email
        <input name="email" type="email" required maxLength={200} autoComplete="email" />
      </label>
      <label>
        Message
        <textarea name="message" required maxLength={4000} />
      </label>
      <input className="sp-hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {state === 'error' ? (
        <p className="sp-form-msg" data-error="true" role="alert">
          {error}
        </p>
      ) : null}
      <button className="sp-btn" type="submit" disabled={state === 'sending'}>
        {state === 'sending' ? 'Sending…' : buttonLabel}
      </button>
      {preview ? <p style={{ fontSize: 13, opacity: 0.6 }}>Form is disabled in the editor preview.</p> : null}
    </form>
  );
}
