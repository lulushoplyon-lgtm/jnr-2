import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { clients, loyaltyCards, rewards, scanHistory, stamps } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { eq, sql, desc, and, gte, lte } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    // Total clients
    const totalClients = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(clients);

    // Active cards
    const activeCards = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(loyaltyCards)
      .where(eq(loyaltyCards.status, "active"));

    // Rewards distributed (claimed)
    const rewardsDistributed = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(rewards)
      .where(eq(rewards.isClaimed, true));

    // Total stamps
    const totalStamps = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(stamps);

    // Recent clients
    const recentClients = await db
      .select({
        id: clients.id,
        name: clients.name,
        snap: clients.snap,
        createdAt: clients.createdAt,
      })
      .from(clients)
      .orderBy(desc(clients.createdAt))
      .limit(5);

    // Recent scans
    const recentScans = await db
      .select({
        id: scanHistory.id,
        scanResult: scanHistory.scanResult,
        success: scanHistory.success,
        createdAt: scanHistory.createdAt,
        clientName: clients.name,
      })
      .from(scanHistory)
      .innerJoin(clients, eq(scanHistory.clientId, clients.id))
      .orderBy(desc(scanHistory.createdAt))
      .limit(10);

    // Monthly stats (last 12 months)
    const monthlyStats = await db.execute(sql`
      SELECT 
        TO_CHAR(created_at, 'YYYY-MM') as month,
        COUNT(*) as scans_count
      FROM scan_history
      WHERE created_at >= NOW() - INTERVAL '12 months'
      GROUP BY TO_CHAR(created_at, 'YYYY-MM')
      ORDER BY month
    `);

    // Stamp distribution
    const stampDistribution = await db.execute(sql`
      SELECT 
        current_stamps as stamps,
        COUNT(*) as card_count
      FROM loyalty_cards
      GROUP BY current_stamps
      ORDER BY current_stamps
    `);

    return NextResponse.json({
      totalClients: totalClients[0]?.count || 0,
      activeCards: activeCards[0]?.count || 0,
      rewardsDistributed: rewardsDistributed[0]?.count || 0,
      totalStamps: totalStamps[0]?.count || 0,
      recentClients,
      recentScans,
      monthlyStats: monthlyStats.rows,
      stampDistribution: stampDistribution.rows,
    });
  } catch (error) {
    console.error("Get stats error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des statistiques" },
      { status: 500 }
    );
  }
}
