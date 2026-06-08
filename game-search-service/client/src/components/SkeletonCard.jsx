export default function SkeletonCard() {
  return (
    <div className="skeleton-card" aria-busy="true" aria-label="Loading">
      <div className="skeleton-row">
        <div className="skeleton-icon shimmer" />
        <div className="skeleton-lines">
          <div className="skeleton-line shimmer" style={{ width: '70%' }} />
          <div className="skeleton-line shimmer" style={{ width: '40%' }} />
          <div className="skeleton-pill shimmer" />
        </div>
      </div>
      <div className="skeleton-line shimmer" style={{ width: '50%' }} />
      <div className="skeleton-screens">
        <div className="skeleton-screen shimmer" />
        <div className="skeleton-screen shimmer" />
      </div>
    </div>
  );
}
