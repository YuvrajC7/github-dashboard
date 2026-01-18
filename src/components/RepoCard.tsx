export default function RepoCard({ repo }: { repo: any }) {
  return (
    <div className="glass" style={{ padding: 20, marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <img
          src={repo.owner.avatar_url}
          width={44}
          style={{ borderRadius: "50%" }}
        />
        <a
          href={repo.html_url}
          target="_blank"
          style={{ fontSize: 18, color: "#7c7cff" }}
        >
          {repo.name}
        </a>
      </div>

      <p style={{ marginTop: 8, color: "#9ca3af" }}>
        ⭐ {repo.stargazers_count} • 🍴 {repo.forks_count} •{" "}
        {repo.language || "Unknown"}
      </p>
    </div>
  );
}
