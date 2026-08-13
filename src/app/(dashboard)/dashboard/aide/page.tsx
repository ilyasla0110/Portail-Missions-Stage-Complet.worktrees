"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type FaqItem = { q: string; a: string };

const FAQ: FaqItem[] = [
  {
    q: "Comment créer une demande de mission ?",
    a: "Ouvrez « Nouvelle demande », renseignez l'agent, l'objet, la période et la destination, puis validez.",
  },
  {
    q: "Quand puis-je imprimer un ordre de mission ?",
    a: "L'impression est disponible uniquement lorsque la mission est approuvée.",
  },
  {
    q: "Comment savoir si ma mission est acceptée ?",
    a: "Vous recevez une notification dans la barre supérieure dès validation ou refus.",
  },
  {
    q: "Comment synchroniser avec Google Agenda ?",
    a: "Dans la page Calendrier, cliquez sur « Connecter Google Agenda », puis « Synchroniser Google ».",
  },
  {
    q: "Que contient le QR code imprimé ?",
    a: "Le QR code inclut la référence mission, l'agent, la destination, la période et le statut pour vérification rapide.",
  },
];

function answerFaq(input: string): string {
  const q = input.toLowerCase();
  const match = FAQ.find(
    (item) =>
      q.includes(item.q.toLowerCase().split(" ")[0]) ||
      item.q.toLowerCase().includes(q),
  );
  if (match) return match.a;
  return "Je n'ai pas trouvé de réponse exacte. Consultez les rubriques ci-dessous ou contactez le support.";
}

export default function AidePage() {
  const [prompt, setPrompt] = useState("");
  const [history, setHistory] = useState<
    Array<{ role: "user" | "bot"; text: string }>
  >([]);
  const quickQuestions = useMemo(() => FAQ.map((f) => f.q), []);

  function ask(question: string) {
    const clean = question.trim();
    if (!clean) return;
    const response = answerFaq(clean);
    setHistory((prev) => [
      ...prev,
      { role: "user", text: clean },
      { role: "bot", text: response },
    ]);
    setPrompt("");
  }

  return (
    <div className="px-8 py-6">
      <h1 className="text-2xl font-bold text-gray-900">Centre d&apos;aide</h1>
      <p className="mt-1 text-sm text-ms-muted">
        Assistant FAQ (français par défaut) et guide d&apos;utilisation du portail.
      </p>

      <div className="mt-8 grid max-w-5xl gap-6 lg:grid-cols-[0.55fr_0.45fr]">
        <div className="space-y-4">
          <HelpBlock
            title="Créer une demande"
            text="Menu Nouvelle demande → 3 étapes (identification, détails, confirmation). Dates : début ≤ fin. Mission nationale = villes marocaines ; Étranger = pays + ville."
          />
          <HelpBlock
            title="Imprimer un ordre de mission"
            text="Disponible pour les missions approuvées. L’ordre imprimé inclut désormais un QR code."
          />
          <HelpBlock
            title="Notifications"
            text="Le fonctionnaire reçoit une notification à l'acceptation/refus. Le chef reçoit les nouvelles demandes en attente."
          />
          <div className="rounded-xl border border-ms-border bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-gray-900">Questions rapides</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => ask(q)}
                  className="rounded-full border border-ms-border bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="rounded-xl border border-ms-border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">Chatbot FAQ</h2>
          <p className="mt-1 text-sm text-ms-muted">
            Posez une question fréquente sur les ordres de mission.
          </p>
          <div className="mt-4 h-[380px] overflow-y-auto rounded-lg border border-ms-border bg-gray-50 p-3">
            {history.length === 0 ? (
              <p className="text-sm text-ms-muted">
                Bonjour, je suis l&apos;assistant FAQ. Comment puis-je vous aider ?
              </p>
            ) : (
              <div className="space-y-3">
                {history.map((m, idx) => (
                  <div
                    key={`${m.role}-${idx}`}
                    className={`max-w-[90%] rounded-lg px-3 py-2 text-sm ${
                      m.role === "user"
                        ? "ml-auto bg-ms-blue-dark text-white"
                        : "bg-white text-gray-900 border border-ms-border"
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(prompt);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ex: Comment imprimer un ordre ?"
              className="flex-1 rounded-lg border border-ms-border px-3 py-2 text-sm outline-none focus:border-ms-blue-dark"
            />
            <button
              type="submit"
              className="rounded-lg bg-ms-blue-dark px-4 py-2 text-sm font-semibold text-white hover:bg-ms-blue-darker"
            >
              Envoyer
            </button>
          </form>
        </section>
      </div>

      <Link
        href="/dashboard"
        className="mt-6 inline-block text-sm font-medium text-ms-blue-dark hover:underline"
      >
        ← Retour au tableau de bord
      </Link>
    </div>
  );
}

function HelpBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl border border-ms-border bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-gray-900">{title}</h2>
      <p className="mt-2 text-sm text-ms-muted">{text}</p>
    </div>
  );
}
