import { useMemo, useState } from 'react';
import { debounce } from '../utils/debounce';

export default function FilterBar({ filters, tags, onChange, onReset }) {
  // The input updates instantly (controlled), but the API call is debounced.
  const [searchText, setSearchText] = useState(filters.search);

  // Create the debounced function ONCE. If it were re-created on every render,
  // each render would get a new closure with a new timerId and debouncing would break.
  const debouncedSearch = useMemo(() => debounce((value) => onChange({ search: value }), 300), [onChange]);

  function handleSearch(e) {
    setSearchText(e.target.value);
    debouncedSearch(e.target.value);
  }

  function handleReset() {
    setSearchText('');
    onReset();
  }

  return (
    <div className="filter-bar">
      <input className="search" type="search" placeholder="Search titles, notes, URLs…" value={searchText} onChange={handleSearch} />

      <select value={filters.tag} onChange={(e) => onChange({ tag: e.target.value })}>
        <option value="">All tags</option>
        {tags.map((t) => (
          <option key={t} value={t}>#{t}</option>
        ))}
      </select>

      <select value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })}>
        <option value="newest">Newest</option>
        <option value="oldest">Oldest</option>
        <option value="title">Title A–Z</option>
      </select>

      <label className="check">
        <input type="checkbox" checked={filters.unread} onChange={(e) => onChange({ unread: e.target.checked })} />
        Unread
      </label>
      <label className="check">
        <input type="checkbox" checked={filters.favorite} onChange={(e) => onChange({ favorite: e.target.checked })} />
        ★ Favourites
      </label>

      <button type="button" className="link-button" onClick={handleReset}>Reset</button>
    </div>
  );
}
