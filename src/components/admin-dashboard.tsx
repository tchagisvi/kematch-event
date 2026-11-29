"use client";

import { useCallback, useEffect, useState } from "react";
import { formatEUR } from "@/lib/money";
import { whatsappUrl } from "@/lib/notify";
import { ORDER_STATUSES, type OrderRecord, type OrderStatus } from "@/lib/order";
import { QUOTE_STATUSES, type QuoteRecord, type QuoteStatus } from "@/lib/quote";
import type { DashboardStats } from "@/lib/stats";
import { translate } from "@/lib/i18n";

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
  stats: DashboardStats;
  storage: "postgres" | "memory";
}

export function AdminDashboard() {
  const [session, setSession] = useState<{ authenticated: boolean; configured: boolean } | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<"overview" | "orders" | "quotes">("overview");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/data", { cache: "no-store" });
    if (res.status === 401) {
      setSession((s) => (s ? { ...s, authenticated: false } : s));
      return;
    }
    setData(await res.json());
  }, []);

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

  const patch = async (body: Record<string, unknown>) => {
    await fetch("/api/admin/data", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    load();
  };

  if (!session) return <p className="p-10 text-center">Chargement…</p>;

  if (!session.authenticated) {
    return (
      <section className="mx-auto max-w-sm px-4 py-20">
        <h1 className="text-center font-serif text-4xl text-terracotta">Espace administrateur</h1>
        {!session.configured && (
          <p className="mt-4 rounded-xl bg-peach/40 p-3 text-sm">
            Définissez la variable d&apos;environnement <code>ADMIN_PASSWORD</code> (8 caractères minimum) pour activer l&apos;espace admin.
          </p>
        )}
        <form onSubmit={login} className="mt-8 space-y-4 rounded-3xl border border-copper/20 bg-white p-6">
          <label className="block text-sm font-medium">
            Mot de passe
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-copper/40 px-3 py-2" />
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
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="rounded-full border border-copper/40 px-4 py-2 text-sm">↻ Actualiser</button>
          <button onClick={logout} className="rounded-full border border-terracotta px-4 py-2 text-sm text-terracotta">Se déconnecter</button>
        </div>
      </div>

      <div role="tablist" className="mt-6 flex gap-2">
        {([["overview", "Vue d'ensemble"], ["orders", `Commandes (${data.orders.length})`], ["quotes", `Devis (${data.quotes.length})`]] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`rounded-full border px-4 py-2 text-sm ${tab === id ? "border-terracotta bg-terracotta text-white" : "border-copper/40 bg-white"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="mt-8 space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Ventes totales", formatEUR(stats.totalSalesCents)],
              ["Chiffre du mois", formatEUR(stats.monthRevenueCents)],
              ["Commandes", String(stats.orderCount)],
              ["Panier moyen", formatEUR(stats.averageOrderCents)],
              ["Devis à traiter", `${stats.pendingQuotes} / ${stats.quoteCount}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-3xl border border-copper/20 bg-white p-5">
                <p className="text-xs uppercase tracking-widest text-copper">{label}</p>
                <p className="mt-2 font-serif text-3xl text-terracotta">{value}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-3xl border border-copper/20 bg-white p-5">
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
            <div className="rounded-3xl border border-copper/20 bg-white p-5">
              <p className="font-serif text-xl">Produits les plus commandés</p>
              {stats.topProducts.length ? (
                <ol className="mt-4 space-y-2 text-sm">
                  {stats.topProducts.map((p, i) => <li key={p.label} className="flex justify-between gap-2"><span>{i + 1}. {p.label}</span><span className="font-semibold">{p.qty}</span></li>)}
                </ol>
              ) : <p className="mt-4 text-sm text-brown/60">Aucune commande pour l&apos;instant.</p>}
            </div>
            <div className="rounded-3xl border border-copper/20 bg-white p-5">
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
            <details key={o.reference} className="rounded-3xl border border-copper/20 bg-white p-5">
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
                <span className="font-semibold">{o.reference}</span>
                <span>{o.customer.name}</span>
                <span className="text-sm">{o.zone === "pickup" ? "Retrait" : "Livraison"} le {o.date}</span>
                <span className="font-semibold text-terracotta">{formatEUR(o.totals.totalCents)}</span>
                <select value={o.status} onClick={(e) => e.stopPropagation()} onChange={(e) => patch({ type: "order", reference: o.reference, status: e.target.value as OrderStatus })}
                  className="rounded-lg border border-copper/40 px-2 py-1 text-sm">
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
                </select>
              </summary>
              <div className="mt-4 grid gap-4 text-sm md:grid-cols-2">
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
            </details>
          ))}
        </div>
      )}

      {tab === "quotes" && (
        <div className="mt-8 space-y-4">
          {data.quotes.length === 0 && <p className="text-brown/60">Aucune demande de devis.</p>}
          {data.quotes.map((q) => <QuoteCard key={q.reference} quote={q} onPatch={patch} />)}
        </div>
      )}
    </section>
  );
}

