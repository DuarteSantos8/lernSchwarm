import { AppleLogo, GoogleLogo } from "@/components/icons";
import type { Anbieter } from "@/lib/oauth";

// Links statt Buttons: der Start-Endpunkt leitet zum Anbieter weiter
export function AnbieterKnoepfe({ anbieter, verbinden = false }: { anbieter: Anbieter[]; verbinden?: boolean }) {
  const q = verbinden ? "?verbinden=1" : "";
  const verb = verbinden ? "verbinden" : "anmelden";
  return (
    <>
      {anbieter.includes("apple") && (
        <a href={`/api/auth/apple/start${q}`} className="btn btn-apple">
          <AppleLogo />
          Mit Apple {verb}
        </a>
      )}
      {anbieter.includes("google") && (
        <a href={`/api/auth/google/start${q}`} className="btn btn-google">
          <GoogleLogo />
          Mit Google {verb}
        </a>
      )}
    </>
  );
}
