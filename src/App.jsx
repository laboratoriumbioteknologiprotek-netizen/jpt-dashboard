import { useState, useEffect, useRef, useMemo } from "react";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// JURNAL PROTEKSI TANAMAN — Editor Dashboard
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const STATUS = {
  submitted: { label: "Submitted", color: "#0369A1", bg: "#E0F2FE", icon: "📥" },
  in_review: { label: "In Review", color: "#B45309", bg: "#FEF3C7", icon: "🔍" },
  revision: { label: "Revisi", color: "#7C3AED", bg: "#EDE9FE", icon: "✏️" },
  accepted: { label: "Accepted", color: "#047857", bg: "#D1FAE5", icon: "✅" },
  rejected: { label: "Rejected", color: "#DC2626", bg: "#FEE2E2", icon: "❌" },
  published: { label: "Published", color: "#0891B2", bg: "#CFFAFE", icon: "🎉" },
};

const TEMPLATES = {
  welcome: {
    label: "🤝 Welcome / Acknowledgement",
    subject: "Submission Acknowledgement — Jurnal Proteksi Tanaman",
    body: `Yth. Bapak/Ibu {author},

Terima kasih telah mengirimkan naskah berjudul:
"{title}"
ke Jurnal Proteksi Tanaman (JPT).

Naskah Anda telah kami terima dengan baik dan akan segera kami proses untuk tahap pre-review dan selanjutnya dikirim ke reviewer.

Mohon untuk tidak mengirimkan naskah yang sama ke jurnal lain selama proses review berlangsung.

Kami akan menginformasikan perkembangan status naskah melalui sistem OJS.

Salam hormat,
Editor Jurnal Proteksi Tanaman
Universitas Andalas`,
  },
  review_invite: {
    label: "📨 Undangan Review",
    subject: "Invitation to Review — JPT",
    body: `Yth. Bapak/Ibu {reviewer},

Kami mengundang Anda untuk menjadi reviewer naskah di Jurnal Proteksi Tanaman (JPT).

Judul: "{title}"
Penulis: {author}

Mohon konfirmasi kesediaan Anda dalam 7 hari. Jika bersedia, batas waktu pengiriman review adalah {deadline}.

Silakan login ke sistem OJS kami untuk melihat naskah dan mengisi form review.

Terima kasih atas kontribusi dan keahlian Anda.

Salam hormat,
Editor JPT`,
  },
  review_reminder: {
    label: "⏰ Reminder Reviewer",
    subject: "Review Reminder — JPT",
    body: `Yth. Bapak/Ibu {reviewer},

Ini adalah pengingat bahwa batas waktu review untuk naskah:
"{title}"
adalah {deadline}.

Mohon segera mengirimkan hasil review Anda melalui sistem OJS.

Jika ada kendala, silakan hubungi kami.

Terima kasih.

Salam hormat,
Editor JPT`,
  },
  revision_request: {
    label: "✏️ Permintaan Revisi",
    subject: "Revision Required — JPT",
    body: `Yth. Bapak/Ibu {author},

Naskah Anda berjudul:
"{title}"
telah selesai direview oleh para reviewer kami.

Berdasarkan hasil review, naskah Anda memerlukan REVISI sebelum dapat diterima. Silakan periksa catatan dan saran reviewer di sistem OJS.

Mohon kirimkan naskah revisi beserta response letter dalam waktu 14 hari melalui sistem OJS.

Salam hormat,
Editor JPT`,
  },
  accepted_notif: {
    label: "✅ Penerimaan Artikel",
    subject: "Article Accepted — JPT",
    body: `Yth. Bapak/Ibu {author},

Dengan senang hati kami informasikan bahwa naskah berjudul:
"{title}"
telah DITERIMA untuk dipublikasikan di Jurnal Proteksi Tanaman (JPT).

Naskah akan masuk ke tahap copyediting dan layout. Kami akan menghubungi Anda jika ada hal yang perlu didiskusikan.

Selamat dan terima kasih telah memilih JPT!

Salam hormat,
Editor JPT`,
  },
  rejected_notif: {
    label: "❌ Penolakan Artikel",
    subject: "Editorial Decision — JPT",
    body: `Yth. Bapak/Ibu {author},

Terima kasih atas naskah berjudul:
"{title}"
yang telah Anda kirimkan ke Jurnal Proteksi Tanaman.

Setelah melalui proses review yang cermat, kami menyampaikan bahwa naskah Anda belum dapat kami terima untuk publikasi saat ini.

Kami mendorong Anda untuk mempertimbangkan masukan reviewer dan mengirimkan naskah yang telah diperbaiki di kesempatan mendatang.

Salam hormat,
Editor JPT`,
  },
};

