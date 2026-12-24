"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";

export function Header() {
  const eye = useRef<HTMLSpanElement>(null);
  // The eye in the logo follows the pointer.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const look = (e: PointerEvent) => {
      const r = eye.current?.getBoundingClientRect();
      if (!r) return;
      const a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
      eye.current!.style.setProperty("--ex", `${(Math.cos(a) * 0.12).toFixed(3)}em`);
      eye.current!.style.setProperty("--ey", `${(Math.sin(a) * 0.12).toFixed(3)}em`);
    };
    addEventListener("pointermove", look, { passive: true });
    return () => removeEventListener("pointermove", look);
  }, []);
  return (
    <header className="bar">
      <Link className="logo" href="/" aria-label="Offhand, home"><span className="eye" ref={eye}><i /></span><span aria-hidden="true">ffhand<b>.</b></span></Link>
      <a className="btn line" href="#talk">Talk to us</a>
    </header>
  );
}
