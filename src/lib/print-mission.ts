import type { MissionRow } from "./mock-data";
import type { ToastType } from "@/contexts/ToastContext";
import { logAction } from "./audit-store";
import type { UserRole } from "./auth-types";
import QRCode from "qrcode";

export function printOrdreMission(
  mission: MissionRow,
  onDone?: (message: string, type?: ToastType) => void,
  printedBy?: { name: string; role: UserRole },
): void {
  const notify =
    onDone ??
    ((msg: string) => {
      if (typeof window !== "undefined") alert(msg);
    });
  void (async () => {
    const missionData = mission as MissionRow & {
      grade?: string;
      affectation?: string;
      civility?: string;
    };
    const destinationFull = [
      mission.destination,
      mission.ville && mission.ville !== mission.destination ? mission.ville : "",
    ]
      .filter(Boolean)
      .join(" et ");
    const qrPayload = JSON.stringify({
      reference: mission.id,
      nom: mission.agent ?? "",
      grade: missionData.grade ?? "",
      affectation: missionData.affectation ?? "Division de l'Informatique et des Méthodes",
      objet: mission.objet,
      destination: destinationFull || mission.destination,
      dateDepart: mission.dateDepart ?? "",
      dateRetour: mission.dateRetour ?? "",
      statut: mission.statut,
    });
    let qrDataUrl = "";
    try {
      qrDataUrl = await QRCode.toDataURL(qrPayload, {
        margin: 1,
        width: 512,
      });
    } catch (error) {
      notify(
        `Impossible de générer le QR code: ${
          error instanceof Error ? error.message : String(error)
        }`,
        "error",
      );
      return;
    }
    const html = buildPrintHtml(mission, printedBy, qrDataUrl, qrPayload);

    const iframe = document.createElement("iframe");
    iframe.setAttribute(
      "style",
      "position:fixed;right:0;bottom:0;width:0;height:0;border:0;",
    );
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      notify("Erreur d'impression : réessayez.", "error");
      document.body.removeChild(iframe);
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const win = iframe.contentWindow;
    if (!win) {
      document.body.removeChild(iframe);
      notify("Erreur d'impression.", "error");
      return;
    }

    win.onload = () => {
      try {
        win.focus();
        win.print();
        if (printedBy) {
          void logAction({
            type: "IMPRESSION",
            userName: printedBy.name,
            userRole: printedBy.role,
            missionId: mission.id,
            detail: `Ordre ${mission.id} imprimé`,
          });
        }
        notify(
          `Impression lancée pour ${mission.id}. Choisissez l'imprimante dans la fenêtre.`,
          "success",
        );
      } catch {
        notify(
          "Impossible d'imprimer. Utilisez Ctrl+P dans la fenêtre ouverte.",
          "error",
        );
      }
      setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
      }, 2000);
    };
  })();
}

