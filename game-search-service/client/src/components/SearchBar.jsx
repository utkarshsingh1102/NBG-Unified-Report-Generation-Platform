import { useState } from 'react';

export default function SearchBar({ onSearch, disabled }) {
  const [value, setValue] = useState('');

  const submit = (e) => {
    e.preventDefault();
    onSearch(value);
  };

  return (
    <form className="search-bar" onSubmit={submit}>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Game name or App Store / Play Store link…"
        aria-label="Search by game name or store link"
        disabled={disabled}
      />
      <button type="submit" disabled={disabled || !value.trim()}>
        {disabled ? 'Searching…' : 'Search'}
      </button>
    </form>
  );
}
