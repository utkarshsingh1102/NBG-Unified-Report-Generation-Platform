import { useState } from 'react';
import axios from 'axios';
import SearchBar from './components/SearchBar.jsx';
import StoreColumn from './components/StoreColumn.jsx';

export default function App() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [results, setResults] = useState(null);

  const handleSearch = async (term) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setQuery(trimmed);
    try {
      // API base is '/api' standalone; the gateway sets VITE_API_BASE=/search/api.
      // The unified /lookup endpoint accepts a name OR an App Store / Play Store link.
      const apiBase = import.meta.env.VITE_API_BASE || '/api';
      const { data } = await axios.get(`${apiBase}/lookup`, { params: { q: trimmed } });
      setResults(data);
    } catch (err) {
      console.error(err);
      const status = err.response?.status;
      const serverMsg = err.response?.data?.error;
      if (serverMsg) {
        setError(`Lookup failed: ${serverMsg}`);
      } else if (status === 404) {
        setError(
          'Lookup endpoint not found (HTTP 404). The search server may be out of date — restart game-search to load the latest API.'
        );
      } else if (status) {
        setError(`Lookup failed (HTTP ${status}). Please try again.`);
      } else {
        setError('Could not reach the search service. Is the game-search server running?');
      }
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Game Store Lookup</h1>
        <p className="subtitle">
          Search by game name, or paste an App Store / Google Play link — get the
          icon, screenshots and details from both stores in one place.
        </p>
      </header>

      <SearchBar onSearch={handleSearch} disabled={loading} />

      {error && <div className="error-banner">{error}</div>}

      {(loading || results) && (
        <section className="results-grid">
          <StoreColumn
            storeName="App Store"
            loading={loading}
            data={results?.appStore}
          />
          <StoreColumn
            storeName="Play Store"
            loading={loading}
            data={results?.playStore}
          />
        </section>
      )}

      {!loading && !results && !error && (
        <div className="empty-state">
          <p>
            Try a name like <em>Clash of Clans</em> or <em>Subway Surfers</em>, or
            paste a link such as{' '}
            <em>https://play.google.com/store/apps/details?id=com.supercell.clashofclans</em>.
          </p>
        </div>
      )}

      <footer className="app-footer">
        {!loading && results && (
          <span>
            {results.inputType === 'url'
              ? `Resolved from ${results.source === 'playStore' ? 'Play Store' : 'App Store'} link`
              : `Showing results for “${query}”`}
          </span>
        )}
      </footer>
    </div>
  );
}
