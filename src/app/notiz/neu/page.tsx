import { notFound } from "next/navigation";
import { Kopf, Screen } from "@/components/ui";
import { prisma } from "@/lib/db";
import { brauchtUser } from "@/lib/session";
import { FotoForm } from "./foto-form";

export const metadata = { title: "Neue Notiz · LernSchwarm" };

export default async function NeueNotiz({ searchParams }: PageProps<"/notiz/neu">) {
  await brauchtUser("LERNENDE");
  const { modul: modulId } = await searchParams;
  const modul = typeof modulId === "string" ? await prisma.modul.findUnique({ where: { id: modulId } }) : null;
  if (!modul) notFound();

  return (
    <Screen>
      <Kopf
        titel={
          <>
            Neue Notiz <span className="meta" style={{ fontSize: 14, fontWeight: 600 }}>{modul.code}</span>
          </>
        }
        schliessen="/"
      />
      <FotoForm modulId={modul.id} />
    </Screen>
  );
}
