import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";

// App-Rahmen: eine Spalte wie im Prototyp
export function Screen({ children, breit = false }: { children: ReactNode; breit?: boolean }) {
  return (
    <div className="shell">
      <main className={`app${breit ? " breit" : ""}`}>{children}</main>
    </div>
  );
}

// Kopfzeile mit Titel und optionalem Zurück/Schliessen
export function Kopf({
  titel,
  zurueck,
  schliessen,
  rechts,
}: {
  titel: ReactNode;
  zurueck?: string;
  schliessen?: string;
  rechts?: ReactNode;
}) {
  return (
    <header className="pad top">
      {zurueck && (
        <Link href={zurueck} className="x" style={{ marginLeft: -10 }} aria-label="Zurück">
          <Icon name="i-back" />
        </Link>
      )}
      <h1 className="title" style={{ marginRight: "auto" }}>
        {titel}
      </h1>
      {rechts}
      {schliessen && (
        <Link href={schliessen} className="x" style={{ marginRight: -10 }} aria-label="Schliessen">
          <Icon name="i-x" />
        </Link>
      )}
    </header>
  );
}

export function Hinweis({ children }: { children: ReactNode }) {
  return (
    <div className="notice" role="status">
      <Icon name="i-info" />
      <div>{children}</div>
    </div>
  );
}
