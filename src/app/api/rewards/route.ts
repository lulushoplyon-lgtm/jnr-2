import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { rewards, clients, loyaltyCards, notifications } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const results = await db
      .select({
        id: rewards.id,
        rewardType: rewards.rewardType,
        isClaimed: rewards.isClaimed,
        claimedAt: rewards.claimedAt,
        createdAt: rewards.createdAt,
        clientName: clients.name,
        clientSnap: clients.snap,
      })
      .from(rewards)
      .innerJoin(clients, eq(rewards.clientId, clients.id))
      .orderBy(desc(rewards.createdAt));

    return NextResponse.json({ rewards: results });
  } catch (error) {
    console.error("Get rewards error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des récompenses" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, isClaimed } = body;

    if (!id) {
      return NextResponse.json(
        { error: "ID de récompense requis" },
        { status: 400 }
      );
    }

    const rewardResult = await db
      .select()
      .from(rewards)
      .where(eq(rewards.id, id))
      .limit(1);

    if (rewardResult.length === 0) {
      return NextResponse.json(
        { error: "Récompense non trouvée" },
        { status: 404 }
      );
    }

    await db
      .update(rewards)
      .set({
        isClaimed: isClaimed,
        claimedAt: isClaimed ? new Date() : null,
      })
      .where(eq(rewards.id, id));

    // Create notification
    const clientResult = await db
      .select()
      .from(clients)
      .where(eq(clients.id, rewardResult[0].clientId))
      .limit(1);

    if (isClaimed && clientResult.length > 0) {
      await db.insert(notifications).values({
        type: "reward_claimed",
        title: "Récompense récupérée",
        message: `${clientResult[0].name} a récupéré sa récompense: ${rewardResult[0].rewardType === "casquette" ? "Casquette" : "Jnr"}`,
        clientId: rewardResult[0].clientId,
      });
    }

    // Reset card if claimed
    if (isClaimed) {
      await db
        .update(loyaltyCards)
        .set({
          currentStamps: 0,
          status: "active",
        })
        .where(eq(loyaltyCards.id, rewardResult[0].cardId));
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update reward error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour de la récompense" },
      { status: 500 }
    );
  }
}
