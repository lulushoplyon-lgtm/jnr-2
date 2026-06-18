import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { loyaltyCards } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { eq } from "drizzle-orm";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const cardResult = await db
      .select()
      .from(loyaltyCards)
      .where(eq(loyaltyCards.id, id))
      .limit(1);

    if (cardResult.length === 0) {
      return NextResponse.json(
        { error: "Carte non trouvée" },
        { status: 404 }
      );
    }

    await db
      .update(loyaltyCards)
      .set({
        currentStamps: 0,
        status: "active",
      })
      .where(eq(loyaltyCards.id, id));

    return NextResponse.json({ success: true, message: "Carte réinitialisée avec succès" });
  } catch (error) {
    console.error("Reset card error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la réinitialisation de la carte" },
      { status: 500 }
    );
  }
}
