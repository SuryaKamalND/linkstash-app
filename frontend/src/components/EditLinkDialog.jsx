import { useState } from 'react';
import { updateLink } from '../api/linksApi';

export default function EditLinkDialog({ link, onClose, onSaved }) {
  // Controlled inputs, initialised from the link being edited
  const [note, setNote] = useState(link.note);
  const [tags, setTags] = useState(link.tags.join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (tagList.length > 10) {
      setError('Max 10 tags');
      return;
    }
    setSaving(true);
    setError('');
    try {
      onSaved(await updateLink(link._id, { note, tags: tagList }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form className="dialog card" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>Edit link</h2>
        <p className="muted small">{link.title || link.url}</p>

        <label>
          Note
          <textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          <span className="muted small">{note.length}/500</span>
        </label>
        <label>
          Tags (comma separated)
          <input type="text" value={tags} onChange={(e) => setTags(e.target.value)} />
        </label>

        {error && <p className="form-error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
