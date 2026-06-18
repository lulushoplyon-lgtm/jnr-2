import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { clients, loyaltyCards, stamps, rewards, scanHistory, notifications } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const clientResult = await db
      .select()
      .from(clients)
      .where(eq(clients.id, id))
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
      .where(eq(loyaltyCards.clientId, id))
      .limit(1);

    const stampsResult = await db
      .select()
      .from(stamps)
      .where(cardResult.length > 0 ? eq(stamps.cardId, cardResult[0].id) : undefined)
      .orderBy(desc(stamps.createdAt));

    const rewardsResult = await db
      .select()
      .from(rewards)
      .where(eq(rewards.clientId, id))
      .orderBy(desc(rewards.createdAt));

    const scansResult = await db
      .select()
      .from(scanHistory)
      .where(eq(scanHistory.clientId, id))
      .orderBy(desc(scanHistory.createdAt))
      .limit(50);

    return NextResponse.json({
      client: clientResult[0],
      card: cardResult[0] || null,
      stamps: stampsResult,
      rewards: rewardsResult,
      scans: scansResult,
    });
  } catch (error) {
    console.error("Get client error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération du client" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { name, snap } = body;

    const clientResult = await db
      .select()
      .from(clients)
      .where(eq(clients.id, id))
      .limit(1);

    if (clientResult.length === 0) {
      return NextResponse.json(
        { error: "Client non trouvé" },
        { status: 404 }
      );
    }

    await db
      .update(clients)
      .set({
        name: name || clientResult[0].name,
        snap: snap !== undefined ? snap : clientResult[0].snap,
      })
      .where(eq(clients.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update client error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour du client" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const clientResult = await db
      .select()
      .from(clients)
      .where(eq(clients.id, id))
      .limit(1);

    if (clientResult.length === 0) {
      return NextResponse.json(
        { error: "Client non trouvé" },
        { status: 404 }
      );
    }

    await db.delete(clients).where(eq(clients.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete client error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression du client" },
      { status: 500 }
    );
  }
}
