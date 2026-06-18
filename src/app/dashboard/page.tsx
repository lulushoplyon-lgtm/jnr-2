"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";

// Dynamically import Recharts to avoid SSR issues
const LineChart = dynamic(() => import("recharts").then((mod) => mod.LineChart), { ssr: false });
const Line = dynamic(() => import("recharts").then((mod) => mod.Line), { ssr: false });
const XAxis = dynamic(() => import("recharts").then((mod) => mod.XAxis), { ssr: false });
const YAxis = dynamic(() => import("recharts").then((mod) => mod.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import("recharts").then((mod) => mod.CartesianGrid), { ssr: false });
const Tooltip = dynamic(() => import("recharts").then((mod) => mod.Tooltip), { ssr: false });
const ResponsiveContainer = dynamic(() => import("recharts").then((mod) => mod.ResponsiveContainer), { ssr: false });
const PieChart = dynamic(() => import("recharts").then((mod) => mod.PieChart), { ssr: false });
const Pie = dynamic(() => import("recharts").then((mod) => mod.Pie), { ssr: false });
const Cell = dynamic(() => import("recharts").then((mod) => mod.Cell), { ssr: false });

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface Stats {
  totalClients: number;
  activeCards: number;
  rewardsDistributed: number;
  totalStamps: number;
  recentClients: Array<{ id: string; name: string; snap: string | null; createdAt: string }>;
  recentScans: Array<{ id: string; scanResult: string; success: boolean; createdAt: string; clientName: string }>;
  monthlyStats: Array<{ month: string; scans_count: string }>;
  stampDistribution: Array<{ stamps: string; card_count: string }>;
}

interface Client {
  id: string;
  name: string;
  snap: string | null;
  qrCode: string;
  pinCode: string;
  createdAt: string;
  cardId: string | null;
  currentStamps: number | null;
  maxStamps: number | null;
  status: string | null;
  totalCompleted: number | null;
}

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface Reward {
  id: string;
  rewardType: string;
  isClaimed: boolean;
  claimedAt: string | null;
  createdAt: string;
  clientName: string;
  clientSnap: string | null;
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
  reward_casquette: string;
  reward_jnr: string;
  store_name: string;
  store_tagline: string;
}

type Tab = "dashboard" | "clients" | "rewards" | "settings" | "scanner" | "notifications";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data states
  const [stats, setStats] = useState<Stats | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [settings, setSettings] = useState<CardSettings | null>(null);

  // Modal states
  const [showAddClient, setShowAddClient] = useState(false);
  const [showEditClient, setShowEditClient] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showAddStamp, setShowAddStamp] = useState(false);

  // Form states
  const [newClientName, setNewClientName] = useState("");
  const [newClientSnap, setNewClientSnap] = useState("");
  const [editClientName, setEditClientName] = useState("");
  const [editClientSnap, setEditClientSnap] = useState("");
  const [stampQrCode, setStampQrCode] = useState("");
  const [stampResult, setStampResult] = useState<any>(null);

  // Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Theme toggle
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Check auth
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          router.push("/");
          return;
        }
        const data = await response.json();
        setUser(data.user);
      } catch {
        router.push("/");
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, [router]);

  // Fetch data based on active tab
  const fetchData = useCallback(async () => {
    try {
      if (activeTab === "dashboard") {
        const response = await fetch("/api/stats");
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } else if (activeTab === "clients") {
        const response = await fetch("/api/clients");
        if (response.ok) {
          const data = await response.json();
          setClients(data.clients);
        }
      } else if (activeTab === "notifications") {
        const response = await fetch("/api/notifications");
        if (response.ok) {
          const data = await response.json();
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount);
        }
      } else if (activeTab === "rewards") {
        const response = await fetch("/api/rewards");
        if (response.ok) {
          const data = await response.json();
          setRewards(data.rewards);
        }
      } else if (activeTab === "settings") {
        const response = await fetch("/api/settings");
        if (response.ok) {
          const data = await response.json();
          setSettings(data.settings);
        }
      }
    } catch (error) {
      console.error("Fetch error:", error);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Poll for notifications
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch("/api/notifications?unread=true");
        if (response.ok) {
          const data = await response.json();
          setUnreadCount(data.unreadCount);
        }
      } catch {
        // Ignore polling errors
      }
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  // Logout
  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  };

  // Add client
  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newClientName, snap: newClientSnap }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      showToast("Client ajouté avec succès", "success");
      setShowAddClient(false);
      setNewClientName("");
      setNewClientSnap("");
      fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur", "error");
    }
  };

  // Edit client
  const handleEditClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;

    try {
      const response = await fetch(`/api/clients/${selectedClient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editClientName, snap: editClientSnap }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      showToast("Client mis à jour", "success");
      setShowEditClient(false);
      setSelectedClient(null);
      fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur", "error");
    }
  };

  // Delete client
  const handleDeleteClient = async (clientId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce client ?")) return;

    try {
      const response = await fetch(`/api/clients/${clientId}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Erreur lors de la suppression");

      showToast("Client supprimé", "success");
      fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur", "error");
    }
  };

  // Reset card
  const handleResetCard = async (cardId: string) => {
    if (!confirm("Réinitialiser cette carte ?")) return;

    try {
      const response = await fetch(`/api/cards/${cardId}/reset`, {
        method: "POST",
      });

      if (!response.ok) throw new Error("Erreur lors de la réinitialisation");

      showToast("Carte réinitialisée", "success");
      fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur", "error");
    }
  };

  // Add stamp
  const handleAddStamp = async (e: React.FormEvent) => {
    e.preventDefault();
    setStampResult(null);

    try {
      const response = await fetch("/api/stamps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrCode: stampQrCode }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setStampResult(data);
      showToast(data.message, "success");
      setStampQrCode("");
      fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur", "error");
    }
  };

  // Claim reward
  const handleClaimReward = async (rewardId: string) => {
    try {
      const response = await fetch("/api/rewards", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: rewardId, isClaimed: true }),
      });

      if (!response.ok) throw new Error("Erreur");

      showToast("Récompense réclamée", "success");
      fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur", "error");
    }
  };

  // Mark notification as read
  const handleMarkRead = async (notificationId: string) => {
    try {
      await fetch(`/api/notifications/${notificationId}/read`, {
        method: "POST",
      });
      fetchData();
    } catch {
      // Ignore
    }
  };

  // Mark all as read
  const handleMarkAllRead = async () => {
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      showToast("Toutes les notifications marquées comme lues", "success");
      fetchData();
    } catch {
      // Ignore
    }
  };

  // Save settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });

      if (!response.ok) throw new Error("Erreur");

      showToast("Paramètres sauvegardés", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur", "error");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg-secondary)" }}>
        <div className="spinner" style={{ width: "48px", height: "48px" }}></div>
      </div>
    );
  }

  const navigation = [
    { id: "dashboard", label: "Tableau de bord", icon: "📊" },
    { id: "clients", label: "Clients", icon: "👥" },
    { id: "scanner", label: "Scanner", icon: "📷" },
    { id: "rewards", label: "Récompenses", icon: "🎁" },
    { id: "notifications", label: "Notifications", icon: "🔔", badge: unreadCount },
    { id: "settings", label: "Paramètres", icon: "⚙️" },
  ];

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-secondary)" }}>
      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 glass border-b" style={{ borderColor: "var(--border-color)" }}>
        <div className="flex items-center justify-between p-4">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="btn btn-ghost">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <h1 className="text-lg font-bold">Gertrude Admin</h1>
          <button onClick={() => setTheme(theme === "light" ? "dark" : "light")} className="btn btn-ghost">
            {theme === "light" ? "🌙" : "☀️"}
          </button>
        </div>
      </div>

      {/* Sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="p-6 border-b" style={{ borderColor: "var(--border-color)" }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl font-bold text-white"
                 style={{ background: "linear-gradient(135deg, #e94560, #ff6b6b)" }}>
              G
            </div>
            <div>
              <h3 className="font-bold" style={{ color: "var(--text-primary)" }}>Gertrude</h3>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Administration</p>
            </div>
          </div>
        </div>

        <nav className="p-4">
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as Tab);
                setSidebarOpen(false);
              }}
              className={`sidebar-item w-full ${activeTab === item.id ? "active" : ""}`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="flex-1 text-left">{item.label}</span>
              {"badge" in item && item.badge ? (
                <span className="badge badge-error">{item.badge}</span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t" style={{ borderColor: "var(--border-color)" }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                   style={{ background: "var(--bg-tertiary)" }}>
                {user?.name?.charAt(0) || "A"}
              </div>
              <div>
                <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>{user?.name}</p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>{user?.role}</p>
              </div>
            </div>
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
      </aside>

      {/* Main content */}
      <main className="main-content pt-20 lg:pt-0">
        {/* Dashboard Tab */}
        {activeTab === "dashboard" && stats && (
          <div className="animate-fade-in">
            <div className="header">
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold" style={{ color: "var(--text-primary)" }}>
                  Tableau de bord
                </h1>
                <p style={{ color: "var(--text-secondary)" }}>
                  Vue d&apos;ensemble de votre programme de fidélité
                </p>
              </div>
            </div>

            {/* Stats cards */}
            <div className="stats-grid mb-8 stagger-children">
              <div className="stat-card">
                <div className="stat-icon" style={{ background: "rgba(233, 69, 96, 0.1)" }}>👥</div>
                <div className="stat-value">{stats.totalClients}</div>
                <div className="stat-label">Total Clients</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: "rgba(16, 185, 129, 0.1)" }}>💳</div>
                <div className="stat-value">{stats.activeCards}</div>
                <div className="stat-label">Cartes Actives</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: "rgba(245, 158, 11, 0.1)" }}>🎁</div>
                <div className="stat-value">{stats.rewardsDistributed}</div>
                <div className="stat-label">Récompenses Distribuées</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: "rgba(15, 52, 96, 0.1)" }}>⭐</div>
                <div className="stat-value">{stats.totalStamps}</div>
                <div className="stat-label">Tampons Total</div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid lg:grid-cols-2 gap-6 mb-8">
              <div className="card p-6">
                <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Activité Mensuelle</h3>
                <div style={{ height: "300px" }}>
                  {typeof window !== "undefined" && stats.monthlyStats.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={stats.monthlyStats.map(s => ({ name: s.month, scans: parseInt(s.scans_count) }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                        <XAxis dataKey="name" stroke="var(--text-muted)" />
                        <YAxis stroke="var(--text-muted)" />
                        <Tooltip
                          contentStyle={{
                            background: "var(--card-bg)",
                            border: "1px solid var(--border-color)",
                            borderRadius: "8px",
                          }}
                        />
                        <Line type="monotone" dataKey="scans" stroke="#e94560" strokeWidth={2} dot={{ fill: "#e94560" }} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center" style={{ color: "var(--text-muted)" }}>
                      Pas encore de données
                    </div>
                  )}
                </div>
              </div>

              <div className="card p-6">
                <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Distribution des Tampons</h3>
                <div style={{ height: "300px" }}>
                  {typeof window !== "undefined" && stats.stampDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.stampDistribution.map(s => ({ name: `${s.stamps} tampons`, value: parseInt(s.card_count) }))}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {stats.stampDistribution.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={["#e94560", "#10b981", "#f59e0b", "#0f3460", "#8b5cf6"][index % 5]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center" style={{ color: "var(--text-muted)" }}>
                      Pas encore de données
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Recent activity */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Derniers Clients</h3>
                <div className="space-y-3">
                  {stats.recentClients.length === 0 ? (
                    <p style={{ color: "var(--text-muted)" }}>Aucun client</p>
                  ) : (
                    stats.recentClients.map((client) => (
                      <div key={client.id} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "var(--bg-tertiary)" }}>
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                             style={{ background: "linear-gradient(135deg, #e94560, #ff6b6b)", color: "white" }}>
                          {client.name.charAt(0)}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium" style={{ color: "var(--text-primary)" }}>{client.name}</p>
                          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                            {new Date(client.createdAt).toLocaleDateString("fr-FR")}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="card p-6">
                <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Derniers Scans</h3>
                <div className="space-y-3">
                  {stats.recentScans.length === 0 ? (
                    <p style={{ color: "var(--text-muted)" }}>Aucun scan</p>
                  ) : (
                    stats.recentScans.map((scan) => (
                      <div key={scan.id} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "var(--bg-tertiary)" }}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                          scan.success ? "bg-green-100" : "bg-red-100"
                        }`}>
                          {scan.success ? "✓" : "✗"}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium" style={{ color: "var(--text-primary)" }}>{scan.clientName}</p>
                          <p className="text-xs" style={{ color: "var(--text-muted)" }}>{scan.scanResult}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Clients Tab */}
        {activeTab === "clients" && (
          <div className="animate-fade-in">
            <div className="header">
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold" style={{ color: "var(--text-primary)" }}>
                  Gestion des Clients
                </h1>
                <p style={{ color: "var(--text-secondary)" }}>
                  {clients.length} client(s) enregistré(s)
                </p>
              </div>
              <button onClick={() => setShowAddClient(true)} className="btn btn-primary">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Ajouter un client
              </button>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>QR Code</th>
                    <th>Tampons</th>
                    <th>Statut</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8" style={{ color: "var(--text-muted)" }}>
                        Aucun client trouvé
                      </td>
                    </tr>
                  ) : (
                    clients.map((client) => (
                      <tr key={client.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                                 style={{ background: "linear-gradient(135deg, #e94560, #ff6b6b)", color: "white" }}>
                              {client.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium">{client.name}</p>
                              {client.snap && <p className="text-xs" style={{ color: "var(--text-muted)" }}>@{client.snap}</p>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <code className="px-2 py-1 rounded text-xs" style={{ background: "var(--bg-tertiary)" }}>
                            {client.qrCode}
                          </code>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="flex gap-1">
                              {Array.from({ length: client.maxStamps || 10 }).map((_, i) => (
                                <div
                                  key={i}
                                  className="w-3 h-3 rounded-full"
                                  style={{
                                    background: i < (client.currentStamps || 0) ? "#e94560" : "var(--border-color)",
                                  }}
                                />
                              ))}
                            </div>
                            <span className="text-sm" style={{ color: "var(--text-muted)" }}>
                              {client.currentStamps || 0}/{client.maxStamps || 10}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${
                            client.status === "active" ? "badge-success" :
                            client.status === "completed" ? "badge-warning" : "badge-error"
                          }`}>
                            {client.status === "active" ? "Active" :
                             client.status === "completed" ? "Complète" : "Inactive"}
                          </span>
                        </td>
                        <td style={{ color: "var(--text-muted)" }}>
                          {new Date(client.createdAt).toLocaleDateString("fr-FR")}
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setSelectedClient(client);
                                setEditClientName(client.name);
                                setEditClientSnap(client.snap || "");
                                setShowEditClient(true);
                              }}
                              className="btn btn-ghost btn-sm"
                              title="Modifier"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => setShowAddStamp(true)}
                              className="btn btn-ghost btn-sm"
                              title="Ajouter un tampon"
                            >
                              ⭐
                            </button>
                            {client.cardId && (
                              <button
                                onClick={() => handleResetCard(client.cardId!)}
                                className="btn btn-ghost btn-sm"
                                title="Réinitialiser"
                              >
                                🔄
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteClient(client.id)}
                              className="btn btn-ghost btn-sm"
                              title="Supprimer"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Scanner Tab */}
        {activeTab === "scanner" && (
          <div className="animate-fade-in">
            <div className="header">
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold" style={{ color: "var(--text-primary)" }}>
                  Scanner QR Code
                </h1>
                <p style={{ color: "var(--text-secondary)" }}>
                  Ajoutez un tampon en scannant le QR Code du client
                </p>
              </div>
            </div>

            <div className="max-w-2xl mx-auto">
              <div className="card p-8">
                <div className="text-center mb-8">
                  <div className="w-24 h-24 mx-auto mb-4 rounded-full flex items-center justify-center text-4xl"
                       style={{ background: "linear-gradient(135deg, rgba(233, 69, 96, 0.1), rgba(233, 69, 96, 0.2))" }}>
                    📷
                  </div>
                  <h3 className="text-xl font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                    Scanner un QR Code
                  </h3>
                  <p style={{ color: "var(--text-secondary)" }}>
                    Entrez le code QR du client ou utilisez l&apos;appareil photo
                  </p>
                </div>

                <form onSubmit={handleAddStamp} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                      Code QR du client
                    </label>
                    <input
                      type="text"
                      value={stampQrCode}
                      onChange={(e) => setStampQrCode(e.target.value)}
                      className="input text-center text-lg font-mono"
                      placeholder="GER-XXXXXXXX"
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary w-full">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                    </svg>
                    Ajouter un tampon
                  </button>
                </form>

                {stampResult && (
                  <div className="mt-6 p-4 rounded-xl animate-scale-in"
                       style={{ background: stampResult.card?.isComplete ? "rgba(16, 185, 129, 0.1)" : "rgba(233, 69, 96, 0.1)" }}>
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">
                        {stampResult.card?.isComplete ? "🎉" : "⭐"}
                      </span>
                      <div>
                        <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
                          {stampResult.message}
                        </p>
                        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                          Tampon {stampResult.card?.currentStamps}/{stampResult.card?.maxStamps}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Rewards Tab */}
        {activeTab === "rewards" && (
          <div className="animate-fade-in">
            <div className="header">
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold" style={{ color: "var(--text-primary)" }}>
                  Récompenses
                </h1>
                <p style={{ color: "var(--text-secondary)" }}>
                  Gérez les récompenses de vos clients
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rewards.length === 0 ? (
                <div className="col-span-full card p-8 text-center">
                  <p style={{ color: "var(--text-muted)" }}>Aucune récompense</p>
                </div>
              ) : (
                rewards.map((reward) => (
                  <div key={reward.id} className="card p-6 animate-fade-in-up">
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                           style={{ background: reward.rewardType === "casquette" ? "rgba(233, 69, 96, 0.1)" : "rgba(245, 158, 11, 0.1)" }}>
                        {reward.rewardType === "casquette" ? "🧢" : "👕"}
                      </div>
                      <span className={`badge ${reward.isClaimed ? "badge-success" : "badge-warning"}`}>
                        {reward.isClaimed ? "Réclamée" : "En attente"}
                      </span>
                    </div>
                    <h4 className="mb-1" style={{ color: "var(--text-primary)" }}>
                      {reward.rewardType === "casquette" ? "Casquette Gertrude" : "Jnr Gertrude"}
                    </h4>
                    <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
                      {reward.clientName}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {new Date(reward.createdAt).toLocaleDateString("fr-FR")}
                      </span>
                      {!reward.isClaimed && (
                        <button
                          onClick={() => handleClaimReward(reward.id)}
                          className="btn btn-primary btn-sm"
                        >
                          Réclamer
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === "notifications" && (
          <div className="animate-fade-in">
            <div className="header">
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold" style={{ color: "var(--text-primary)" }}>
                  Notifications
                </h1>
                <p style={{ color: "var(--text-secondary)" }}>
                  {unreadCount} non lue(s)
                </p>
              </div>
              {unreadCount > 0 && (
                <button onClick={handleMarkAllRead} className="btn btn-secondary">
                  Tout marquer comme lu
                </button>
              )}
            </div>

            <div className="space-y-3">
              {notifications.length === 0 ? (
                <div className="card p-8 text-center">
                  <p style={{ color: "var(--text-muted)" }}>Aucune notification</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`notification-item ${!notification.isRead ? "unread" : ""}`}
                    onClick={() => handleMarkRead(notification.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <div className="text-2xl">
                      {notification.type === "client_created" ? "👤" :
                       notification.type === "reward_available" ? "🎉" :
                       notification.type === "reward_claimed" ? "🎁" : "📌"}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                        {notification.title}
                      </p>
                      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                        {notification.message}
                      </p>
                      <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                        {new Date(notification.createdAt).toLocaleString("fr-FR")}
                      </p>
                    </div>
                    {!notification.isRead && (
                      <div className="w-3 h-3 rounded-full bg-[#e94560]" />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === "settings" && settings && (
          <div className="animate-fade-in">
            <div className="header">
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold" style={{ color: "var(--text-primary)" }}>
                  Paramètres de la Carte
                </h1>
                <p style={{ color: "var(--text-secondary)" }}>
                  Personnalisez l&apos;apparence de la carte de fidélité
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
              {/* Settings form */}
              <form onSubmit={handleSaveSettings} className="space-y-6">
                <div className="card p-6">
                  <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Informations</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Nom de la boutique
                      </label>
                      <input
                        type="text"
                        value={settings.store_name}
                        onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Slogan
                      </label>
                      <input
                        type="text"
                        value={settings.store_tagline}
                        onChange={(e) => setSettings({ ...settings, store_tagline: e.target.value })}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Titre de la carte
                      </label>
                      <input
                        type="text"
                        value={settings.card_title}
                        onChange={(e) => setSettings({ ...settings, card_title: e.target.value })}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Sous-titre
                      </label>
                      <input
                        type="text"
                        value={settings.card_subtitle}
                        onChange={(e) => setSettings({ ...settings, card_subtitle: e.target.value })}
                        className="input"
                      />
                    </div>
                  </div>
                </div>

                <div className="card p-6">
                  <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Couleurs</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Couleur principale
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settings.card_primary_color}
                          onChange={(e) => setSettings({ ...settings, card_primary_color: e.target.value })}
                          className="w-12 h-12 rounded-lg cursor-pointer"
                        />
                        <input
                          type="text"
                          value={settings.card_primary_color}
                          onChange={(e) => setSettings({ ...settings, card_primary_color: e.target.value })}
                          className="input flex-1"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Couleur secondaire
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settings.card_secondary_color}
                          onChange={(e) => setSettings({ ...settings, card_secondary_color: e.target.value })}
                          className="w-12 h-12 rounded-lg cursor-pointer"
                        />
                        <input
                          type="text"
                          value={settings.card_secondary_color}
                          onChange={(e) => setSettings({ ...settings, card_secondary_color: e.target.value })}
                          className="input flex-1"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Couleur du texte
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settings.card_text_color}
                          onChange={(e) => setSettings({ ...settings, card_text_color: e.target.value })}
                          className="w-12 h-12 rounded-lg cursor-pointer"
                        />
                        <input
                          type="text"
                          value={settings.card_text_color}
                          onChange={(e) => setSettings({ ...settings, card_text_color: e.target.value })}
                          className="input flex-1"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Icône tampon
                      </label>
                      <input
                        type="text"
                        value={settings.card_stamp_icon}
                        onChange={(e) => setSettings({ ...settings, card_stamp_icon: e.target.value })}
                        className="input"
                        maxLength={2}
                      />
                    </div>
                  </div>
                </div>

                <div className="card p-6">
                  <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Récompenses</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Nombre de tampons
                      </label>
                      <input
                        type="number"
                        value={settings.max_stamps}
                        onChange={(e) => setSettings({ ...settings, max_stamps: e.target.value })}
                        className="input"
                        min="1"
                        max="20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Récompense 1 (Casquette)
                      </label>
                      <input
                        type="text"
                        value={settings.reward_casquette}
                        onChange={(e) => setSettings({ ...settings, reward_casquette: e.target.value })}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                        Récompense 2 (Jnr)
                      </label>
                      <input
                        type="text"
                        value={settings.reward_jnr}
                        onChange={(e) => setSettings({ ...settings, reward_jnr: e.target.value })}
                        className="input"
                      />
                    </div>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                    <polyline points="17 21 17 13 7 13 7 21"/>
                    <polyline points="7 3 7 8 15 8"/>
                  </svg>
                  Sauvegarder
                </button>
              </form>

              {/* Card preview */}
              <div>
                <h3 className="mb-4" style={{ color: "var(--text-primary)" }}>Aperçu de la carte</h3>
                <div
                  className="loyalty-card mx-auto"
                  style={{
                    background: settings.card_background || `linear-gradient(135deg, ${settings.card_primary_color} 0%, ${settings.card_secondary_color} 100%)`,
                    color: settings.card_text_color,
                  }}
                >
                  <div className="loyalty-card-header">
                    <div>
                      <div className="loyalty-card-brand">{settings.card_title}</div>
                      <div className="loyalty-card-subtitle">{settings.card_subtitle}</div>
                    </div>
                    <div className="loyalty-card-qr">
                      <div className="text-black text-xs">QR</div>
                    </div>
                  </div>
                  <div className="loyalty-card-stamps mt-auto">
                    {Array.from({ length: parseInt(settings.max_stamps) || 10 }).map((_, i) => (
                      <div key={i} className="stamp empty">
                        {settings.card_stamp_icon}
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 text-xs opacity-70">
                    {settings.store_name} • {settings.store_tagline}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Client Modal */}
      {showAddClient && (
        <div className="modal-overlay" onClick={() => setShowAddClient(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Ajouter un client</h3>
              <button className="modal-close" onClick={() => setShowAddClient(false)}>×</button>
            </div>
            <form onSubmit={handleAddClient}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    className="input"
                    placeholder="Nom du client"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                    Snapchat
                  </label>
                  <input
                    type="text"
                    value={newClientSnap}
                    onChange={(e) => setNewClientSnap(e.target.value)}
                    className="input"
                    placeholder="@username"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => setShowAddClient(false)}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  Ajouter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Client Modal */}
      {showEditClient && selectedClient && (
        <div className="modal-overlay" onClick={() => setShowEditClient(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Modifier le client</h3>
              <button className="modal-close" onClick={() => setShowEditClient(false)}>×</button>
            </div>
            <form onSubmit={handleEditClient}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                    Nom
                  </label>
                  <input
                    type="text"
                    value={editClientName}
                    onChange={(e) => setEditClientName(e.target.value)}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                    Snapchat
                  </label>
                  <input
                    type="text"
                    value={editClientSnap}
                    onChange={(e) => setEditClientSnap(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                    QR Code (lecture seule)
                  </label>
                  <input
                    type="text"
                    value={selectedClient.qrCode}
                    className="input"
                    disabled
                    style={{ opacity: 0.6 }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                    Code PIN (lecture seule)
                  </label>
                  <input
                    type="text"
                    value={selectedClient.pinCode}
                    className="input"
                    disabled
                    style={{ opacity: 0.6 }}
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => setShowEditClient(false)}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  Sauvegarder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Stamp Modal */}
      {showAddStamp && (
        <div className="modal-overlay" onClick={() => setShowAddStamp(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Ajouter un tampon</h3>
              <button className="modal-close" onClick={() => setShowAddStamp(false)}>×</button>
            </div>
            <form onSubmit={handleAddStamp}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                    Code QR du client
                  </label>
                  <input
                    type="text"
                    value={stampQrCode}
                    onChange={(e) => setStampQrCode(e.target.value)}
                    className="input font-mono text-center"
                    placeholder="GER-XXXXXXXX"
                    required
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => setShowAddStamp(false)}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  Ajouter le tampon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div className="notification-toast">
          <div className="notification-item" style={{ borderLeftColor: toast.type === "success" ? "#10b981" : "#ef4444" }}>
            <span className="text-xl">{toast.type === "success" ? "✓" : "✗"}</span>
            <p style={{ color: "var(--text-primary)" }}>{toast.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}
