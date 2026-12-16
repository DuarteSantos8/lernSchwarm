import Link from "next/link";
import { Screen } from "@/components/ui";

export default function NichtGefunden() {
  return (
    <Screen>
      <div className="done">
        <h1 className="title">Nicht gefunden</h1>
        <p className="meta" style={{ fontSize: 15 }}>
          Diese Seite gibt es nicht, oder sie gehört nicht dir.
        </p>
        <Link className="btn" href="/" style={{ maxWidth: 260 }}>
          Zur Startseite
        </Link>
      </div>
    </Screen>
  );
}
