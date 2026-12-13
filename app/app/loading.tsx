export default function AppLoading() {
  return (
    <div className="app-shell" aria-busy="true" aria-label="Loading dashboard">
      <aside className="sidebar" aria-hidden="true">
        <div className="skeleton" style={{ width: 132, height: 28 }} />
        <div className="skeleton" style={{ width: "100%", height: 52, borderRadius: 10 }} />
        <div className="stack" style={{ gap: 8, marginTop: 8 }}>
          <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
          <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
          <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
          <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
          <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
        </div>
      </aside>
      <div className="main-area">
        <div className="content-header">
          <div className="skeleton" style={{ width: 140, height: 28 }} />
          <div className="skeleton" style={{ width: 132, height: 40, borderRadius: 10 }} />
        </div>
        <main className="content-body">
          <div className="metrics-strip">
            <div className="skeleton" style={{ height: 74, borderRadius: 14 }} />
            <div className="skeleton" style={{ height: 74, borderRadius: 14 }} />
            <div className="skeleton" style={{ height: 74, borderRadius: 14 }} />
            <div className="skeleton" style={{ height: 74, borderRadius: 14 }} />
          </div>
          <div className="card stack" style={{ gap: 14 }}>
            <div className="skeleton" style={{ width: "100%", height: 46, borderRadius: 10 }} />
            <div className="skeleton" style={{ width: "100%", height: 46, borderRadius: 10 }} />
            <div className="skeleton" style={{ width: "100%", height: 46, borderRadius: 10 }} />
          </div>
        </main>
      </div>
    </div>
  );
}
