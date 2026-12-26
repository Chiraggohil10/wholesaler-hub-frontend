import { t, local } from "./i18n";
import React, { useEffect, useState } from "react";
import {
  FileDown,
  MessageCircle,
  ShoppingBag,
  Trash2,
  ArrowUpRight,
} from "lucide-react";
import { Dialog, Stepper, media, request, rupees } from "./core";
import { variantText } from "./product-options";
export function Bag({
  data,
  cart,
  change,
  clear,
  branch,
  setBranch,
  close,
  profile,
  token,
  onConflict,
}) {
  const [name, setName] = useState(
      profile?.name || sessionStorage.getItem("shop-name") || "",
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(""),
    [link, setLink] = useState("");
  const rows = cart.map((row) => {
    const p = data.products.find((p) => p.id === row.productId);
    return { ...row, p, v: p?.variants.find((v) => v.id === row.variantId) };
  });
  const total = rows.reduce(
      (n, r) => n + Math.round((r.v?.price || 0) * 100) * r.qty,
      0,
    ),
    balance = profile?.balance || 0;
  const selectedBranch = data.branches.find((b) => b.id === branch);
  const unavailable = rows.some((r) => !r.v || r.v.stock < r.qty);
  useEffect(() => {
    setLink("");
    setError("");
  }, [cart, branch, name]);
  async function checkout(e) {
    e.preventDefault();
    const action = e.nativeEvent.submitter?.value || "pdf";
    setError("");
    setBusy(action);
    try {
      const body = {
        name: (profile?.name || name).trim(),
        branchId: branch,
        items: cart,
        expected: { total, balance, whatsapp: selectedBranch.whatsapp },
      };
      sessionStorage.setItem("shop-name", body.name);
      if (action === "pdf") {
        const blob = await request("/checkout/pdf", {
            method: "POST",
            body,
            token,
            blob: true,
          }),
          url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "wholesale-order-3x5.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        const fingerprint = JSON.stringify([profile?.id || "guest", body]);
        let last;
        try {
          last = JSON.parse(sessionStorage.getItem("shop-order"));
        } catch {}
        const requestId =
          last?.fingerprint === fingerprint ? last.id : crypto.randomUUID();
        sessionStorage.setItem(
          "shop-order",
          JSON.stringify({ fingerprint, id: requestId }),
        );
        const result = await request("/checkout/whatsapp", {
          method: "POST",
          token,
          body: { ...body, requestId },
        });
        setLink(result.url);
        window.location.assign(result.url);
      }
    } catch (e) {
      setError(e.message);
      if (e.status === 409 || e.status === 401) await onConflict();
    } finally {
      setBusy("");
    }
  }
  return (
    <Dialog drawer title={t("Your bag")} onClose={close}>
      {!rows.length ? (
        <div className="pad">
          <div className="empty">
            <ShoppingBag />
            <b>{t("Your bag is empty")}</b>
            {t("Choose a size and colour from the catalogue.")}
          </div>
        </div>
      ) : (
        <div className="pad stack">
          <p className="muted">
            {rows.length}{" "}
            {rows.length === 1 ? t("style / variant") : t("styles / variants")}
          </p>
          {rows.map((r) => (
            <article className="bag-row" key={r.variantId + r.productId}>
              {r.p && <img src={media(r.p.images[0])} alt="" />}
              <div>
                <h3>{r.p?.name || t("Unavailable product")}</h3>
                <small>
                  {r.v
                    ? [
                        variantText(r.p, r.v),
                        rupees(r.v.price) + " " + t("/ piece"),
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : t("Variant unavailable")}
                </small>
                <div className="row">
                  <Stepper
                    value={r.qty}
                    max={r.v?.stock || 0}
                    onChange={(q) => change(r, q)}
                  />
                  <button
                    className="icon"
                    aria-label={t("Remove") + " " + (r.p?.name || t("item"))}
                    onClick={() => change(r, 0)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <b>{rupees((r.v?.price || 0) * r.qty)}</b>
            </article>
          ))}
          <form onSubmit={checkout} className="stack checkout-form">
            <label className="field">
              {t("Customer name")}
              <input
                required
                maxLength="120"
                value={profile?.name || name}
                readOnly={!!profile}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </label>
            <label className="field">
              {t("Order branch")}
              <select
                aria-label={t("Order branch")}
                value={branch}
                required
                onChange={(e) => setBranch(e.target.value)}
              >
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} · +{b.whatsapp}
                  </option>
                ))}
              </select>
            </label>
            {data.branches.find((b) => b.id === branch) && (
              <p className="checkout-branch-note">
                {t(
                  "Your order will open a WhatsApp conversation with the selected branch.",
                )}
              </p>
            )}
            <div className="totals">
              <div>
                <span>{t("Bill total")}</span>
                {rupees(total / 100)}
              </div>
              <div>
                <span>{t("Old balance")}</span>
                {rupees(balance / 100)}
              </div>
              <div>
                <strong>{t("Net payable")}</strong>
                <strong>{rupees((total + balance) / 100)}</strong>
              </div>
            </div>
            {unavailable && (
              <p className="notice">
                {t(
                  "Stock has changed. Reduce or remove the unavailable items.",
                )}
              </p>
            )}
            {error && (
              <p className="notice" role="alert">
                {t(error)}
              </p>
            )}
            <button
              className="btn green full"
              value="whatsapp"
              disabled={
                !!busy ||
                unavailable ||
                !selectedBranch ||
                (!!token && !profile)
              }
            >
              <MessageCircle size={18} />
              {busy === "whatsapp"
                ? t("Preparing order…")
                : t("Confirm on WhatsApp")}
            </button>
            <button
              className="btn teal full"
              value="pdf"
              disabled={
                !!busy ||
                unavailable ||
                !selectedBranch ||
                (!!token && !profile)
              }
            >
              <FileDown size={17} />
              {busy === "pdf"
                ? t("Preparing PDF…")
                : t("Download bill PDF · 3 × 5 in")}
            </button>
            {link && (
              <a href={link} className="textbtn">
                {t("Open WhatsApp again")}
                <ArrowUpRight size={15} />
              </a>
            )}
            <button type="button" className="textbtn" onClick={clear}>
              {t("Clear bag")}
            </button>
          </form>
        </div>
      )}
    </Dialog>
  );
}
export function Account({
  close,
  profile,
  token,
  onLogin,
  onLogout,
  selectedBranch,
}) {
  const [mode, setMode] = useState("login"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [orders, setOrders] = useState([]);
  useEffect(() => {
    if (profile)
      request("/me/orders", { token })
        .then(setOrders)
        .catch((e) => setError(e.message));
  }, [profile, token]);
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await request("/auth/" + mode, {
        method: "POST",
        body: Object.fromEntries(new FormData(e.currentTarget)),
      });
      onLogin(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={
        profile
          ? t("Your account")
          : mode === "login"
            ? t("Customer sign in")
            : t("Create an account")
      }
      onClose={close}
    >
      <div className="pad stack">
        {error && <p className="notice">{t(error)}</p>}
        {profile ? (
          <>
            <p>
              <b>{profile.name}</b>
              <br />
              {profile.email}
            </p>
            <h3>{t("My orders")}</h3>
            {orders.length ? (
              orders.map((o) => (
                <article className="order-line" key={o.id}>
                  <strong>
                    {o.bill.branch.name} · {rupees(o.bill.payable / 100)}
                  </strong>
                  <p>
                    {o.bill.stamp} · {t(o.status)}
                  </p>
                </article>
              ))
            ) : (
              <p className="muted">
                {t("Your WhatsApp order requests will appear here.")}
              </p>
            )}
            <button className="btn secondary" onClick={onLogout}>
              {t("Sign out")}
            </button>
          </>
        ) : (
          <form className="stack" onSubmit={submit}>
            {mode === "register" && (
              <label className="field">
                {t("Your name")}
                <input
                  required
                  name="name"
                  maxLength="120"
                  autoComplete="name"
                />
              </label>
            )}
            <label className="field">
              {t("Email")}
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <label className="field">
              {t("Password")}
              <input
                name="password"
                type="password"
                required
                minLength="8"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
            </label>
            <button className="btn" disabled={busy}>
              {mode === "login" ? t("Sign in") : t("Create account")}
            </button>
            {mode === "login" && selectedBranch && (
              <a
                className="textbtn"
                href={
                  "https://wa.me/" +
                  selectedBranch.whatsapp +
                  "?text=" +
                  encodeURIComponent(
                    t("Contact your branch for account recovery."),
                  )
                }
                target="_blank"
                rel="noreferrer"
              >
                {t("Forgot password?")}
              </a>
            )}
            <button
              type="button"
              className="textbtn"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login"
                ? t("New customer? Create an account")
                : t("Already registered? Sign in")}
            </button>
          </form>
        )}
      </div>
    </Dialog>
  );
}