const BULK_EXAMPLE = `Judul Artikel 1\tNama Penulis 1\temail1@unand.ac.id\tsubmitted\t2026-04-20
Judul Artikel 2\tNama Penulis 2\temail2@unand.ac.id\tin_review\t2026-04-15
Judul Artikel 3\tNama Penulis 3\temail3@unand.ac.id\trevision\t2026-04-10`;

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const daysTo = (d) => { if (!d) return null; return Math.ceil((new Date(d) - new Date()) / 864e5); };
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—";
const today = () => new Date().toISOString().split("T")[0];

// ── Storage Helper (localStorage for deployed version) ──
const storage = {
  get(key) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch { return null; }
  },
  set(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  },
  del(key) {
    try { localStorage.removeItem(key); } catch {}
  },
};

// ── Tiny Components ──

const Badge = ({ status }) => {
  const s = STATUS[status] || STATUS.submitted;
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, color: s.color, background: s.bg, letterSpacing: 0.2, whiteSpace: "nowrap" }}>{s.icon} {s.label}</span>;
};

const Pill = ({ active, children, onClick, count }) => (
  <button onClick={onClick} style={{ padding: "5px 12px", borderRadius: 20, border: active ? "2px solid #0C4A6E" : "1px solid var(--bd)", background: active ? "#0C4A6E" : "var(--surface)", color: active ? "#fff" : "var(--dim)", fontSize: 11, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, transition: "all .15s" }}>
    {children} {count !== undefined && <span style={{ background: active ? "#fff3" : "var(--bd)", borderRadius: 10, padding: "0 6px", fontSize: 10, color: active ? "#fff" : "var(--dim)" }}>{count}</span>}
  </button>
);

const Field = ({ label, children, ...p }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--dim)", marginBottom: 4, letterSpacing: 0.5, textTransform: "uppercase" }}>{label}</label>}
    {children || <input {...p} style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid var(--bd)", fontSize: 13, background: "var(--surface)", color: "var(--ink)", outline: "none", boxSizing: "border-box", fontFamily: "inherit", ...p.style }} />}
  </div>
);

const Btn = ({ children, primary, danger, ghost, sm, style: s, ...p }) => {
  const bg = danger ? "#DC2626" : primary ? "#0C4A6E" : ghost ? "transparent" : "var(--surface)";
  const fg = (primary || danger) ? "#fff" : ghost ? "var(--dim)" : "var(--ink)";
  return <button {...p} style={{ padding: sm ? "5px 12px" : "9px 18px", borderRadius: 8, border: ghost ? "none" : (primary || danger) ? "none" : "1px solid var(--bd)", background: bg, color: fg, fontSize: sm ? 11 : 13, fontWeight: 600, cursor: "pointer", transition: "all .12s", fontFamily: "inherit", ...s }}>{children}</button>;
};

// ── Modal ──
const Modal = ({ open, onClose, title, wide, children }) => {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "#000b", zIndex: 1000, display: "flex", alignItems: "flex-end", justifyContent: "center", animation: "fadein .15s" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "var(--surface)", borderRadius: "18px 18px 0 0", width: "100%", maxWidth: wide ? 640 : 480, maxHeight: "90vh", display: "flex", flexDirection: "column", animation: "slideup .2s ease-out" }}>
        <div style={{ padding: "16px 20px 10px", borderBottom: "1px solid var(--bd)", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "var(--ink)" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "var(--bg)", border: "none", borderRadius: 8, width: 30, height: 30, fontSize: 14, cursor: "pointer", color: "var(--dim)" }}>✕</button>
        </div>
        <div style={{ padding: "14px 20px 24px", overflowY: "auto", flex: 1 }}>{children}</div>
      </div>
    </div>
  );
};

// ── Article Card ──
const Card = ({ art, onEdit, onMsg, onDel }) => {
  const dl = daysTo(art.reviewDeadline);
  const overdue = dl !== null && dl < 0 && art.status === "in_review";
  const urgent = dl !== null && dl >= 0 && dl <= 3 && ["in_review", "submitted"].includes(art.status);
  return (
    <div style={{ background: "var(--surface)", border: `1px solid ${overdue ? "#DC262644" : urgent ? "#B4530944" : "var(--bd)"}`, borderRadius: 12, padding: "14px 16px", marginBottom: 8, borderLeft: `4px solid ${STATUS[art.status]?.color || "#999"}`, transition: "all .15s" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6, marginBottom: 6 }}>
        <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--ink)", lineHeight: 1.4, flex: 1 }}>{art.title}</h4>
        <Badge status={art.status} />
      </div>
      <div style={{ fontSize: 11, color: "var(--dim)", lineHeight: 1.8 }}>
        <div>👤 {art.author} {art.authorEmail && `· ${art.authorEmail}`}</div>
        {art.submissionDate && <div>📅 Submitted: {fmtDate(art.submissionDate)}</div>}
        {art.reviewer && <div>🔍 Reviewer: {art.reviewer}</div>}
        {art.reviewDeadline && ["in_review", "submitted"].includes(art.status) && (
          <div style={{ fontWeight: 700, color: overdue ? "#DC2626" : urgent ? "#B45309" : "var(--dim)" }}>
            ⏰ Deadline: {fmtDate(art.reviewDeadline)} {overdue ? `(${Math.abs(dl)} hari terlambat!)` : `(${dl} hari lagi)`}
          </div>
        )}
        {art.notes && <div style={{ fontStyle: "italic", marginTop: 2 }}>📝 {art.notes}</div>}
      </div>
      <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
        <Btn sm onClick={() => onEdit(art)}>✏️ Edit</Btn>
        <Btn sm onClick={() => onMsg(art)}>💬 Pesan</Btn>
        <Btn sm ghost onClick={() => onDel(art.id)} style={{ color: "#DC2626" }}>🗑️</Btn>
      </div>
    </div>
  );
};

