import Link from "next/link";
import { Icon } from "@/components/icons";
import { Senden } from "@/components/senden";
import { Kopf, Screen } from "@/components/ui";
import { datumZeit } from "@/lib/format";
import { brauchtUser } from "@/lib/session";
import { ladeNotiz } from "@/lib/verarbeitung";
import { notizLoeschen } from "@/app/notiz/actions";

export const metadata = { title: "Notiz · LernSchwarm" };

export default async function NotizAnsehen({ params, searchParams }: PageProps<"/notiz/[id]">) {
  const { id } = await params;
  const { gespeichert } = await searchParams;
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(id, user.id);

  if (gespeichert) {
    return (
      <Screen>
        <div className="done">
          <div className="big">
            <Icon name="i-check" />
          </div>
          <h1 className="title">Fertig für heute</h1>
          <p className="meta" style={{ fontSize: 15 }}>
            Deine {notiz.modul.code}-Notiz ist korrigiert und gespeichert. Du findest sie unter «Meine Notizen».
          </p>
        </div>
        <div className="pad foot">
          <Link className="btn" href="/">
            Zu meinen Notizen
          </Link>
          <Link className="btn btn-ghost" href={`/notiz/${notiz.id}`}>
            Notiz ansehen
          </Link>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <Kopf
        titel={`Notiz ${notiz.modul.code}`}
        zurueck="/"
        rechts={
          notiz.status === "GESPEICHERT" ? (
            <span className="badge b-good">
              <Icon name="i-check" className="ico-s" />
              gespeichert
            </span>
          ) : null
        }
      />
      <div className="pad body">
        <p className="meta">
          {[notiz.modul.titel, datumZeit(notiz.createdAt)].filter(Boolean).join(" · ")}
        </p>
        {notiz.saetze.map((s) => (
          <div key={s.id} className="line">
            {s.textAktuell}
          </div>
        ))}
        <span className="label" style={{ marginTop: 8 }}>
          Dein Foto
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element -- geschützte Route */}
        <img className="thumb" src={`/api/datei/notiz/${notiz.id}`} alt="Foto deiner handschriftlichen Notiz" />
      </div>
      <div className="pad foot">
        <Link className="btn btn-ghost" href={`/notiz/${notiz.id}/erkannt`}>
          <Icon name="i-edit" />
          Bearbeiten und neu abgleichen
        </Link>
        <form action={notizLoeschen.bind(null, notiz.id)}>
          <Senden className="link" wartend="Wird gelöscht …">
            <Icon name="i-trash" className="ico-m" />
            Notiz löschen
          </Senden>
        </form>
      </div>
    </Screen>
  );
}
