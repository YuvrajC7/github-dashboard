interface Props {
  org: string;
  setOrg: (v: string) => void;
  token: string;
  setToken: (v: string) => void;
  setSort: (v: any) => void;
}

export default function SearchBar({
  org,
  setOrg,
  token,
  setToken,
  setSort,
}: Props) {
  return (
    <div className="glass" style={{ padding: 20, marginBottom: 30 }}>
      <input
        placeholder="Enter GitHub organization (e.g. vercel)"
        value={org}
        onChange={e => setOrg(e.target.value)}
      />

      <input
        placeholder="Optional GitHub Token"
        value={token}
        onChange={e => setToken(e.target.value)}
        style={{ marginTop: 12 }}
      />

      <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
        <button onClick={() => setSort("stars")}>⭐ Stars</button>
        <button onClick={() => setSort("forks")}>🍴 Forks</button>
        <button onClick={() => setSort("recent")}>⏱️ Recent</button>
      </div>
    </div>
  );
}
