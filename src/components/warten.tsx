"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Ladeanzeige, während Claude arbeitet. Fragt alle 2 s beim Server nach.
export function Warten({ text, unter }: { text: string; unter?: string }) {
  const router = useRouter();
  const [sekunden, setSekunden] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => {
      setSekunden(Math.floor((Date.now() - start) / 1000));
      router.refresh();
    }, 2000);
    return () => clearInterval(t);
  }, [router]);

  return (
    <div className="done" aria-live="polite" aria-busy="true">
      <div className="waben" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <h1 className="title">{text}</h1>
      <p className="meta" style={{ fontSize: 15 }}>
        {unter ?? "Das dauert meistens 10 bis 60 Sekunden."}
      </p>
      {sekunden >= 4 && <p className="meta">{sekunden} s</p>}
    </div>
  );
}