function QuoteCard({ quote: q, onPatch }: { quote: QuoteRecord; onPatch: (b: Record<string, unknown>) => void }) {
  const [amount, setAmount] = useState(q.quotedCents !== undefined ? String(q.quotedCents / 100) : "");
  const [note, setNote] = useState(q.adminNote ?? "");
  const save = () => {
    const cents = amount.trim() === "" ? null : Math.round(Number(amount.replace(",", ".")) * 100);
    onPatch({ type: "quote", reference: q.reference, quotedCents: Number.isFinite(cents as number) || cents === null ? cents : undefined, adminNote: note });
  };
  return (
    <details className="rounded-3xl border border-copper/20 bg-white p-5">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
        <span className="font-semibold">{q.reference}</span>
        <span>{t(`eventType.${q.eventType}`)} · {q.guests} invités</span>
        <span className="text-sm">le {q.eventDate} · {q.location}</span>
        <span className="text-sm">{t(`budget.${q.budget}`)}</span>
        <select value={q.status} onClick={(e) => e.stopPropagation()} onChange={(e) => onPatch({ type: "quote", reference: q.reference, status: e.target.value })}
          className="rounded-lg border border-copper/40 px-2 py-1 text-sm">
          {QUOTE_STATUSES.map((s) => <option key={s} value={s}>{QUOTE_LABELS[s]}</option>)}
        </select>
      </summary>
      <div className="mt-4 grid gap-6 text-sm md:grid-cols-2">
        <div className="space-y-1">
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
          {q.estimatedCents > 0 && <p>Estimation catalogue : <strong>{formatEUR(q.estimatedCents)}</strong></p>}
          {q.message && <p className="italic">« {q.message} »</p>}
          <p className="text-xs text-brown/60">Reçu le {new Date(q.createdAt).toLocaleString("fr-BE")}</p>
        </div>
        <div className="space-y-3">
          <label className="block">
            Montant du devis (€)
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full rounded-lg border border-copper/40 px-3 py-2" />
          </label>
          <label className="block">
            Note interne / message
            <textarea rows={3} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-lg border border-copper/40 px-3 py-2" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button onClick={save} className="rounded-full bg-terracotta px-4 py-2 text-white">Enregistrer</button>
            <a href={`mailto:${q.contact.email}?subject=${encodeURIComponent(`Votre devis KEMATCH EVENT ${q.reference}`)}&body=${encodeURIComponent(`Bonjour ${q.contact.name},\n\nMerci pour votre demande ${q.reference}.\n${q.quotedCents !== undefined ? `Notre proposition : ${formatEUR(q.quotedCents)}.\n` : ""}${note}\n\nKEMATCH EVENT — Moments mémorables ensemble`)}`}
              className="rounded-full border border-terracotta px-4 py-2 text-terracotta">Répondre par e-mail</a>
            {q.contact.phone && (
              <a href={whatsappUrl(q.contact.phone, `Bonjour ${q.contact.name}, KEMATCH EVENT au sujet de votre demande ${q.reference} : `)} target="_blank" rel="noopener noreferrer"
                className="rounded-full bg-[#25D366] px-4 py-2 text-white">WhatsApp</a>
            )}
          </div>
        </div>
      </div>
    </details>
  );
}
