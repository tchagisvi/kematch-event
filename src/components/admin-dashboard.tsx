"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatEUR } from "@/lib/money";
import { whatsappUrl } from "@/lib/notify";
import { ORDER_STATUSES, type OrderRecord, type OrderStatus } from "@/lib/order";
import { QUOTE_STATUSES, type QuoteRecord, type QuoteStatus } from "@/lib/quote";
import type { DashboardStats } from "@/lib/stats";
import { MESSAGE_STATUSES, type ContactMessage, type MessageStatus } from "@/lib/contact";
import { translate } from "@/lib/i18n";
import { BarChart, HistoryTable } from "./admin-charts";
import { PasswordInput } from "./password-input";

// Admin area: French only (used by the owner).
const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) => translate("fr", key, vars);

const QUOTE_LABELS: Record<QuoteStatus, string> = {
  pending: "En attente",
  under_review: "En cours d'étude",
  quoted: "Devis envoyé",
  accepted: "Accepté",
  rejected: "Refusé",
  cancelled: "Annulé",
};

interface Data {
  orders: OrderRecord[];
  quotes: QuoteRecord[];
  messages: ContactMessage[];
  stats: DashboardStats;
  storage: "postgres" | "memory";
}

type Notice = { kind: "ok" | "error"; text: string } | null;

