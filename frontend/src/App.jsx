// CONCEPT: State management with useState
import { useCallback, useEffect, useState } from 'react';
import * as api from './api/linksApi';
import AddLinkForm from './components/AddLinkForm';
import FilterBar from './components/FilterBar';
import LinkList from './components/LinkList';
import EditLinkDialog from './components/EditLinkDialog';
import ImportDialog from './components/ImportDialog';

const DEFAULT_FILTERS = { search: '', tag: '', unread: false, favorite: false, sort: 'newest' };

export default function App() {
  const [links, setLinks] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // the link being edited, or null
  const [showImport, setShowImport] = useState(false);

  // Stable function (useCallback) so the debounced search in FilterBar keeps working.
  // Functional update: the new filters are built from the PREVIOUS filters.
  const updateFilters = useCallback((patch) => setFilters((prev) => ({ ...prev, ...patch })), []);

  const loadLinks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getLinks(filters);
      setLinks(data.links);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false); // always runs, success or failure
    }
  }, [filters]);

  const loadTags = useCallback(async () => {
    try {
      setTags(await api.getTags());
    } catch {
      /* tag list is optional; ignore */
    }
  }, []);

  // Reload whenever the filters change.
  useEffect(() => {
    loadLinks();
  }, [loadLinks]);

  useEffect(() => {
    loadTags();
  }, [loadTags]);

  // While any preview is still "pending" (bulk import), refresh every 2.5 s.
  const hasPending = links.some((l) => l.previewStatus === 'pending');
  useEffect(() => {
    if (!hasPending) return undefined;
    const timer = setTimeout(loadLinks, 2500);
    return () => clearTimeout(timer);
  }, [hasPending, links, loadLinks]);

  function handleAdded(link) {
    // Never mutate state: build a NEW array with the new link first.
    setLinks((prev) => [link, ...prev]);
    loadTags();
  }

  // Optimistic update: change the UI first, then call the API; roll back on failure.
  async function handleToggle(link, field) {
    const newValue = !link[field];
    setLinks((prev) => prev.map((l) => (l._id === link._id ? { ...l, [field]: newValue } : l)));
    try {
      await api.updateLink(link._id, { [field]: newValue });
    } catch (err) {
      setLinks((prev) => prev.map((l) => (l._id === link._id ? { ...l, [field]: link[field] } : l)));
      setError(err.message);
    }
  }

  async function handleDelete(link) {
    if (!window.confirm(`Delete "${link.title || link.url}"?`)) return;
    try {
      await api.deleteLink(link._id);
      setLinks((prev) => prev.filter((l) => l._id !== link._id));
      loadTags();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRetryPreview(link) {
    try {
      const updated = await api.refreshPreview(link._id);
      setLinks((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));
    } catch (err) {
      setError(err.message);
    }
  }

  function handleSaved(updated) {
    setLinks((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));
    setEditing(null);
    loadTags();
  }

  function handleImported() {
    setShowImport(false);
    loadLinks();
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🔖 LinkStash</h1>
        <p>Save links now. Actually read them later.</p>
      </header>

      <AddLinkForm onAdded={handleAdded} onOpenImport={() => setShowImport(true)} />

      <FilterBar filters={filters} tags={tags} onChange={updateFilters} onReset={() => setFilters(DEFAULT_FILTERS)} />

      {error && (
        <div className="banner banner-error" role="alert">
          {error}
          <button className="link-button" onClick={() => setError('')}>Dismiss</button>
        </div>
      )}

      {loading && links.length === 0 ? (
        <p className="muted center">Loading links…</p>
      ) : (
        <LinkList
          links={links}
          onToggle={handleToggle}
          onEdit={setEditing}
          onDelete={handleDelete}
          onRetryPreview={handleRetryPreview}
          onTagClick={(tag) => updateFilters({ tag })}
        />
      )}

      {editing && <EditLinkDialog link={editing} onClose={() => setEditing(null)} onSaved={handleSaved} />}
      {showImport && <ImportDialog onClose={() => setShowImport(false)} onImported={handleImported} />}
    </div>
  );
}
