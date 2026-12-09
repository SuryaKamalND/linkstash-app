export default function LinkCard({ link, onToggle, onEdit, onDelete, onRetryPreview, onTagClick }) {
  const pending = link.previewStatus === 'pending';
  const failed = link.previewStatus === 'failed';

  return (
    <article className={`card link-card ${link.isRead ? 'is-read' : ''}`}>
      <div className="thumb">
        {link.imageUrl ? (
          <img src={link.imageUrl} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        ) : (
          <span className="thumb-letter">{(link.siteName || link.title || '?').charAt(0).toUpperCase()}</span>
        )}
      </div>

      <div className="link-body">
        <div className="site">
          {link.siteName}
          {pending && <span className="badge">Loading preview…</span>}
          {failed && (
            <span className="badge badge-warn">
              No preview
              <button className="link-button" onClick={() => onRetryPreview(link)}>Retry</button>
            </span>
          )}
        </div>
        <a className="title" href={link.url} target="_blank" rel="noopener noreferrer">
          {link.title || link.url}
        </a>
        {link.description && <p className="description">{link.description}</p>}
        {link.note && <p className="note">📝 {link.note}</p>}
        {link.tags.length > 0 && (
          <div className="tags">
            {link.tags.map((t) => (
              <button key={t} className="tag" onClick={() => onTagClick(t)}>#{t}</button>
            ))}
          </div>
        )}
      </div>

      <div className="actions">
        <button title={link.isRead ? 'Mark unread' : 'Mark read'} onClick={() => onToggle(link, 'isRead')}>
          {link.isRead ? '✓ Read' : 'Mark read'}
        </button>
        <button title="Favourite" className={link.isFavorite ? 'fav on' : 'fav'} onClick={() => onToggle(link, 'isFavorite')}>
          {link.isFavorite ? '★' : '☆'}
        </button>
        <button onClick={() => onEdit(link)}>Edit</button>
        <button className="danger" onClick={() => onDelete(link)}>Delete</button>
      </div>
    </article>
  );
}
