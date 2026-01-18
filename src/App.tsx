import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { 
  motion, 
  AnimatePresence, 
  useMotionTemplate, 
  useMotionValue,
} from "framer-motion";
import { 
  Search, 
  Star, 
  GitFork, 
  Code2, 
  AlertCircle, 
  Terminal,
  Filter,
  X,
  Command,
  ArrowUpRight,
  Calendar
} from "lucide-react";

const LANG_PALETTE: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f7df1e", Python: "#3776ab",
  Java: "#b07219", Go: "#00add8", Rust: "#dea584", 
  HTML: "#e34c26", CSS: "#563d7c", Vue: "#41b883", 
  Swift: "#F05138", Kotlin: "#A97BFF", PHP: "#4F5D95",
  Default: "#cbd5e1"
};

const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
    
    :root {
      --bg-dark: #02040a;
      --glass-border: rgba(255, 255, 255, 0.08);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    
    body {
      background-color: var(--bg-dark);
      color: #e2e8f0;
      font-family: 'Plus Jakarta Sans', sans-serif;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }

    /* Cinematic Grain */
    .noise-overlay {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      pointer-events: none; z-index: 50; opacity: 0.04;
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.6' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
    }

    .hide-scrollbar::-webkit-scrollbar { display: none; }
    
    /* Shimmer Animation for Skeletons */
    @keyframes shimmer {
      0% { background-position: -1000px 0; }
      100% { background-position: 1000px 0; }
    }
    .shimmer-bg {
      animation: shimmer 2s infinite linear;
      background: linear-gradient(to right, rgba(255,255,255,0.02) 4%, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.02) 36%);
      background-size: 1000px 100%;
    }
  `}</style>
);

type Repo = {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  updated_at: string;
};

async function fetchRepos(org: string, page: number): Promise<Repo[]> {
  const res = await fetch(
    `https://api.github.com/orgs/${org}/repos?per_page=12&page=${page}&sort=updated`
  );

  if (res.status === 404) {
    throw new Error(`Organization "${org}" not found`);
  }

  if (res.status === 403) {
    throw new Error("GitHub API rate limit exceeded. Please wait a moment.");
  }

  if (!res.ok) {
    throw new Error(`API Error: ${res.status}`);
  }

  return res.json();
}

function HolographicCard({ children, href, color = "#6366f1", index }: any) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  function handleMouseMove({ currentTarget, clientX, clientY }: MouseEvent) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onMouseMove={handleMouseMove}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -5, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      style={{ ...styles.card, borderColor: "rgba(255,255,255,0.08)" }}
    >
      <motion.div
        style={{
          pointerEvents: "none", position: "absolute", inset: -1, borderRadius: 20, zIndex: 0,
          background: useMotionTemplate`radial-gradient(400px circle at ${mouseX}px ${mouseY}px, ${color}10, transparent 80%)`,
        }}
      />
      <motion.div
        style={{
          pointerEvents: "none", position: "absolute", inset: 0, borderRadius: 20, zIndex: 0,
          border: "1px solid transparent",
          maskImage: useMotionTemplate`radial-gradient(200px circle at ${mouseX}px ${mouseY}px, white, transparent)`,
          WebkitMaskImage: useMotionTemplate`radial-gradient(200px circle at ${mouseX}px ${mouseY}px, white, transparent)`,
          background: `linear-gradient(to bottom right, ${color}60, transparent)`
        }}
      />
      <div style={styles.cardContent}>{children}</div>
    </motion.a>
  );
}

const SkeletonCard = () => (
  <div style={styles.skeletonCard}>
    <div style={{...styles.skeletonLine, width: "60%", height: 24, marginBottom: 16}} className="shimmer-bg" />
    <div style={{...styles.skeletonLine, width: "100%", height: 16, marginBottom: 8}} className="shimmer-bg" />
    <div style={{...styles.skeletonLine, width: "80%", height: 16, marginBottom: 24}} className="shimmer-bg" />
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto" }}>
      <div style={{...styles.skeletonLine, width: 80, height: 16}} className="shimmer-bg" />
      <div style={{...styles.skeletonLine, width: 40, height: 16}} className="shimmer-bg" />
    </div>
  </div>
);

