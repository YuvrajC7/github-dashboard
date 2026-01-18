export default function Skeleton() {
  return (
    <div className="glass" style={{ padding: 20, marginBottom: 16 }}>
      <div style={{ height: 20, background: "#1f2933", borderRadius: 6 }} />
      <div
        style={{
          height: 14,
          background: "#1f2933",
          borderRadius: 6,
          marginTop: 10,
          width: "60%",
        }}
      />
    </div>
  );
}
