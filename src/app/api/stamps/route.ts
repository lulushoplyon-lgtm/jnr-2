import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { stamps, loyaltyCards, clients, rewards, notifications, scanHistory } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { eq, desc, count as drizzleCount } from "drizzle-orm";

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { clientId, qrCode } = body;

    if (!clientId && !qrCode) {
      return NextResponse.json(
        { error: "Client ID ou QR Code requis" },
        { status: 400 }
      );
    }

    // Find client by ID or QR code
    let client;
    if (qrCode) {
      const clientResult = await db
        .select()
        .from(clients)
        .where(eq(clients.qrCode, qrCode))
        .limit(1);
      client = clientResult[0];
    } else {
      const clientResult = await db
        .select()
        .from(clients)
        .where(eq(clients.id, clientId))
        .limit(1);
      client = clientResult[0];
    }

    if (!client) {
      return NextResponse.json(
        { error: "Client non trouvé" },
        { status: 404 }
      );
    }

    // Find active card
    const cardResult = await db
      .select()
      .from(loyaltyCards)
      .where(eq(loyaltyCards.clientId, client.id))
      .limit(1);

    if (cardResult.length === 0) {
      return NextResponse.json(
        { error: "Aucune carte active trouvée pour ce client" },
        { status: 404 }
      );
    }

    const card = cardResult[0];

    if (card.status !== "active") {
      return NextResponse.json(
        { error: "La carte n'est plus active" },
        { status: 400 }
      );
    }

    if (card.currentStamps >= card.maxStamps) {
      return NextResponse.json(
        { error: "La carte est déjà complète" },
        { status: 400 }
      );
    }

    // Add stamp
    const newStampNumber = card.currentStamps + 1;
    const [newStamp] = await db
      .insert(stamps)
      .values({
        cardId: card.id,
        stampNumber: newStampNumber,
        addedBy: session.id,
      })
      .returning();

    // Update card
    const isComplete = newStampNumber >= card.maxStamps;
    await db
      .update(loyaltyCards)
      .set({
        currentStamps: newStampNumber,
        status: isComplete ? "completed" : "active",
        totalCompleted: isComplete ? card.totalCompleted + 1 : card.totalCompleted,
      })
      .where(eq(loyaltyCards.id, card.id));

    // Record scan
    await db.insert(scanHistory).values({
      clientId: client.id,
      cardId: card.id,
      scannedBy: session.id,
      scanResult: `Tampon ${newStampNumber}/${card.maxStamps} ajouté`,
      success: true,
    });

    // If card is complete, create reward and notification
    if (isComplete) {
      // Create reward
      await db.insert(rewards).values({
        clientId: client.id,
        cardId: card.id,
        rewardType: "casquette",
        isClaimed: false,
      });

      // Create notification for 10 stamps reached
      await db.insert(notifications).values({
        type: "reward_available",
        title: "Récompense débloquée !",
        message: `${client.name} a atteint ${card.maxStamps} tampons et débloque une récompense !`,
        clientId: client.id,
        metadata: {
          stampCount: newStampNumber,
          cardId: card.id,
        },
      });
    }

    return NextResponse.json({
      success: true,
      stamp: newStamp,
      card: {
        currentStamps: newStampNumber,
        maxStamps: card.maxStamps,
        isComplete,
      },
      message: isComplete
        ? `Félicitations ! ${client.name} a débloqué une récompense !`
        : `Tampon ${newStampNumber}/${card.maxStamps} ajouté avec succès`,
    });
  } catch (error) {
    console.error("Add stamp error:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'ajout du tampon" },
      { status: 500 }
    );
  }
}
