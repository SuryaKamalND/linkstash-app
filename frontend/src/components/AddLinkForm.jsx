// CONCEPT: Form handling — controlled inputs
import { useState } from 'react';
import { createLink } from '../api/linksApi';

const EMPTY = { url: '', tags: '', note: '' };

export default function AddLinkForm({ onAdded, onOpenImport }) {
  // React state is the single source of truth for every input's value.
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // One handler for all inputs: the input's `name` decides which field changes.
  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser's full-page form submit

    // Quick client-side checks (the server validates again; that's the real guard)
    if (!/^https?:\/\/\S+/i.test(form.url.trim())) {
      setFormError('Enter a full URL starting with http:// or https://');
      return;
    }
    const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (tags.length > 10) {
      setFormError('Max 10 tags');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const link = await createLink({ url: form.url.trim(), tags, note: form.note });
      onAdded(link);
      setForm(EMPTY); // clearing works because the inputs are controlled
    } catch (err) {
      setFormError(err.message); // e.g. "Link already saved"
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card add-form" onSubmit={handleSubmit}>
      <div className="add-row">
        <input
          name="url"
          type="text"
          placeholder="Paste a link… https://"
          value={form.url}
          onChange={handleChange}
          autoFocus
        />
        <button type="submit" className="primary" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save'}
        </button>
      </div>
      <div className="add-row">
        <input name="tags" type="text" placeholder="Tags, comma separated (react, exam)" value={form.tags} onChange={handleChange} />
        <input name="note" type="text" placeholder="Note (optional)" maxLength={500} value={form.note} onChange={handleChange} />
      </div>
      <div className="add-footer">
        {formError ? <span className="form-error">{formError}</span> : <span className="muted">Title and thumbnail are fetched automatically.</span>}
        <button type="button" className="link-button" onClick={onOpenImport}>Bulk import</button>
      </div>
    </form>
  );
}
