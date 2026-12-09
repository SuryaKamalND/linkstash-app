import LinkCard from './LinkCard';

export default function LinkList({ links, ...handlers }) {
  if (links.length === 0) {
    return <p className="muted center">No links here yet. Paste one above to get started.</p>;
  }

  return (
    <div className="link-list">
      {links.map((link) => (
        <LinkCard key={link._id} link={link} {...handlers} />
      ))}
    </div>
  );
}
