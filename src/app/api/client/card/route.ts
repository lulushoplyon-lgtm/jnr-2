import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { clients, loyaltyCards, stamps, rewards } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get("clientId");

    if (!clientId) {
      return NextResponse.json(
        { error: "Client ID requis" },
        { status: 400 }
      );
    }

    const clientResult = await db
      .select()
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);

    if (clientResult.length === 0) {
      return NextResponse.json(
        { error: "Client non trouvé" },
        { status: 404 }
      );
    }

    const cardResult = await db
      .select()
      .from(loyaltyCards)
      .where(eq(loyaltyCards.clientId, clientId))
      .limit(1);

    const stampsResult = cardResult.length > 0
      ? await db
          .select()
          .from(stamps)
          .where(eq(stamps.cardId, cardResult[0].id))
          .orderBy(desc(stamps.createdAt))
      : [];

    const rewardsResult = await db
      .select()
      .from(rewards)
      .where(eq(rewards.clientId, clientId))
      .orderBy(desc(rewards.createdAt));

    return NextResponse.json({
      client: clientResult[0],
      card: cardResult[0] || null,
      stamps: stampsResult,
      rewards: rewardsResult,
    });
  } catch (error) {
    console.error("Get client card error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération de la carte" },
      { status: 500 }
    );
  }
}
