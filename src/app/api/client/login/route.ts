import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { clients, loyaltyCards, stamps, rewards } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { qrCode, pinCode } = body;

    if (!qrCode || !pinCode) {
      return NextResponse.json(
        { error: "QR Code et code PIN requis" },
        { status: 400 }
      );
    }

    const clientResult = await db
      .select()
      .from(clients)
      .where(eq(clients.qrCode, qrCode.toUpperCase()))
      .limit(1);

    if (clientResult.length === 0) {
      return NextResponse.json(
        { error: "QR Code non reconnu" },
        { status: 404 }
      );
    }

    const client = clientResult[0];

    if (client.pinCode !== pinCode) {
      return NextResponse.json(
        { error: "Code PIN incorrect" },
        { status: 401 }
      );
    }

    // Get card
    const cardResult = await db
      .select()
      .from(loyaltyCards)
      .where(eq(loyaltyCards.clientId, client.id))
      .limit(1);

    // Get stamps
    const stampsResult = cardResult.length > 0
      ? await db
          .select()
          .from(stamps)
          .where(eq(stamps.cardId, cardResult[0].id))
          .orderBy(desc(stamps.createdAt))
      : [];

    // Get rewards
    const rewardsResult = await db
      .select()
      .from(rewards)
      .where(eq(rewards.clientId, client.id))
      .orderBy(desc(rewards.createdAt));

    return NextResponse.json({
      success: true,
      client: {
        id: client.id,
        name: client.name,
        snap: client.snap,
        qrCode: client.qrCode,
        createdAt: client.createdAt,
      },
      card: cardResult[0] || null,
      stamps: stampsResult,
      rewards: rewardsResult,
    });
  } catch (error) {
    console.error("Client login error:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