export default function App() {
  const [org, setOrg] = useState("");
  const [langFilter, setLangFilter] = useState<string | null>(null);
  const [debouncedOrg, setDebouncedOrg] = useState(org);
  const inputRef = useRef<HTMLInputElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "b") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => { setDebouncedOrg(org); setLangFilter(null); }, 600);
    return () => clearTimeout(handler);
  }, [org]);

  const {
    data, fetchNextPage, hasNextPage, isFetching, isFetchingNextPage, error, isError
  } = useInfiniteQuery({
    queryKey: ["repos", debouncedOrg],
    queryFn: ({ pageParam }) => fetchRepos(debouncedOrg, pageParam as number),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => last.length === 12 ? pages.length + 1 : undefined,
    enabled: debouncedOrg.length > 0,
    retry: false
  });

  const allRepos = useMemo(() => data?.pages.flat() || [], [data]);
  const languages = useMemo(() => Array.from(new Set(allRepos.map(r => r.language).filter(Boolean) as string[])).sort(), [allRepos]);
  const displayedRepos = useMemo(() => langFilter ? allRepos.filter(r => r.language === langFilter) : allRepos, [allRepos, langFilter]);

  useEffect(() => {
    const observer = new IntersectionObserver(e => { if (e[0].isIntersecting && hasNextPage) fetchNextPage(); }, { threshold: 0.5 });
    if (loadMoreRef.current) observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasNextPage, fetchNextPage]);

  return (
    <div style={styles.page}>
      <GlobalStyles />
      <div className="noise-overlay" />
      
      <div style={styles.auroraContainer}>
        <motion.div animate={{ rotate: 360, scale: [1, 1.2, 1] }} transition={{ duration: 30, repeat: Infinity, ease: "linear" }} style={styles.blob1} />
        <motion.div animate={{ rotate: -360, scale: [1, 1.3, 1] }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }} style={styles.blob2} />
        <motion.div animate={{ x: [-50, 50, -50], opacity: [0.3, 0.6, 0.3] }} transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }} style={styles.blob3} />
      </div>

      <div style={styles.layout}>
        <header style={styles.header}>
          <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={styles.versionBadge}>
            <Terminal size={12} style={{ marginRight: 6 }} /> <span>CONNECTED</span>
          </motion.div>
          <motion.h1 initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} style={styles.title}>
            Repo<span style={styles.titleGradient}>Verse</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={styles.subtitle}>
            The definitive interface for GitHub exploration.
          </motion.p>
        </header>

        {/* SEARCH BAR */}
        <div style={styles.searchSection}>
          <div style={styles.searchBar}>
            <Search color="#64748b" size={18} style={{ marginLeft: 20 }} />
            <input 
              ref={inputRef}
              value={org}
              onChange={e => setOrg(e.target.value)}
              placeholder="Search organizations (e.g. apple, netflix)..."
              style={styles.input}
              spellCheck={false}
            />
            <div style={styles.shortcutHint}><Command size={10} style={{marginRight:2}} /> b </div>
          </div>
        </div>

        {/* FILTERS */}
        <AnimatePresence>
          {languages.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              style={styles.filterWrapper}
            >
              <div style={styles.filterLabel}><Filter size={11} /> FILTER</div>
              <div className="hide-scrollbar" style={styles.filterScroll}>
                <button onClick={() => setLangFilter(null)} style={{...styles.chip, ...(langFilter === null ? styles.chipActive : {})}}>All</button>
                {languages.map(lang => (
                  <button
                    key={lang} onClick={() => setLangFilter(lang === langFilter ? null : lang)}
                    style={{
                      ...styles.chip, 
                      ...(langFilter === lang ? { background: `${LANG_PALETTE[lang] || "#fff"}20`, color: LANG_PALETTE[lang] || "#fff", borderColor: `${LANG_PALETTE[lang] || "#fff"}40` } : {})
                    }}
                  >
                    <span style={{...styles.dot, background: LANG_PALETTE[lang] || "#ccc"}} /> {lang}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* GRID */}
        <div style={styles.grid}>
          {isFetching && !isFetchingNextPage && !debouncedOrg ? null : (
            <AnimatePresence mode="popLayout">
              {displayedRepos.map((repo, i) => (
                <HolographicCard key={repo.id} href={repo.html_url} index={i % 12} color={LANG_PALETTE[repo.language || "Default"]}>
                  <div style={styles.cardHeader}>
                    <div style={styles.cardTitleRow}>
                      <Code2 size={16} style={{color: LANG_PALETTE[repo.language || "Default"] || "#64748b", opacity: 0.8}} />
                      <h3 style={styles.repoName}>{repo.name}</h3>
                    </div>
                    <ArrowUpRight size={14} style={{ opacity: 0.4 }} />
                  </div>
                  <p style={styles.repoDesc}>{repo.description}</p>
                  <div style={styles.metaFooter}>
                    <div style={styles.stats}>
                      <div style={styles.statItem}><Star size={12} fill="currentColor" className="text-amber-400" /> {repo.stargazers_count}</div>
                      <div style={styles.statItem}><GitFork size={12} /> {repo.forks_count}</div>
                    </div>
                    {repo.language && <span style={{...styles.langTag, color: LANG_PALETTE[repo.language]}}>{repo.language}</span>}
                  </div>
                  <div style={styles.updatedAt}><Calendar size={10} style={{marginRight:4}}/> {new Date(repo.updated_at).toLocaleDateString()}</div>
                </HolographicCard>
              ))}
            </AnimatePresence>
          )}
          
          {/* Loading Skeletons */}
          {(isFetching || isFetchingNextPage) && (
             <>
               {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
             </>
          )}
        </div>

        {/* EMPTY STATES */}
        <div style={styles.statusArea} ref={loadMoreRef}>
          {!isFetching && debouncedOrg && displayedRepos.length === 0 && !isError && (
             <div style={styles.emptyState}>
               <div style={styles.emptyIcon}><Search size={24} /></div>
               <p>No results found for "{debouncedOrg}"</p>
               {langFilter && <button onClick={() => setLangFilter(null)} style={styles.resetBtn}><X size={12}/> Clear Filters</button>}
             </div>
          )}
          {isError && (
            <div style={styles.errorState}>
              <AlertCircle size={24} color="#f87171" style={{marginBottom: 8}} />
              <span>{error instanceof Error ? error.message : "Error fetching data"}</span>
            </div>
          )}
          {!debouncedOrg && !isFetching && (
            <div style={styles.idleState}>
              <Terminal size={48} style={{opacity: 0.1}} />
              <p style={{marginTop: 16, opacity: 0.4, fontSize: 14}}>Waiting for organization name...</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", position: "relative", isolation: "isolate" },
  
  auroraContainer: { position: "fixed", inset: 0, zIndex: -1, overflow: "hidden" },
  blob1: { position: "absolute", top: "-20%", left: "-10%", width: "70vw", height: "70vw", background: "radial-gradient(circle, #4f46e520 0%, transparent 60%)", filter: "blur(100px)" },
  blob2: { position: "absolute", bottom: "-20%", right: "-10%", width: "60vw", height: "60vw", background: "radial-gradient(circle, #db277715 0%, transparent 60%)", filter: "blur(120px)" },
  blob3: { position: "absolute", top: "40%", left: "30%", width: "40vw", height: "40vw", background: "radial-gradient(circle, #0ea5e910 0%, transparent 60%)", filter: "blur(90px)" },

  layout: { maxWidth: 1200, margin: "0 auto", padding: "80px 24px" },
  
  header: { display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 56, textAlign: "center" },
  versionBadge: { display: "flex", alignItems: "center", background: "rgba(99,102,241,0.1)", padding: "4px 12px", borderRadius: 99, border: "1px solid rgba(99,102,241,0.2)", fontSize: 10, fontFamily: "JetBrains Mono", color: "#818cf8", marginBottom: 24, letterSpacing: "0.05em" },
  title: { fontSize: "clamp(3rem, 5vw, 5rem)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, marginBottom: 12 },
  titleGradient: { background: "linear-gradient(to right, #fff 20%, #818cf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  subtitle: { color: "#64748b", fontSize: 18, maxWidth: 400, lineHeight: 1.5 },

  searchSection: { position: "sticky", top: 24, zIndex: 100, display: "flex", justifyContent: "center", marginBottom: 40 },
  searchBar: { display: "flex", alignItems: "center", width: "100%", maxWidth: 640, height: 56, background: "rgba(5, 5, 10, 0.7)", backdropFilter: "blur(20px)", borderRadius: 16, border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 24px 48px -12px rgba(0,0,0,0.6)" },
  input: { flex: 1, background: "transparent", border: "none", color: "#fff", fontSize: 16, padding: "0 16px", outline: "none", height: "100%", fontFamily: "Plus Jakarta Sans" },
  shortcutHint: { display: "flex", alignItems: "center", background: "rgba(255,255,255,0.06)", padding: "4px 8px", borderRadius: 6, fontSize: 10, color: "#64748b", marginRight: 12, border: "1px solid rgba(255,255,255,0.05)", fontFamily: "JetBrains Mono" },

  filterWrapper: { display: "flex", alignItems: "center", gap: 16, marginBottom: 40, overflow: "hidden" },
  filterLabel: { fontSize: 10, fontWeight: 700, color: "#475569", letterSpacing: "0.1em", display: "flex", alignItems: "center", gap: 6, flexShrink: 0 },
  filterScroll: { display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, flex: 1, alignItems: "center" },
  chip: { display: "flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 99, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", color: "#94a3b8", fontSize: 12, cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap", fontFamily: "Plus Jakarta Sans", fontWeight: 500 },
  chipActive: { background: "#fff", color: "#000", fontWeight: 600, borderColor: "#fff" },
  dot: { width: 6, height: 6, borderRadius: "50%" },

  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 },
  card: { position: "relative", background: "rgba(255,255,255,0.015)", borderRadius: 20, border: "1px solid rgba(255,255,255,0.08)", overflow: "hidden", display: "flex", flexDirection: "column", textDecoration: "none", cursor: "pointer", height: "100%" },
  cardContent: { padding: 24, position: "relative", zIndex: 2, height: "100%", display: "flex", flexDirection: "column" },
  cardHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 },
  cardTitleRow: { display: "flex", alignItems: "center", gap: 10, overflow: "hidden" },
  repoName: { fontSize: 18, fontWeight: 700, color: "#f1f5f9", letterSpacing: "-0.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  repoDesc: { fontSize: 14, color: "#94a3b8", lineHeight: 1.6, marginBottom: 24, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", flex: 1 },
  metaFooter: { display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(255,255,255,0.04)", paddingTop: 16, marginTop: "auto" },
  stats: { display: "flex", gap: 16, fontSize: 12, color: "#cbd5e1", fontFamily: "JetBrains Mono" },
  statItem: { display: "flex", alignItems: "center", gap: 6 },
  langTag: { fontSize: 11, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase" },
  updatedAt: { fontSize: 10, color: "#475569", marginTop: 12, display: "flex", alignItems: "center", fontFamily: "JetBrains Mono" },

  skeletonCard: { background: "rgba(255,255,255,0.02)", borderRadius: 20, border: "1px solid rgba(255,255,255,0.04)", padding: 24, display: "flex", flexDirection: "column", height: 220 },
  skeletonLine: { background: "rgba(255,255,255,0.05)", borderRadius: 4 },

  statusArea: { marginTop: 60, display: "flex", justifyContent: "center", minHeight: 100 },
  emptyState: { textAlign: "center", color: "#64748b" },
  emptyIcon: { width: 48, height: 48, background: "rgba(255,255,255,0.03)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" },
  resetBtn: { marginTop: 16, display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 16px", borderRadius: 8, background: "rgba(255,255,255,0.05)", border: "none", color: "#fff", cursor: "pointer", fontSize: 12 },
  errorState: { color: "#f87171", display: "flex", flexDirection: "column", alignItems: "center" },
  idleState: { display: "flex", flexDirection: "column", alignItems: "center", color: "#64748b" }
};