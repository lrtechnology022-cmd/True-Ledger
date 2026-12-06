"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "../Icon";
import { Wordmark } from "../Brand";

const LINKS = [["#features", "Features"], ["#how", "How it works"], ["#privacy", "Privacy"], ["#plans", "Plans"], ["#faq", "FAQ"]];

export function ThemeButton({ className = "ib" }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const r = document.documentElement;
    setDark(r.dataset.theme === "dark" || (!r.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches));
  }, []);
  const flip = () => {
    const t = dark ? "light" : "dark";
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("tl-theme", t); } catch {}
    setDark(!dark);
  };
  return (
    <button className={className} onClick={flip} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} title="Light or dark theme">
      <Icon n={dark ? "sun" : "moon"} />
    </button>
  );
}

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="wrap top">
      <div className="in">
        <Link href="/" aria-label="True Ledger home" style={{ textDecoration: "none" }}><Wordmark size={42} /></Link>
        <nav className={"nav" + (open ? " open" : "")} onClick={() => setOpen(false)}>
          {LINKS.map(([h, l]) => <a key={h} className="tl" href={h}>{l}</a>)}
          <Link className="btn" href="/app"><Icon n="zap" s={17} />Open the app</Link>
        </nav>
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <ThemeButton />
          <button className="ib hb" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}><Icon n={open ? "x" : "menu"} /></button>
        </div>
      </div>
    </header>
  );
}