// ━━━ MAIN APP ━━━
export default function App() {
  const [articles, setArticles] = useState([]);
  const [ojsUrl, setOjsUrl] = useState("https://jpt.faperta.unand.ac.id");
  const [tab, setTab] = useState("home");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editArt, setEditArt] = useState(null);
  const [msgArt, setMsgArt] = useState(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const ready = useRef(false);

  // ── Load from localStorage ──
  useEffect(() => {
    const saved = storage.get("jpt-dashboard-v2");
    if (saved) {
      if (saved.articles) setArticles(saved.articles);
      if (saved.ojsUrl) setOjsUrl(saved.ojsUrl);
    }
    ready.current = true;
  }, []);

  // ── Save to localStorage ──
  useEffect(() => {
    if (!ready.current) return;
    storage.set("jpt-dashboard-v2", { articles, ojsUrl });
  }, [articles, ojsUrl]);

  const notify = (m) => { setToast(m); setTimeout(() => setToast(null), 2200); };

  // ── CRUD ──
  const add = (d) => { setArticles(p => [{ ...d, id: uid(), createdAt: new Date().toISOString() }, ...p]); setAddOpen(false); notify("Artikel ditambahkan ✅"); };
  const update = (d) => { setArticles(p => p.map(a => a.id === d.id ? { ...a, ...d } : a)); setEditArt(null); notify("Artikel diupdate ✅"); };
  const del = (id) => { if (confirm("Hapus artikel ini?")) { setArticles(p => p.filter(a => a.id !== id)); notify("Dihapus 🗑️"); } };

  // ── Bulk Import ──
  const bulkImport = (text) => {
    const lines = text.trim().split("\n").filter(l => l.trim());
    const newArts = [];
    for (const line of lines) {
      const parts = line.split("\t").length > 1 ? line.split("\t") : line.split(",");
      if (parts.length >= 2) {
        newArts.push({
          id: uid(),
          title: parts[0]?.trim() || "",
          author: parts[1]?.trim() || "",
          authorEmail: parts[2]?.trim() || "",
          status: parts[3]?.trim() && STATUS[parts[3].trim()] ? parts[3].trim() : "submitted",
          submissionDate: parts[4]?.trim() || today(),
          reviewer: parts[5]?.trim() || "",
          reviewerEmail: parts[6]?.trim() || "",
          reviewDeadline: parts[7]?.trim() || "",
          notes: parts[8]?.trim() || "",
          createdAt: new Date().toISOString(),
        });
      }
    }
    if (newArts.length > 0) {
      setArticles(p => [...newArts, ...p]);
      setBulkOpen(false);
      notify(`${newArts.length} artikel diimport! 🎉`);
    } else {
      alert("Format tidak dikenali. Pastikan kolom dipisahkan tab atau koma.");
    }
  };

  // ── Export to CSV ──
  const exportCSV = () => {
    const header = "Judul,Penulis,Email Penulis,Status,Tgl Submit,Reviewer,Email Reviewer,Deadline,Catatan";
    const rows = articles.map(a =>
      [a.title, a.author, a.authorEmail, a.status, a.submissionDate, a.reviewer, a.reviewerEmail, a.reviewDeadline, a.notes]
        .map(v => `"${(v || "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `JPT_Rekap_${today()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Data diexport ke CSV! 📁");
  };

  // ── Stats ──
  const stats = useMemo(() => {
    const s = { total: articles.length };
    Object.keys(STATUS).forEach(k => { s[k] = articles.filter(a => a.status === k).length; });
    s.overdue = articles.filter(a => { const d = daysTo(a.reviewDeadline); return d !== null && d < 0 && a.status === "in_review"; }).length;
    s.urgent = articles.filter(a => { const d = daysTo(a.reviewDeadline); return d !== null && d >= 0 && d <= 3 && ["in_review", "submitted"].includes(a.status); }).length;
    return s;
  }, [articles]);

  // ── Filter ──
  const list = useMemo(() => articles.filter(a => {
    if (filter !== "all" && filter !== "alert") { if (a.status !== filter) return false; }
    if (filter === "alert") {
      const d = daysTo(a.reviewDeadline);
      if (!(d !== null && d <= 3 && ["in_review", "submitted"].includes(a.status))) return false;
    }
    if (search) {
      const q = search.toLowerCase();
      if (!a.title.toLowerCase().includes(q) && !a.author.toLowerCase().includes(q) && !(a.reviewer || "").toLowerCase().includes(q)) return false;
    }
    return true;
  }), [articles, filter, search]);

  const navItems = [
    { id: "home", icon: "📊", name: "Home" },
    { id: "articles", icon: "📄", name: "Artikel" },
    { id: "messages", icon: "💬", name: "Pesan" },
    { id: "settings", icon: "⚙️", name: "Setting" },
  ];

  return (
    <div style={{ fontFamily: "'Outfit', 'Segoe UI', sans-serif", background: "var(--bg)", color: "var(--ink)", minHeight: "100vh", maxWidth: 520, margin: "0 auto", paddingBottom: 68, position: "relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
        :root {
          --bg: #F4F6F8;
          --surface: #FFFFFF;
          --ink: #0F172A;
          --dim: #64748B;
          --bd: #E2E8F0;
          --accent: #0C4A6E;
          --accent2: #0E7490;
          --glow: #0C4A6E18;
        }
        @media(prefers-color-scheme:dark){
          :root {
            --bg: #0B0F1A;
            --surface: #151B2B;
            --ink: #E2E8F0;
            --dim: #94A3B8;
            --bd: #1E293B;
            --accent: #38BDF8;
            --accent2: #22D3EE;
            --glow: #38BDF818;
          }
        }
        *{box-sizing:border-box;margin:0}
        @keyframes fadein{from{opacity:0}to{opacity:1}}
        @keyframes slideup{from{transform:translateY(100%)}to{transform:translateY(0)}}
        @keyframes dropin{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
        input:focus,select:focus,textarea:focus{border-color:var(--accent)!important;outline:none;box-shadow:0 0 0 3px var(--glow)}
        ::selection{background:#0C4A6E33}
      `}</style>

      {/* Toast */}
      {toast && <div style={{ position: "fixed", top: 14, left: "50%", transform: "translateX(-50%)", background: "#047857", color: "#fff", padding: "8px 22px", borderRadius: 10, fontSize: 13, fontWeight: 600, zIndex: 2000, animation: "dropin .25s", boxShadow: "0 4px 20px #0003" }}>{toast}</div>}

      {/* ── Header ── */}
      <div style={{ background: "linear-gradient(160deg, #064E3B 0%, #0C4A6E 50%, #1E3A5F 100%)", padding: "18px 18px 22px", borderRadius: "0 0 20px 20px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "#ffffff08" }} />
        <div style={{ position: "absolute", bottom: -20, left: -20, width: 80, height: 80, borderRadius: "50%", background: "#ffffff06" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "relative", zIndex: 1 }}>
          <div>
            <div style={{ fontSize: 10, color: "#86EFAC", fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>Jurnal Proteksi Tanaman</div>
            <h1 style={{ fontSize: 20, fontWeight: 900, color: "#fff", margin: 0, letterSpacing: -0.5 }}>Editor Dashboard</h1>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {ojsUrl && <a href={ojsUrl} target="_blank" rel="noopener" style={{ background: "#ffffff18", borderRadius: 8, padding: "6px 10px", color: "#E2E8F0", fontSize: 10, textDecoration: "none", fontWeight: 700, letterSpacing: 0.3, border: "1px solid #ffffff15" }}>🌐 OJS</a>}
            {(stats.overdue > 0 || stats.urgent > 0) && (
              <div style={{ background: stats.overdue > 0 ? "#DC2626" : "#B45309", borderRadius: 8, padding: "6px 10px", color: "#fff", fontSize: 10, fontWeight: 800, animation: "pulse 2s infinite" }}>
                🔔 {stats.overdue > 0 ? `${stats.overdue} overdue` : `${stats.urgent} segera`}
              </div>
            )}
          </div>
        </div>
        {/* Quick stats row */}
        <div style={{ display: "flex", gap: 6, marginTop: 16, position: "relative", zIndex: 1 }}>
          {[
            { icon: "📥", val: stats.submitted, lbl: "New", key: "submitted" },
            { icon: "🔍", val: stats.in_review, lbl: "Review", key: "in_review" },
            { icon: "✏️", val: stats.revision, lbl: "Revisi", key: "revision" },
            { icon: "✅", val: stats.accepted, lbl: "Accept", key: "accepted" },
            { icon: "🎉", val: stats.published, lbl: "Publish", key: "published" },
          ].map((s, i) => (
            <div key={i} onClick={() => { setTab("articles"); setFilter(s.key); }} style={{ flex: 1, background: "#ffffff12", borderRadius: 10, padding: "8px 4px", textAlign: "center", cursor: "pointer", border: "1px solid #ffffff08", transition: "background .15s" }}
              onMouseEnter={e => e.currentTarget.style.background = "#ffffff22"}
              onMouseLeave={e => e.currentTarget.style.background = "#ffffff12"}>
              <div style={{ fontSize: 14 }}>{s.icon}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#fff" }}>{s.val}</div>
              <div style={{ fontSize: 9, color: "#94A3B8", fontWeight: 600 }}>{s.lbl}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{ padding: "14px 14px 0" }}>

        {/* ===== HOME ===== */}
        {tab === "home" && (
          <div style={{ animation: "fadein .25s" }}>
            {/* Action Buttons */}
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <Btn primary style={{ flex: 1 }} onClick={() => setAddOpen(true)}>➕ Tambah Artikel</Btn>
              <Btn style={{ flex: 1 }} onClick={() => setBulkOpen(true)}>📋 Bulk Import</Btn>
            </div>

            {/* Summary Card */}
            <div style={{ background: "var(--surface)", border: "1px solid var(--bd)", borderRadius: 14, padding: 16, marginBottom: 14 }}>
              <h3 style={{ fontSize: 13, fontWeight: 800, marginBottom: 10, color: "var(--ink)" }}>📈 Ringkasan</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                {[
                  { v: stats.total, l: "Total", c: "var(--accent)" },
                  { v: stats.total > 0 ? Math.round((stats.accepted + stats.published) / stats.total * 100) + "%" : "0%", l: "Accept Rate", c: "#047857" },
                  { v: stats.overdue, l: "Overdue", c: "#DC2626" },
                ].map((x, i) => (
                  <div key={i} style={{ background: "var(--bg)", borderRadius: 10, padding: "10px 8px", textAlign: "center" }}>
                    <div style={{ fontSize: 20, fontWeight: 900, color: x.c }}>{x.v}</div>
                    <div style={{ fontSize: 10, color: "var(--dim)", fontWeight: 600 }}>{x.l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Alerts */}
            {(stats.overdue > 0 || stats.urgent > 0) && (
              <div style={{ marginBottom: 14 }}>
                <h3 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, color: "#DC2626" }}>⚠️ Perlu Perhatian</h3>
                {articles.filter(a => {
                  const d = daysTo(a.reviewDeadline);
                  return d !== null && d <= 3 && ["in_review", "submitted"].includes(a.status);
                }).sort((a, b) => daysTo(a.reviewDeadline) - daysTo(b.reviewDeadline)).map(a => (
                  <Card key={a.id} art={a} onEdit={setEditArt} onMsg={setMsgArt} onDel={del} />
                ))}
              </div>
            )}

            {/* Recent */}
            <h3 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, color: "var(--ink)" }}>🕐 Artikel Terbaru</h3>
            {articles.slice(0, 5).map(a => <Card key={a.id} art={a} onEdit={setEditArt} onMsg={setMsgArt} onDel={del} />)}
            {articles.length === 0 && (
              <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--dim)" }}>
                <div style={{ fontSize: 44, marginBottom: 10 }}>📋</div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>Belum ada artikel</div>
                <div style={{ fontSize: 12, marginTop: 6 }}>Tekan "Tambah Artikel" atau "Bulk Import" untuk mulai</div>
              </div>
            )}
          </div>
        )}

        {/* ===== ARTICLES ===== */}
        {tab === "articles" && (
          <div style={{ animation: "fadein .25s" }}>
            <input placeholder="🔍 Cari judul, penulis, reviewer..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "1px solid var(--bd)", fontSize: 13, background: "var(--surface)", color: "var(--ink)", outline: "none", boxSizing: "border-box", marginBottom: 10, fontFamily: "inherit" }} />
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 12 }}>
              <Pill active={filter === "all"} onClick={() => setFilter("all")} count={stats.total}>Semua</Pill>
              {Object.entries(STATUS).map(([k, v]) => (
                <Pill key={k} active={filter === k} onClick={() => setFilter(k)} count={stats[k]}>{v.icon}</Pill>
              ))}
              {(stats.overdue + stats.urgent > 0) && <Pill active={filter === "alert"} onClick={() => setFilter("alert")} count={stats.overdue + stats.urgent}>⚠️</Pill>}
            </div>
            <div style={{ fontSize: 11, color: "var(--dim)", marginBottom: 8 }}>{list.length} artikel</div>
            {list.map(a => <Card key={a.id} art={a} onEdit={setEditArt} onMsg={setMsgArt} onDel={del} />)}
            {list.length === 0 && <div style={{ textAlign: "center", padding: 30, color: "var(--dim)", fontSize: 13 }}>Tidak ada artikel ditemukan</div>}
          </div>
        )}

        {/* ===== MESSAGES / TEMPLATES ===== */}
        {tab === "messages" && (
          <div style={{ animation: "fadein .25s" }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>💬 Template Pesan Cepat</h3>
            <p style={{ fontSize: 11, color: "var(--dim)", marginBottom: 14, lineHeight: 1.6 }}>Klik "Salin" lalu paste langsung di OJS Discussion. Variabel otomatis terisi saat kirim dari halaman artikel.</p>
            {Object.entries(TEMPLATES).map(([key, tpl]) => (
              <TemplateCard key={key} tpl={tpl} onCopy={() => { navigator.clipboard.writeText(tpl.body); notify("Template disalin! 📋"); }} />
            ))}
          </div>
        )}

        {/* ===== SETTINGS ===== */}
        {tab === "settings" && (
          <div style={{ animation: "fadein .25s" }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 14 }}>⚙️ Pengaturan</h3>

            <div style={{ background: "var(--surface)", border: "1px solid var(--bd)", borderRadius: 14, padding: 16, marginBottom: 14 }}>
              <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>🌐 URL Website OJS</h4>
              <Field placeholder="https://jpt.faperta.unand.ac.id" value={ojsUrl} onChange={e => setOjsUrl(e.target.value)} />
              <Btn primary sm onClick={() => notify("URL tersimpan ✅")}>Simpan</Btn>
            </div>

            <div style={{ background: "var(--surface)", border: "1px solid var(--bd)", borderRadius: 14, padding: 16, marginBottom: 14 }}>
              <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>📋 Import & Export</h4>
              <p style={{ fontSize: 11, color: "var(--dim)", lineHeight: 1.6, marginBottom: 10 }}>
                Import dari spreadsheet atau export data ke CSV.
              </p>
              <div style={{ display: "flex", gap: 6 }}>
                <Btn sm onClick={() => setBulkOpen(true)}>📋 Bulk Import</Btn>
                <Btn sm onClick={exportCSV}>📁 Export CSV</Btn>
              </div>
            </div>

            <div style={{ background: "var(--surface)", border: "1px solid var(--bd)", borderRadius: 14, padding: 16, marginBottom: 14 }}>
              <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>📊 Statistik</h4>
              <div style={{ fontSize: 12, color: "var(--dim)", lineHeight: 2 }}>
                <div>Total Artikel: <strong style={{ color: "var(--ink)" }}>{stats.total}</strong></div>
                <div>Submitted: <strong>{stats.submitted}</strong> · In Review: <strong>{stats.in_review}</strong> · Revisi: <strong>{stats.revision}</strong></div>
                <div>Accepted: <strong style={{ color: "#047857" }}>{stats.accepted}</strong> · Rejected: <strong style={{ color: "#DC2626" }}>{stats.rejected}</strong> · Published: <strong style={{ color: "#0891B2" }}>{stats.published}</strong></div>
                <div>Accept Rate: <strong style={{ color: "#047857" }}>{stats.total > 0 ? Math.round((stats.accepted + stats.published) / stats.total * 100) : 0}%</strong></div>
              </div>
            </div>

            <div style={{ background: "var(--surface)", border: "1px solid var(--bd)", borderRadius: 14, padding: 16, marginBottom: 14 }}>
              <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>📱 Install sebagai Aplikasi</h4>
              <p style={{ fontSize: 11, color: "var(--dim)", lineHeight: 1.6 }}>
                Buka website ini di Chrome HP Anda, lalu ketuk menu (⋮) → "Add to Home screen" atau "Install app". Dashboard akan muncul seperti aplikasi biasa di HP Anda!
              </p>
            </div>

            <div style={{ background: "var(--surface)", border: "1px solid var(--bd)", borderRadius: 14, padding: 16 }}>
              <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, color: "#DC2626" }}>⚠️ Reset Data</h4>
              <p style={{ fontSize: 11, color: "var(--dim)", marginBottom: 10 }}>Hapus semua data artikel.</p>
              <Btn danger sm onClick={() => {
                if (confirm("Yakin hapus semua data? Tidak bisa di-undo!")) {
                  setArticles([]);
                  storage.del("jpt-dashboard-v2");
                  notify("Data direset 🗑️");
                }
              }}>Reset Semua Data</Btn>
            </div>
          </div>
        )}
      </div>

      {/* ── FAB ── */}
      <button onClick={() => setAddOpen(true)} style={{ position: "fixed", bottom: 76, right: 18, width: 50, height: 50, borderRadius: "50%", background: "linear-gradient(135deg, #064E3B, #0C4A6E)", color: "#fff", border: "none", fontSize: 24, cursor: "pointer", boxShadow: "0 4px 16px #0C4A6E44", zIndex: 900, display: "flex", alignItems: "center", justifyContent: "center" }}
        onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
        onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}>+</button>

      {/* ── Bottom Nav ── */}
      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 520, background: "var(--surface)", borderTop: "1px solid var(--bd)", display: "flex", zIndex: 800, paddingBottom: "env(safe-area-inset-bottom)" }}>
        {navItems.map(n => (
          <button key={n.id} onClick={() => { setTab(n.id); if (n.id !== "articles") setFilter("all"); }} style={{ flex: 1, padding: "8px 0 6px", background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 1, color: tab === n.id ? "var(--accent)" : "var(--dim)", transition: "color .12s" }}>
            <span style={{ fontSize: 17 }}>{n.icon}</span>
            <span style={{ fontSize: 9, fontWeight: 700 }}>{n.name}</span>
            {tab === n.id && <div style={{ width: 16, height: 2.5, borderRadius: 2, background: "var(--accent)", marginTop: 1 }} />}
          </button>
        ))}
      </div>

      {/* ── Add Modal ── */}
      <Modal open={addOpen || !!editArt} onClose={() => { setAddOpen(false); setEditArt(null); }} title={editArt ? "Edit Artikel" : "Tambah Artikel"}>
        <ArticleForm art={editArt} onSubmit={editArt ? update : add} onCancel={() => { setAddOpen(false); setEditArt(null); }} />
      </Modal>

      {/* ── Bulk Import Modal ── */}
      <Modal open={bulkOpen} onClose={() => setBulkOpen(false)} title="📋 Bulk Import Artikel" wide>
        <BulkImportForm onImport={bulkImport} onCancel={() => setBulkOpen(false)} />
      </Modal>

      {/* ── Message Modal ── */}
      <Modal open={!!msgArt} onClose={() => setMsgArt(null)} title="💬 Kirim Pesan" wide>
        {msgArt && <MessageComposer art={msgArt} onDone={(msg) => { navigator.clipboard.writeText(msg); notify("Pesan disalin! 📋 Paste di OJS Discussion"); setMsgArt(null); }} />}
      </Modal>
    </div>
  );
}

// ── Template Card ──
function TemplateCard({ tpl, onCopy }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--bd)", borderRadius: 12, marginBottom: 8, overflow: "hidden" }}>
      <div onClick={() => setOpen(!open)} style={{ padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>{tpl.label}</span>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <Btn sm primary onClick={e => { e.stopPropagation(); onCopy(); }}>📋 Salin</Btn>
          <span style={{ fontSize: 12, color: "var(--dim)", transition: "transform .15s", transform: open ? "rotate(180deg)" : "none" }}>▼</span>
        </div>
      </div>
      {open && (
        <div style={{ padding: "0 14px 14px", animation: "fadein .2s" }}>
          <pre style={{ fontSize: 12, color: "var(--dim)", whiteSpace: "pre-wrap", lineHeight: 1.6, background: "var(--bg)", padding: 12, borderRadius: 8, margin: 0, fontFamily: "inherit" }}>{tpl.body}</pre>
        </div>
      )}
    </div>
  );
}

// ── Article Form ──
function ArticleForm({ art, onSubmit, onCancel }) {
  const [f, setF] = useState({
    title: art?.title || "", author: art?.author || "", authorEmail: art?.authorEmail || "",
    status: art?.status || "submitted", submissionDate: art?.submissionDate || today(),
    reviewer: art?.reviewer || "", reviewerEmail: art?.reviewerEmail || "",
    reviewDeadline: art?.reviewDeadline || "", notes: art?.notes || "",
  });
  const set = (k) => (e) => setF(p => ({ ...p, [k]: e.target.value }));
  return (
    <div>
      <Field label="Judul Artikel *" value={f.title} onChange={set("title")} placeholder="Judul lengkap artikel" />
      <Field label="Penulis *" value={f.author} onChange={set("author")} placeholder="Nama penulis utama" />
      <Field label="Email Penulis" value={f.authorEmail} onChange={set("authorEmail")} placeholder="email@unand.ac.id" type="email" />
      <Field label="Status">
        <select value={f.status} onChange={set("status")} style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid var(--bd)", fontSize: 13, background: "var(--surface)", color: "var(--ink)", fontFamily: "inherit" }}>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
        </select>
      </Field>
      <Field label="Tanggal Submission" value={f.submissionDate} onChange={set("submissionDate")} type="date" />
      <Field label="Reviewer" value={f.reviewer} onChange={set("reviewer")} placeholder="Nama reviewer" />
      <Field label="Email Reviewer" value={f.reviewerEmail} onChange={set("reviewerEmail")} placeholder="reviewer@unand.ac.id" type="email" />
      <Field label="Deadline Review" value={f.reviewDeadline} onChange={set("reviewDeadline")} type="date" />
      <Field label="Catatan">
        <textarea value={f.notes} onChange={set("notes")} placeholder="Catatan tambahan..." rows={3} style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid var(--bd)", fontSize: 13, background: "var(--surface)", color: "var(--ink)", fontFamily: "inherit", resize: "vertical", outline: "none", boxSizing: "border-box" }} />
      </Field>
      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        <Btn primary style={{ flex: 1 }} onClick={() => { if (!f.title || !f.author) return alert("Judul dan penulis wajib diisi!"); onSubmit({ ...art, ...f }); }}>
          {art ? "💾 Simpan" : "➕ Tambah"}
        </Btn>
        <Btn onClick={onCancel}>Batal</Btn>
      </div>
    </div>
  );
}

// ── Bulk Import Form ──
function BulkImportForm({ onImport, onCancel }) {
  const [text, setText] = useState("");
  return (
    <div>
      <div style={{ background: "var(--bg)", borderRadius: 10, padding: 14, marginBottom: 12, border: "1px solid var(--bd)" }}>
        <h4 style={{ fontSize: 12, fontWeight: 800, marginBottom: 6, color: "var(--accent)" }}>📖 Cara Pakai:</h4>
        <ol style={{ fontSize: 11, color: "var(--dim)", lineHeight: 1.8, paddingLeft: 18, margin: 0 }}>
          <li>Buka spreadsheet rekap artikel Anda (Excel / Google Sheets)</li>
          <li>Select baris data yang ingin diimport</li>
          <li>Copy (Ctrl+C) lalu paste di kotak bawah</li>
          <li>Klik "Import"</li>
        </ol>
        <div style={{ fontSize: 10, color: "var(--dim)", marginTop: 8, fontWeight: 600 }}>
          Urutan kolom: Judul | Penulis | Email | Status | Tgl Submit | Reviewer | Email Reviewer | Deadline | Catatan
        </div>
        <div style={{ fontSize: 10, color: "var(--dim)", marginTop: 2 }}>
          Status yang valid: submitted, in_review, revision, accepted, rejected, published
        </div>
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--dim)", marginBottom: 4, letterSpacing: 0.5, textTransform: "uppercase" }}>Paste Data Di Sini</label>
        <textarea value={text} onChange={e => setText(e.target.value)} placeholder={BULK_EXAMPLE} rows={8} style={{ width: "100%", padding: 12, borderRadius: 8, border: "1px solid var(--bd)", fontSize: 12, background: "var(--surface)", color: "var(--ink)", fontFamily: "'Courier New', monospace", resize: "vertical", outline: "none", boxSizing: "border-box", lineHeight: 1.6 }} />
      </div>
      {text.trim() && (
        <div style={{ fontSize: 11, color: "var(--accent)", marginBottom: 10, fontWeight: 600 }}>
          📊 {text.trim().split("\n").filter(l => l.trim()).length} baris terdeteksi
        </div>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <Btn primary style={{ flex: 1 }} onClick={() => { if (!text.trim()) return alert("Paste data dulu!"); onImport(text); }}>📥 Import {text.trim() ? `(${text.trim().split("\n").filter(l => l.trim()).length} artikel)` : ""}</Btn>
        <Btn onClick={onCancel}>Batal</Btn>
      </div>
    </div>
  );
}

// ── Message Composer (per article) ──
function MessageComposer({ art, onDone }) {
  const [selKey, setSelKey] = useState("welcome");
  const tpl = TEMPLATES[selKey];
  const filled = tpl.body
    .replace(/{author}/g, art.author || "[Nama Penulis]")
    .replace(/{title}/g, art.title || "[Judul Artikel]")
    .replace(/{reviewer}/g, art.reviewer || "[Nama Reviewer]")
    .replace(/{deadline}/g, art.reviewDeadline ? fmtDate(art.reviewDeadline) : "[Deadline]");

  return (
    <div>
      <div style={{ background: "var(--bg)", borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 12, color: "var(--dim)" }}>
        <strong style={{ color: "var(--ink)" }}>{art.title}</strong><br />
        👤 {art.author} {art.reviewer && `· 🔍 ${art.reviewer}`}
      </div>
      <Field label="Pilih Template">
        <select value={selKey} onChange={e => setSelKey(e.target.value)} style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid var(--bd)", fontSize: 13, background: "var(--surface)", color: "var(--ink)", fontFamily: "inherit" }}>
          {Object.entries(TEMPLATES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </Field>
      <div style={{ background: "var(--bg)", borderRadius: 10, padding: 14, marginBottom: 12, border: "1px solid var(--bd)" }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--accent)", marginBottom: 6 }}>Subject: {tpl.subject}</div>
        <pre style={{ fontSize: 12, whiteSpace: "pre-wrap", lineHeight: 1.6, margin: 0, fontFamily: "inherit", color: "var(--ink)" }}>{filled}</pre>
      </div>
      <p style={{ fontSize: 10, color: "var(--dim)", marginBottom: 10, lineHeight: 1.5 }}>✨ Variabel otomatis terisi dari data artikel. Salin lalu paste di Pre-Review Discussion OJS.</p>
      <Btn primary style={{ width: "100%" }} onClick={() => onDone(filled)}>📋 Salin & Paste ke OJS</Btn>
    </div>
  );
}
