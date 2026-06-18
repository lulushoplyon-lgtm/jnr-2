"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"admin" | "client">("admin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Admin login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Client login state
  const [qrCode, setQrCode] = useState("");
  const [pinCode, setPinCode] = useState("");

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur de connexion");
      }

      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  const handleClientLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/client/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrCode, pinCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur de connexion");
      }

      // Store client data in localStorage for the client portal
      localStorage.setItem("gertrude_client", JSON.stringify(data));
      router.push("/client");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
         style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)" }}>
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-[#e94560] rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-[#0f3460] rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: "2s" }}></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl flex items-center justify-center text-4xl"
               style={{ background: "linear-gradient(135deg, #e94560, #ff6b6b)" }}>
            G
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Gertrude</h1>
          <p className="text-white/60">Programme de Fidélité</p>
        </div>

        {/* Mode toggle */}
        <div className="flex gap-2 p-1 rounded-xl mb-6" style={{ background: "rgba(255,255,255,0.1)" }}>
          <button
            onClick={() => { setMode("admin"); setError(""); }}
            className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all ${
              mode === "admin"
                ? "bg-white text-[#1a1a2e]"
                : "text-white/70 hover:text-white"
            }`}
          >
            Administration
          </button>
          <button
            onClick={() => { setMode("client"); setError(""); }}
            className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all ${
              mode === "client"
                ? "bg-white text-[#1a1a2e]"
                : "text-white/70 hover:text-white"
            }`}
          >
            Espace Client
          </button>
        </div>

        {/* Login form */}
        <div className="glass rounded-2xl p-8">
          {mode === "admin" ? (
            <form onSubmit={handleAdminLogin}>
              <h2 className="text-xl font-semibold mb-6" style={{ color: "var(--text-primary)" }}>
                Connexion Admin
              </h2>

              {error && (
                <div className="p-3 rounded-lg mb-4 text-sm" style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}>
                  {error}
                </div>
              )}

              <div className="mb-4">
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                  placeholder="admin@gertrude.com"
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                  Mot de passe
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                  placeholder="••••••••"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full"
              >
                {loading ? (
                  <span className="spinner"></span>
                ) : (
                  <>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                      <polyline points="10 17 15 12 10 7"/>
                      <line x1="15" y1="12" x2="3" y2="12"/>
                    </svg>
                    Se connecter
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleClientLogin}>
              <h2 className="text-xl font-semibold mb-6" style={{ color: "var(--text-primary)" }}>
                Espace Client
              </h2>

              {error && (
                <div className="p-3 rounded-lg mb-4 text-sm" style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}>
                  {error}
                </div>
              )}

              <div className="mb-4">
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                  Code QR
                </label>
                <input
                  type="text"
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value)}
                  className="input"
                  placeholder="GER-XXXXXXXX"
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                  Code PIN
                </label>
                <input
                  type="password"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  className="input"
                  placeholder="••••"
                  maxLength={4}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full"
              >
                {loading ? (
                  <span className="spinner"></span>
                ) : (
                  <>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                      <path d="m7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                    Accéder à ma carte
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <p className="text-center mt-6 text-white/40 text-sm">
          © 2024 Gertrude. Tous droits réservés.
        </p>
      </div>
    </div>
  );
}
