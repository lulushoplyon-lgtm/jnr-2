"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";

interface ClientData {
  client: {
    id: string;
    name: string;
    snap: string | null;
    qrCode: string;
    createdAt: string;
  };
  card: {
    id: string;
    currentStamps: number;
    maxStamps: number;
    status: string;
    totalCompleted: number;
  } | null;
  stamps: Array<{
    id: string;
    stampNumber: number;
    createdAt: string;
  }>;
  rewards: Array<{
    id: string;
    rewardType: string;
    isClaimed: boolean;
    createdAt: string;
  }>;
}

interface CardSettings {
  card_title: string;
  card_subtitle: string;
  card_primary_color: string;
  card_secondary_color: string;
  card_background: string;
  card_text_color: string;
  card_stamp_icon: string;
  max_stamps: string;
  store_name: string;
  store_tagline: string;
}

export default function ClientPortalPage() {
  const router = useRouter();
  const [data, setData] = useState<ClientData | null>(null);
  const [settings, setSettings] = useState<CardSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const savedClient = localStorage.getItem("gertrude_client");
    if (!savedClient) {
      router.push("/");
      return;
    }

    const clientData = JSON.parse(savedClient);
    setData(clientData);

    // Fetch card settings
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) setSettings(data.settings);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("gertrude_client");
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg-secondary)" }}>
        <div className="spinner" style={{ width: "48px", height: "48px" }}></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg-secondary)" }}>
        <div className="text-center">
          <p style={{ color: "var(--text-muted)" }}>Aucune donnée client trouvée</p>
          <button onClick={() => router.push("/")} className="btn btn-primary mt-4">
            Retour à la connexion
          </button>
        </div>
      </div>
    );
  }

  const currentStamps = data.card?.currentStamps || 0;
  const maxStamps = parseInt(settings?.max_stamps || "10") || data.card?.maxStamps || 10;
  const progress = (currentStamps / maxStamps) * 100;

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-secondary)" }}>
      {/* Header */}
      <div className="glass sticky top-0 z-40 border-b" style={{ borderColor: "var(--border-color)" }}>
        <div className="max-w-lg mx-auto flex items-center justify-between p-4">
          <h1 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
            Ma Carte
          </h1>
          <div className="flex gap-2">
            <button onClick={() => setTheme(theme === "light" ? "dark" : "light")} className="btn btn-ghost btn-sm">
              {theme === "light" ? "🌙" : "☀️"}
            </button>
            <button onClick={handleLogout} className="btn btn-ghost btn-sm">
              🚪
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-6">
        {/* Welcome */}
        <div className="animate-fade-in text-center py-4">
          <h2 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>
            Bonjour, {data.client.name} 👋
          </h2>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            {data.client.snap ? `@${data.client.snap}` : ""}
          </p>
        </div>

        {/* Loyalty Card */}
        <div className="animate-fade-in-up">
          <div
            className="loyalty-card w-full mx-auto"
            style={{
              background: settings?.card_background || `linear-gradient(135deg, ${settings?.card_primary_color || "#1a1a2e"} 0%, ${settings?.card_secondary_color || "#0f3460"} 100%)`,
              color: settings?.card_text_color || "#ffffff",
            }}
          >
            <div className="loyalty-card-header">
              <div>
                <div className="loyalty-card-brand">
                  {settings?.card_title || "Gertrude"}
                </div>
                <div className="loyalty-card-subtitle">
                  {settings?.card_subtitle || "Programme de Fidélité"}
                </div>
              </div>
              <div className="loyalty-card-qr">
                <QRCodeSVG
                  value={data.client.qrCode}
                  size={52}
                  bgColor="#ffffff"
                  fgColor="#1a1a2e"
                  level="M"
                />
              </div>
            </div>

            {/* Client info */}
            <div className="text-sm opacity-80 mb-4">
              <p>{data.client.name}</p>
              <p className="font-mono text-xs mt-1">{data.client.qrCode}</p>
            </div>

            {/* Stamps */}
            <div className="loyalty-card-stamps">
              {Array.from({ length: maxStamps }).map((_, i) => (
                <div
                  key={i}
                  className={`stamp ${i < currentStamps ? "filled" : "empty"}`}
                >
                  {settings?.card_stamp_icon || "★"}
                </div>
              ))}
            </div>

            <div className="mt-4 text-xs opacity-70">
              {settings?.store_name || "Gertrude"} • {settings?.store_tagline || "Style & Tendance"}
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="card p-6 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <h3 style={{ color: "var(--text-primary)" }}>Progression</h3>
            <span className="text-2xl font-bold" style={{ color: "var(--color-secondary)" }}>
              {currentStamps}/{maxStamps}
            </span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden" style={{ background: "var(--bg-tertiary)" }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${progress}%`,
                background: "linear-gradient(90deg, #e94560, #ff6b6b)",
              }}
            />
          </div>
          <p className="text-sm mt-2" style={{ color: "var(--text-muted)" }}>
            {maxStamps - currentStamps > 0
              ? `Encore ${maxStamps - currentStamps} achat(s) pour une récompense !`
              : "🎉 Félicitations ! Vous avez débloqué une récompense !"}
          </p>
        </div>

        {/* Total completed */}
        {data.card && data.card.totalCompleted > 0 && (
          <div className="card p-6 animate-fade-in">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl"
                   style={{ background: "rgba(233, 69, 96, 0.1)" }}>
                🏆
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
                  {data.card.totalCompleted}
                </p>
                <p style={{ color: "var(--text-secondary)" }}>
                  Carte(s) complétée(s)
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Rewards */}
        {data.rewards.length > 0 && (
          <div className="animate-fade-in">
            <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Mes Récompenses</h3>
            <div className="space-y-3">
              {data.rewards.map((reward) => (
                <div key={reward.id} className="card p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                         style={{ background: reward.rewardType === "casquette" ? "rgba(233, 69, 96, 0.1)" : "rgba(245, 158, 11, 0.1)" }}>
                      {reward.rewardType === "casquette" ? "🧢" : "👕"}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                        {reward.rewardType === "casquette" ? "Casquette Gertrude" : "Jnr Gertrude"}
                      </p>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {new Date(reward.createdAt).toLocaleDateString("fr-FR")}
                      </p>
                    </div>
                    <span className={`badge ${reward.isClaimed ? "badge-success" : "badge-warning"}`}>
                      {reward.isClaimed ? "Récupérée" : "En attente"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Purchase history */}
        {data.stamps.length > 0 && (
          <div className="animate-fade-in">
            <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Historique des Achats</h3>
            <div className="card">
              <div className="divide-y" style={{ borderColor: "var(--border-color)" }}>
                {data.stamps.map((stamp, index) => (
                  <div key={stamp.id} className="p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                         style={{ background: "linear-gradient(135deg, #e94560, #ff6b6b)", color: "white" }}>
                      {stamp.stampNumber}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                        Achat #{stamp.stampNumber}
                      </p>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {new Date(stamp.createdAt).toLocaleString("fr-FR")}
                      </p>
                    </div>
                    <span className="badge badge-success">✓</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center py-8">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            © {new Date().getFullYear()} {settings?.store_name || "Gertrude"}. Tous droits réservés.
          </p>
        </div>
      </div>
    </div>
  );
}
