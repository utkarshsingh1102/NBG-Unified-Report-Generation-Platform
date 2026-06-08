import GameCard from './GameCard.jsx';
import NotFoundCard from './NotFoundCard.jsx';
import SkeletonCard from './SkeletonCard.jsx';

export default function StoreColumn({ storeName, loading, data }) {
  return (
    <div className="store-column">
      <h2 className="store-heading">{storeName}</h2>
      {loading && <SkeletonCard />}
      {!loading && data && data.found && <GameCard game={data} storeName={storeName} />}
      {!loading && data && !data.found && <NotFoundCard storeName={storeName} />}
    </div>
  );
}
