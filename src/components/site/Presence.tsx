"use client";
import { useEffect } from "react";

/** Tells the Super admin's "Online now" count that someone is on the website. */
export default function Presence() {
  useEffect(() => {
    let s = "";
    try { s = sessionStorage.getItem("tl-sid") || ""; if (!s) { s = Math.random().toString(36).slice(2, 14); sessionStorage.setItem("tl-sid", s); } } catch { s = "x" + Date.now(); }
    const f = () => { if (document.visibilityState === "visible") fetch("/api/presence", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sid: s, app: false }) }).catch(() => {}); };
    f(); const t = setInterval(f, 60e3);
    return () => clearInterval(t);
  }, []);
  return null;
}
