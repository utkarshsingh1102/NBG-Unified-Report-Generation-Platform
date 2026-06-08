function formatRatingCount(n) {
  if (!n || n <= 0) return '';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function Stars({ rating }) {
  if (rating == null) return <span className="rating-empty">No rating</span>;
  const rounded = Math.round(rating * 10) / 10;
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const stars = [];
  for (let i = 0; i < 5; i++) {
    if (i < full) stars.push('★');
    else if (i === full && half) stars.push('☆');
    else stars.push('☆');
  }
  return (
    <span className="rating">
      <span className="stars" aria-hidden="true">{stars.join('')}</span>
      <span className="rating-value">{rounded.toFixed(1)}</span>
    </span>
  );
}

export default function GameCard({ game, storeName }) {
  return (
    <article className="game-card">
      <div className="game-card-header">
        {game.icon && (
          <img className="game-icon" src={game.icon} alt={`${game.name} icon`} />
        )}
        <div className="game-meta">
          <h3 className="game-name">{game.name}</h3>
          <p className="game-publisher">{game.publisher}</p>
          {game.genre && <span className="genre-badge">{game.genre}</span>}
        </div>
      </div>

      <div className="rating-row">
        <Stars rating={game.rating} />
        {game.ratingCount > 0 && (
          <span className="rating-count">({formatRatingCount(game.ratingCount)})</span>
        )}
      </div>

      <div className="store-badge">Available on {storeName}</div>

      {game.screenshots && game.screenshots.length > 0 && (
        <div className="screenshots" aria-label="Screenshots">
          {game.screenshots.map((src, i) => (
            <img key={i} src={src} alt={`Screenshot ${i + 1}`} />
          ))}
        </div>
      )}

      {game.storeUrl && (
        <a
          className="store-link"
          href={game.storeUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          View on {storeName} →
        </a>
      )}
    </article>
  );
}