const time = (d: Date) => d.toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function AdminDashboard() {
  const [session, setSession] = useState<{ authenticated: boolean; configured: boolean } | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<"overview" | "orders" | "quotes" | "messages">("overview");
  const [loading, setLoading] = useState(false);
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = useCallback((n: Notice) => {
    setNotice(n);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 4000);
  }, []);

  const load = useCallback(async (manual = false) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/data?t=${Date.now()}`, { cache: "no-store" });
      if (res.status === 401) {
        setSession((s) => (s ? { ...s, authenticated: false } : s));
        setLoginError("Session expirée : reconnectez-vous.");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
      setLastLoaded(new Date());
      if (manual) notify({ kind: "ok", text: "Données actualisées ✓" });
    } catch {
      notify({ kind: "error", text: "Impossible de charger les données. Vérifiez votre connexion." });
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((s) => {
        setSession(s);
        if (s.authenticated) load();
      });
  }, [load]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setPassword("");
      setSession((s) => ({ configured: s?.configured ?? true, authenticated: true }));
      load();
    } else {
      setLoginError(res.status === 429 ? "Trop de tentatives, réessayez dans 15 minutes." : res.status === 503 ? "ADMIN_PASSWORD n'est pas configuré sur le serveur." : "Mot de passe incorrect.");
    }
  };

  const logout = async () => {
    await fetch("/api/admin/session", { method: "DELETE" });
    setSession((s) => (s ? { ...s, authenticated: false } : s));
    setData(null);
  };

  /** Optimistic update: the screen changes at once, then the server confirms (or we roll back). */
  const patch = async (body: { type: "order" | "quote" | "message"; reference: string } & Record<string, unknown>, successText: string) => {
    const previous = data;
    if (data) {
      setData({
        ...data,
        orders: body.type === "order" ? data.orders.map((o) => (o.reference === body.reference ? { ...o, status: body.status as OrderStatus } : o)) : data.orders,
        quotes:
          body.type === "quote"
            ? data.quotes.map((q) =>
                q.reference === body.reference
                  ? {
                      ...q,
                      ...(body.status ? { status: body.status as QuoteStatus } : {}),
                      ...(body.quotedCents !== undefined ? { quotedCents: (body.quotedCents as number | null) ?? undefined } : {}),
                      ...(body.adminNote !== undefined ? { adminNote: body.adminNote as string } : {}),
                    }
                  : q,
              )
            : data.quotes,
        messages:
          body.type === "message"
            ? data.messages.map((m) => (m.reference === body.reference ? { ...m, status: body.status as MessageStatus } : m))
            : data.messages,
      });
    }
    try {
      const res = await fetch("/api/admin/data", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.status === 401) {
        setData(previous);
        setSession((s) => (s ? { ...s, authenticated: false } : s));
        setLoginError("Session expirée : reconnectez-vous puis recommencez.");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      notify({ kind: "ok", text: successText });
      await load(); // refresh KPIs and charts from the database
    } catch {
      setData(previous);
      notify({ kind: "error", text: "La modification n'a pas été enregistrée. Réessayez." });
    }
  };

  if (!session) return <p className="p-10 text-center">Chargement…</p>;

  if (!session.authenticated) {
    return (
      <section className="mx-auto max-w-sm px-4 py-20">
        <h1 className="text-center font-serif text-4xl text-terracotta">Admin</h1>
        {!session.configured && (
          <p className="mt-4 rounded-xl bg-peach/40 p-3 text-sm">
            Définissez la variable d&apos;environnement <code>ADMIN_PASSWORD</code> (8 caractères minimum) pour activer l&apos;espace admin.
          </p>
        )}
        <form onSubmit={login} className="mt-8 space-y-4 rounded-3xl border border-copper/20 bg-card p-6">
          <label className="block text-sm font-medium">
            Mot de passe
            <PasswordInput value={password} onChange={setPassword} />
          </label>
          {loginError && <p className="text-sm text-terracotta" role="alert">{loginError}</p>}
          <button className="w-full rounded-full bg-terracotta px-6 py-3 font-medium text-white">Se connecter</button>
        </form>
      </section>
    );
  }

  if (!data) return <p className="p-10 text-center">Chargement des données…</p>;
  const { stats } = data;
  const maxStatus = Math.max(1, ...Object.values(stats.statusDistribution));

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl text-terracotta">Tableau de bord</h1>
          <p className="text-sm text-brown/60">
            Stockage : {data.storage === "postgres" ? "PostgreSQL (Neon)" : "mémoire (développement — données perdues au redémarrage)"}
            {lastLoaded && <> · Dernière actualisation : {time(lastLoaded)}</>}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => load(true)} disabled={loading} className="rounded-full border border-copper/40 px-4 py-2 text-sm disabled:opacity-60">
            <span className={loading ? "inline-block animate-spin" : "inline-block"} aria-hidden="true">↻</span> {loading ? "Actualisation…" : "Actualiser"}
          </button>
          <button onClick={logout} className="rounded-full border border-terracotta px-4 py-2 text-sm text-terracotta">Se déconnecter</button>
        </div>
      </div>

      {notice && (
        <p role="status" className={`fixed bottom-6 right-6 z-50 rounded-2xl px-5 py-3 text-sm font-medium shadow-xl ${notice.kind === "ok" ? "bg-green-700 text-white" : "bg-terracotta text-white"}`}>
          {notice.text}
        </p>
      )}

      <div role="tablist" className="mt-6 flex flex-wrap gap-2">
        {([["overview", "Vue d'ensemble"], ["orders", `Commandes (${data.orders.length})`], ["quotes", `Devis (${data.quotes.length})`], ["messages", `Messages (${data.messages.filter((m) => m.status === "new").length} nouveaux)`]] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`rounded-full border px-4 py-2 text-sm ${tab === id ? "border-terracotta bg-terracotta text-white" : "border-copper/40 bg-card"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="mt-8 space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {[
              ["Ventes totales", formatEUR(stats.totalSalesCents)],
              ["Chiffre du mois", formatEUR(stats.monthRevenueCents)],
              ["Commandes", String(stats.orderCount)],
              ["Panier moyen", formatEUR(stats.averageOrderCents)],
              ["Devis à traiter", `${stats.pendingQuotes} / ${stats.quoteCount}`],
              ["Devis acceptés", stats.conversionPercent === null ? "—" : `${stats.conversionPercent} %`],
              ["Messages non traités", String(data.messages.filter((m) => m.status === "new").length)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-3xl border border-copper/20 bg-card p-5">
                <p className="text-xs uppercase tracking-widest text-copper">{label}</p>
                <p className="mt-2 font-serif text-3xl text-terracotta">{value}</p>
              </div>
            ))}
          </div>

          <div>
            <h2 className="font-serif text-2xl">Historique des 6 derniers mois</h2>
            <p className="text-sm text-brown/60">Calculé à partir des commandes et devis enregistrés (commandes annulées exclues).</p>
            <div className="mt-4 grid gap-6 lg:grid-cols-3">
              <BarChart title="Chiffre d'affaires" data={stats.history} value={(m) => m.revenueCents} format={(v) => formatEUR(v)} />
              <BarChart title="Commandes" data={stats.history} value={(m) => m.orders} />
              <BarChart title="Demandes de devis" data={stats.history} value={(m) => m.quotes} />
            </div>
            <div className="mt-6"><HistoryTable data={stats.history} /></div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-3xl border border-copper/20 bg-card p-5">
              <p className="font-serif text-xl">Statut des commandes</p>
              <ul className="mt-4 space-y-2 text-sm">
                {ORDER_STATUSES.map((s) => (
                  <li key={s}>
                    <div className="flex justify-between"><span>{t(`status.${s}`)}</span><span>{stats.statusDistribution[s]}</span></div>
                    <div className="mt-1 h-2 rounded-full bg-peach/30"><div className="h-2 rounded-full bg-coral" style={{ width: `${(stats.statusDistribution[s] / maxStatus) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-copper/20 bg-card p-5">
              <p className="font-serif text-xl">Produits les plus commandés</p>
              {stats.topProducts.length ? (
                <ol className="mt-4 space-y-2 text-sm">
                  {stats.topProducts.map((p, i) => <li key={p.label} className="flex justify-between gap-2"><span>{i + 1}. {p.label}</span><span className="font-semibold">{p.qty}</span></li>)}
                </ol>
              ) : <p className="mt-4 text-sm text-brown/60">Aucune commande pour l&apos;instant.</p>}
            </div>
            <div className="rounded-3xl border border-copper/20 bg-card p-5">
              <p className="font-serif text-xl">Événements à venir</p>
              {stats.upcomingEvents.length ? (
                <ul className="mt-4 space-y-2 text-sm">
                  {stats.upcomingEvents.map((e) => <li key={e.reference} className="flex justify-between gap-2"><span>{e.date} · {e.label}</span><span className="text-xs text-brown/60">{e.reference}</span></li>)}
                </ul>
              ) : <p className="mt-4 text-sm text-brown/60">Rien de prévu.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="mt-8 space-y-4">
          {data.orders.length === 0 && <p className="text-brown/60">Aucune commande.</p>}
          {data.orders.map((o) => (
            <OrderCard key={o.reference} order={o} onStatus={(status) => patch({ type: "order", reference: o.reference, status }, `Commande ${o.reference} : ${t(`status.${status}`)} ✓`)} />
          ))}
        </div>
      )}

      {tab === "messages" && (
        <div className="mt-8 space-y-4">
          {data.messages.length === 0 && <p className="text-brown/60">Aucun message.</p>}
          {data.messages.map((m) => (
            <MessageCard key={m.reference} message={m} onStatus={(status) => patch({ type: "message", reference: m.reference, status }, `Message ${m.reference} : ${MESSAGE_LABELS[status]} ✓`)} />
          ))}
        </div>
      )}

      {tab === "quotes" && (
        <div className="mt-8 space-y-4">
          {data.quotes.length === 0 && <p className="text-brown/60">Aucune demande de devis.</p>}
          {data.quotes.map((q) => (
            <QuoteCard key={q.reference} quote={q} onPatch={(body, text) => patch({ type: "quote", reference: q.reference, ...body }, text)} onReload={load} />
          ))}
        </div>
      )}
    </section>
  );
}

const MESSAGE_LABELS: Record<MessageStatus, string> = { new: "Nouveau", answered: "Répondu", archived: "Archivé" };

function MessageCard({ message: m, onStatus }: { message: ContactMessage; onStatus: (s: MessageStatus) => void }) {
  return (
    <article className={`rounded-3xl border bg-card p-5 ${m.status === "new" ? "border-coral" : "border-copper/20"}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold">{m.status === "new" && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-coral" aria-hidden="true" />}{m.reference}</span>
        <span>{m.name}</span>
        <span className="rounded-full bg-peach/30 px-3 py-0.5 text-xs">{t(`subject.${m.subject}`)}</span>
        <span className="text-xs text-brown/60">{new Date(m.createdAt).toLocaleString("fr-BE")}</span>
        <label className="text-sm">
          <span className="sr-only">Statut du message {m.reference}</span>
          <select value={m.status} onChange={(e) => onStatus(e.target.value as MessageStatus)} className="rounded-lg border border-copper/40 bg-card px-2 py-1 text-sm">
            {MESSAGE_STATUSES.map((s) => <option key={s} value={s}>{MESSAGE_LABELS[s]}</option>)}
          </select>
        </label>
      </div>
      <p className="mt-4 whitespace-pre-line border-t border-copper/15 pt-4 text-sm">{m.message}</p>
      <p className="mt-3 text-xs text-brown/60">📧 {m.email}{m.phone && ` · 📞 ${m.phone}`}{m.orderReference && ` · Réf. ${m.orderReference}`}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.email)}&su=${encodeURIComponent(`Re: votre message à KEMATCH EVENT (${m.reference})`)}&body=${encodeURIComponent(`Bonjour ${m.name},\n\nMerci pour votre message.\n\n\nKEMATCH EVENT — Moments mémorables ensemble`)}`}
          target="_blank" rel="noopener noreferrer" onClick={() => m.status === "new" && onStatus("answered")}
          className="rounded-full border border-terracotta px-4 py-1.5 text-terracotta">Répondre (Gmail)</a>
        {m.phone && (
          <a href={whatsappUrl(m.phone, `Bonjour ${m.name}, KEMATCH EVENT suite à votre message ${m.reference} : `)} target="_blank" rel="noopener noreferrer"
            onClick={() => m.status === "new" && onStatus("answered")}
            className="rounded-full bg-[#25D366] px-4 py-1.5 text-white">WhatsApp</a>
        )}
      </div>
    </article>
  );
}

function OrderCard({ order: o, onStatus }: { order: OrderRecord; onStatus: (s: OrderStatus) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="rounded-3xl border border-copper/20 bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold">{o.reference}</span>
        <span>{o.customer.name}</span>
        <span className="text-sm">{o.zone === "pickup" ? "Retrait" : "Livraison"} le {o.date}</span>
        <span className="font-semibold text-terracotta">{formatEUR(o.totals.totalCents)}</span>
        <label className="flex items-center gap-2 text-sm">
          <span className="sr-only">Statut de la commande {o.reference}</span>
          <select value={o.status} onChange={(e) => onStatus(e.target.value as OrderStatus)} className="rounded-lg border border-copper/40 bg-card px-2 py-1 text-sm">
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
          </select>
        </label>
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="text-sm text-terracotta underline">
          {open ? "Masquer" : "Détails"}
        </button>
      </div>
      {open && (
        <div className="mt-4 grid gap-4 border-t border-copper/15 pt-4 text-sm md:grid-cols-2">
          <div>
            <p>📧 {o.customer.email} · 📞 {o.customer.phone}</p>
            {o.zone !== "pickup" && <p>📍 {o.address.street}, {o.address.postalCode} {o.address.city}</p>}
            <p>🕒 {t(`slot.${o.slot}`)} · créée le {new Date(o.createdAt).toLocaleString("fr-BE")}</p>
            {o.notes && <p className="mt-2 italic">« {o.notes} »</p>}
            <a href={whatsappUrl(o.customer.phone, `Bonjour ${o.customer.name}, KEMATCH EVENT au sujet de votre commande ${o.reference} : `)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-terracotta underline">Répondre sur WhatsApp</a>
          </div>
          <ul className="space-y-1">
            {o.lines.map((l, i) => <li key={i} className="flex justify-between gap-2"><span>{l.label} × {l.qty}{l.detail && <span className="block text-xs text-brown/60">{l.detail}</span>}</span><span>{formatEUR(l.totalCents)}</span></li>)}
            {o.totals.discountCents > 0 && <li className="flex justify-between text-terracotta"><span>Remise {o.promoCode}</span><span>−{formatEUR(o.totals.discountCents)}</span></li>}
            <li className="flex justify-between"><span>Livraison</span><span>{formatEUR(o.totals.deliveryCents)}</span></li>
            <li className="flex justify-between font-semibold"><span>Total</span><span>{formatEUR(o.totals.totalCents)}</span></li>
          </ul>
        </div>
      )}
    </article>
  );
}

function QuoteCard({ quote: q, onPatch, onReload }: { quote: QuoteRecord; onPatch: (b: Record<string, unknown>, text: string) => void; onReload: () => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(q.adminNote ?? "");
  const [error, setError] = useState("");
  // Editable detailed quote: the saved lines, otherwise the automatic estimate as a starting point.
  const initialLines = (): EditLine[] =>
    (q.quoteLines?.length
      ? q.quoteLines
      : (q.estimate?.lines ?? [])
          .filter((l) => !l.included)
          .map((l) => ({ label: l.labelKey ? t(l.labelKey, l.labelVars) : (l.label ?? ""), detail: l.detail, amountCents: l.amountCents }))
    ).map((l) => ({ label: l.label, detail: l.detail ?? "", amount: (l.amountCents / 100).toFixed(2).replace(".", ",") }));
  const [lines, setLines] = useState<EditLine[]>(initialLines);

  const toCents = (s: string) => {
    const v = s.trim().replace(/\s/g, "").replace(",", ".");
    if (v === "") return 0;
    const n = Math.round(Number(v) * 100);
    return Number.isFinite(n) && n >= 0 ? n : NaN;
  };
  const totalCents = lines.reduce((s, l) => s + (toCents(l.amount) || 0), 0);
  const setLine = (i: number, patch: Partial<EditLine>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const buildPayload = () => {
    const payload = lines
      .filter((l) => l.label.trim() !== "" || l.amount.trim() !== "")
      .map((l) => ({ label: l.label.trim() || "Prestation", detail: l.detail.trim() || undefined, amountCents: toCents(l.amount) }));
    if (payload.some((l) => Number.isNaN(l.amountCents))) {
      setError("Un montant est invalide (ex. : 350 ou 350,50).");
      return null;
    }
    setError("");
    return payload;
  };

  const save = (sendToCustomer: boolean) => {
    const payload = buildPayload();
    if (!payload) return;
    onPatch(
      { lines: payload, adminNote: note, ...(sendToCustomer ? { status: "quoted" } : {}) },
      sendToCustomer ? `Devis ${q.reference} envoyé au client ✓` : `Devis ${q.reference} enregistré ✓`,
    );
  };

  // Save the quote as "sent", then email the PDF to the customer (Resend).
  const [mailing, setMailing] = useState(false);
  const [mailResult, setMailResult] = useState<{ ok: boolean; text: string } | null>(null);
  const emailPdf = async () => {
    const payload = buildPayload();
    if (!payload) return;
    setMailing(true);
    setMailResult(null);
    try {
      const saved = await fetch("/api/admin/data", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "quote", reference: q.reference, lines: payload, adminNote: note, status: "quoted" }),
      });
      if (!saved.ok) throw new Error("save");
      const res = await fetch("/api/admin/quotes/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: q.reference }),
      });
      const json = await res.json().catch(() => ({}));
      if (json.sent) {
        setMailResult({ ok: true, text: `✓ Devis PDF envoyé à ${q.contact.email}` });
      } else if (json.reason === "not_configured") {
        setMailResult({ ok: false, text: "Envoi impossible : RESEND_API_KEY n'est pas configurée sur le serveur (voir README). Téléchargez le PDF et joignez-le vous-même." });
      } else if (json.reason === "rejected") {
        setMailResult({ ok: false, text: `Resend a refusé l'envoi : ${json.message ?? "erreur inconnue"}. Sans domaine vérifié, Resend n'envoie qu'à l'adresse du compte Resend.` });
      } else {
        setMailResult({ ok: false, text: json.message ?? "L'e-mail n'a pas pu être envoyé. Réessayez ou envoyez le PDF vous-même." });
      }
      onReload();
    } catch {
      setMailResult({ ok: false, text: "Le devis n'a pas pu être enregistré. Réessayez." });
    } finally {
      setMailing(false);
    }
  };

  const mailBody = [
    `Bonjour ${q.contact.name},`,
    "",
    `Merci pour votre demande ${q.reference}. Voici notre devis détaillé :`,
    ...lines.map((l) => `- ${l.label}${l.detail ? ` (${l.detail})` : ""} : ${formatEUR(toCents(l.amount) || 0)}`),
    `Total : ${formatEUR(totalCents)} TVA comprise`,
    note ? `\n${note}` : "",
    "",
    "KEMATCH EVENT — Moments mémorables ensemble",
  ].join("\n");

  return (
    <article className="rounded-3xl border border-copper/20 bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold">{q.reference}</span>
        <span>{t(`eventType.${q.eventType}`)} · {q.guests} invités</span>
        <span className="text-sm">le {q.eventDate} · {q.location}</span>
        <span className="text-sm">{t(`budget.${q.budget}`)}</span>
        {q.estimate && q.estimate.totalCents > 0 && <span className="text-sm">Estimation : <strong>{formatEUR(q.estimate.totalCents)}</strong></span>}
        {q.quotedCents !== undefined && <span className="text-sm">Devis : <strong className="text-terracotta">{formatEUR(q.quotedCents)}</strong></span>}
        <label className="flex items-center gap-2 text-sm">
          <span className="sr-only">Statut du devis {q.reference}</span>
          <select value={q.status} onChange={(e) => onPatch({ status: e.target.value }, `Devis ${q.reference} : ${QUOTE_LABELS[e.target.value as QuoteStatus]} ✓`)}
            className="rounded-lg border border-copper/40 bg-card px-2 py-1 text-sm">
            {QUOTE_STATUSES.map((s) => <option key={s} value={s}>{QUOTE_LABELS[s]}</option>)}
          </select>
        </label>
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="text-sm text-terracotta underline">
          {open ? "Masquer" : "Détails"}
        </button>
      </div>
      {open && (
        <div className="mt-4 grid gap-6 border-t border-copper/15 pt-4 text-sm lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-1">
            <p className="font-semibold">Demande du client</p>
            <p>👤 {q.contact.name} · 📧 {q.contact.email} {q.contact.phone && `· 📞 ${q.contact.phone}`}</p>
            {q.packageId && <p>⭐ Formule : {t(`package.${q.packageId}`)}</p>}
            {q.services.length > 0 && <p>🧾 {q.services.map((s) => t(`service.${s}`)).join(" · ")}</p>}
            {(q.theme || q.colors) && <p>🎨 {q.theme} {q.colors && `— ${q.colors}`}</p>}
            {q.installation && <p>🛠️ Installation sur place demandée</p>}
            {q.cake && <p>🎂 {t(`cakeType.${q.cake.type}`)} · {q.cake.servings} parts · {q.cake.tiers} étage(s) · {q.cake.flavors.map((f) => t(`flavor.${f}`)).join("/")} · {t(`frosting.${q.cake.frosting}`)} · {t(`style.${q.cake.style}`)}{q.cake.inscription && ` · « ${q.cake.inscription} »`}</p>}
            {q.items.length > 0 && (
              <ul className="mt-2 list-inside list-disc">
                {q.items.map((l, i) => <li key={i}>{l.label} × {l.qty} ({formatEUR(l.totalCents)})</li>)}
              </ul>
            )}
            {q.message && <p className="italic">« {q.message} »</p>}
            <p className="text-xs text-brown/60">Reçu le {new Date(q.createdAt).toLocaleString("fr-BE")}</p>
            {q.estimate && q.estimate.totalCents > 0 && (
              <div className="mt-3 rounded-xl bg-peach/20 p-3">
                <p className="font-semibold">Estimation automatique vue par le client</p>
                <ul className="mt-1 space-y-0.5">
                  {q.estimate.lines.map((l) => (
                    <li key={l.id} className="flex justify-between gap-2">
                      <span>{l.labelKey ? t(l.labelKey, l.labelVars) : l.label}{l.detail && <span className="text-xs text-brown/60"> — {l.detail}</span>}</span>
                      <span className="tabular-nums">{l.included ? "inclus" : formatEUR(l.amountCents)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 font-semibold">Total estimé : {formatEUR(q.estimate.totalCents)}</p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <p className="font-semibold">Devis détaillé à envoyer</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-brown/60">
                    <th scope="col" className="pb-1">Poste</th>
                    <th scope="col" className="pb-1">Détail</th>
                    <th scope="col" className="w-28 pb-1 text-right">Montant (€)</th>
                    <th scope="col" className="w-8 pb-1"><span className="sr-only">Supprimer</span></th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i}>
                      <td className="py-1 pr-2"><input aria-label={`Poste ${i + 1}`} value={l.label} maxLength={120} onChange={(e) => setLine(i, { label: e.target.value })} className="w-full rounded-lg border border-copper/40 bg-card px-2 py-1" /></td>
                      <td className="py-1 pr-2"><input aria-label={`Détail ${i + 1}`} value={l.detail} maxLength={200} onChange={(e) => setLine(i, { detail: e.target.value })} className="w-full rounded-lg border border-copper/40 bg-card px-2 py-1" /></td>
                      <td className="py-1"><input aria-label={`Montant ${i + 1}`} inputMode="decimal" value={l.amount} onChange={(e) => setLine(i, { amount: e.target.value })} className="w-full rounded-lg border border-copper/40 bg-card px-2 py-1 text-right tabular-nums" /></td>
                      <td className="py-1 pl-1 text-center"><button onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label={`Supprimer la ligne ${i + 1}`} className="text-terracotta">✕</button></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-copper/30">
                    <th scope="row" colSpan={2} className="pt-2 text-left">Total du devis (TVA comprise)</th>
                    <td className="pt-2 text-right text-lg font-semibold tabular-nums text-terracotta">{formatEUR(totalCents)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {["Main d'œuvre", "Transport", "Location de matériel", "Remise commerciale (montant 0 ou négatif non accepté : réduisez une ligne)"].slice(0, 3).map((label) => (
                <button key={label} onClick={() => setLines((ls) => [...ls, { label, detail: "", amount: "" }])} className="rounded-full border border-copper/40 px-3 py-1 hover:border-terracotta">+ {label}</button>
              ))}
              <button onClick={() => setLines((ls) => [...ls, { label: "", detail: "", amount: "" }])} className="rounded-full border border-copper/40 px-3 py-1 hover:border-terracotta">+ Ligne libre</button>
              {q.estimate && (
                <button onClick={() => setLines(initialLines)} className="rounded-full px-3 py-1 text-terracotta underline">Revenir à l&apos;estimation</button>
              )}
            </div>
            <label className="block">
              Message au client / note
              <textarea rows={3} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-lg border border-copper/40 bg-card px-3 py-2" />
            </label>
            {error && <p className="text-terracotta" role="alert">{error}</p>}
            {mailResult && (
              <p role="status" className={`rounded-xl p-3 ${mailResult.ok ? "bg-green-700/15 text-green-700" : "bg-terracotta/10 text-terracotta"}`}>{mailResult.text}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <button onClick={() => save(false)} className="rounded-full border border-terracotta px-4 py-2 text-terracotta">Enregistrer</button>
              <button onClick={() => save(true)} className="rounded-full bg-terracotta px-4 py-2 text-white">Enregistrer et envoyer au client</button>
              <button onClick={emailPdf} disabled={mailing} className="rounded-full bg-brown px-4 py-2 text-ivory disabled:opacity-50">
                {mailing ? "Envoi…" : "📧 Envoyer le devis PDF par e-mail"}
              </button>
              <a href={`/api/quotes/pdf?ref=${encodeURIComponent(q.reference)}`} target="_blank" rel="noopener noreferrer"
                className="rounded-full border border-terracotta px-4 py-2 text-terracotta">📄 Aperçu PDF</a>
              <a href={`/api/quotes/pdf?ref=${encodeURIComponent(q.reference)}&download=1`}
                className="rounded-full border border-terracotta px-4 py-2 text-terracotta">⬇ Télécharger le PDF</a>
              <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(q.contact.email)}&su=${encodeURIComponent(`Votre devis KEMATCH EVENT ${q.reference}`)}&body=${encodeURIComponent(mailBody)}`}
                target="_blank" rel="noopener noreferrer" className="rounded-full border border-copper/40 px-4 py-2">Gmail</a>
              {q.contact.phone && (
                <a href={whatsappUrl(q.contact.phone, mailBody)} target="_blank" rel="noopener noreferrer"
                  className="rounded-full bg-[#25D366] px-4 py-2 text-white">WhatsApp</a>
              )}
            </div>
            <p className="text-xs text-brown/60">« Enregistrer et envoyer » passe le statut à « Devis envoyé » : le client voit alors ce devis détaillé sur la page de suivi et peut le télécharger en PDF. Le PDF reprend les lignes <strong>enregistrées</strong> : enregistrez avant de l&apos;exporter, puis joignez-le à votre e-mail ou à votre message WhatsApp.</p>
          </div>
        </div>
      )}
    </article>
  );
}

interface EditLine {
  label: string;
  detail: string;
  amount: string;
}
