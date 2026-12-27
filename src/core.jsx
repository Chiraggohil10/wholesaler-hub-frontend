import { t, local } from "./i18n";
import React, { useEffect, useRef } from "react";
import { X, Minus, Plus } from "lucide-react";
export const base = (
  import.meta.env.VITE_API_URL || "http://localhost:4000"
).replace(/\/$/, "");
export const media = (p) => base + p;
export const rupees = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export async function request(
  path,
  { method = "GET", body, token, blob = false } = {},
) {
  const form = body instanceof FormData,
    headers = {};
  if (body && !form) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch(base + "/api" + path, {
    method,
    headers,
    body: body ? (form ? body : JSON.stringify(body)) : undefined,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(
      data.error || t("Connection failed. Please try again."),
    );
    error.status = response.status;
    throw error;
  }
  if (response.status === 204) return null;
  return blob ? response.blob() : response.json();
}
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function Dialog({
  title,
  onClose,
  children,
  wide = false,
  drawer = false,
}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={"dialog " + (wide ? "wide " : "") + (drawer ? "drawer" : "")}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <header className="dialog-head">
        <h2>{title}</h2>
        <button className="icon" aria-label={t("Close")} onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Stepper({ value, onChange, max = 10000, label = "Quantity" }) {
  return (
    <div className="stepper" aria-label={t(label)}>
      <button
        type="button"
        aria-label={t("Decrease") + " " + t(label)}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={14} />
      </button>
      <span>{value}</span>
      <button
        type="button"
        aria-label={t("Increase") + " " + t(label)}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

// Preserve image geometry when an upload is unavailable.
document.addEventListener(
  "error",
  (event) => {
    const img = event.target;
    if (
      img instanceof HTMLImageElement &&
      !img.src.endsWith("/image-placeholder.svg")
    )
      img.src = import.meta.env.BASE_URL + "image-placeholder.svg";
  },
  true,
);
