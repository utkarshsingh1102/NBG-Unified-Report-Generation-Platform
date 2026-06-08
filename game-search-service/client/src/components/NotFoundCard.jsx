export default function NotFoundCard({ storeName }) {
  return (
    <div className="not-found-card">
      <div className="not-found-icon" aria-hidden="true">🔍</div>
      <p className="not-found-text">Not found on {storeName}</p>
      <p className="not-found-hint">Try a different name or check the spelling.</p>
    </div>
  );
}