function buildPrintHtml(
  mission: MissionRow,
  printedBy?: { name: string; role: UserRole },
  qrDataUrl?: string,
  qrPayload?: string,
): string {
  const missionData = mission as MissionRow & {
    grade?: string;
    affectation?: string;
    civility?: string;
  };
  const printedAt = new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date());
  const today = new Date();
  const city = "Rabat";
  const destination = [
    mission.destination,
    mission.ville && mission.ville !== mission.destination ? mission.ville : "",
  ]
    .filter(Boolean)
    .join(" et ");
  const grade = missionData.grade ?? "Technicien";
  const affectation =
    missionData.affectation ?? "Division de l'Informatique et des Méthodes";
  const civility = missionData.civility ?? "Mme.";
  const logoUrl =
    "/logo.png";
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Ordre de mission ${mission.id}</title>
  <style>
    @page { size: A4; margin: 10mm; }
    body { font-family: 'Times New Roman', serif; color: #111; margin: 0; font-size: 16px; line-height: 1.35; }
    .sheet { width: 190mm; height: 277mm; margin: 0 auto; position: relative; overflow: hidden; }
    .gov-row { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 6px; }
    .gov-col { width: 34%; font-size: 16px; line-height: 1.25; }
    .gov-col-right { text-align: right; direction: rtl; font-family: 'Amiri', 'Times New Roman', serif; }
    .logo-wrap { width: 32%; text-align: center; }
    .logo-wrap img { width: 58px; height: 72px; object-fit: contain; }
    .division-row { display: flex; justify-content: space-between; margin-top: 4px; font-size: 18px; font-weight: 700; color: #1d3561; }
    .division-ar { direction: rtl; font-family: 'Amiri', 'Times New Roman', serif; }
    .title { text-align: center; font-size: 48px; letter-spacing: 1px; font-weight: 700; margin: 46px 0 34px; text-transform: uppercase; }
    .content { max-width: 92%; margin: 0 auto; padding-bottom: 250px; }
    .line { display: flex; align-items: baseline; margin: 11px 0; }
    .label { width: 235px; font-weight: 600; }
    .sep { width: 20px; text-align: center; }
    .value { flex: 1; }
    .bottom-row { position: absolute; left: 8mm; right: 8mm; bottom: 10mm; display: flex; justify-content: space-between; align-items: flex-end; }
    .city-date { text-align: right; font-size: 30px; font-weight: 600; }
    .qr-wrap { width: 352px; text-align: center; }
    .qr-wrap img { width: 312px; height: 312px; border: 1px solid #ddd; padding: 3px; background: #fff; }
    .qr-title { margin-top: 4px; font-size: 11px; font-family: Arial, sans-serif; color: #333; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="gov-row">
      <div class="gov-col">
        <div>Royaume du Maroc</div>
        <div>Ministère de la Santé</div>
        <div>et de la Protection sociale</div>
      </div>
      <div class="logo-wrap">
        <img src="${logoUrl}" alt="Logo Ministère" />
      </div>
      <div class="gov-col gov-col-right">
        <div>المملكة المغربية</div>
        <div>وزارة الصحة والحماية الاجتماعية</div>
      </div>
    </div>
    <div class="division-row">
      <div>Division de l'Informatique et des Méthodes</div>
      <div class="division-ar">قسم المعلوماتية والمناهج</div>
    </div>
    <div class="title">ORDRE DE MISSION</div>
    <div class="content">
      <div class="line"><div class="label">${escapeHtml(civility)}</div><div class="sep">:</div><div class="value">${escapeHtml(mission.agent ?? "—")}</div></div>
      <div class="line"><div class="label">Grade</div><div class="sep">:</div><div class="value">${escapeHtml(grade)}</div></div>
      <div class="line"><div class="label">Affectation</div><div class="sep">:</div><div class="value">${escapeHtml(affectation)}</div></div>
      <div class="line"><div class="label">Objet de la mission</div><div class="sep">:</div><div class="value">${escapeHtml(mission.objet)}</div></div>
      <div class="line"><div class="label">Destination</div><div class="sep">:</div><div class="value">${escapeHtml(destination || mission.destination)}</div></div>
      <div class="line"><div class="label">Date de départ</div><div class="sep">:</div><div class="value">${escapeHtml(formatPrintDate(mission.dateDepart))}</div></div>
      <div class="line"><div class="label">Date de retour</div><div class="sep">:</div><div class="value">${escapeHtml(formatPrintDate(mission.dateRetour))}</div></div>
      <div class="bottom-row">
        ${
          qrDataUrl
            ? `<div class="qr-wrap">
          <img src="${qrDataUrl}" alt="QR code mission" />
          <div class="qr-title">Vérification QR</div>
        </div>`
            : `<div></div>`
        }
        <div class="city-date">${escapeHtml(city)}, Le ${escapeHtml(formatPrintDate(today.toISOString().slice(0, 10)))}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatPrintDate(date?: string): string {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
