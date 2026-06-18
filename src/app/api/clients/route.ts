import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { clients, loyaltyCards, stamps, rewards, notifications } from "@/db/schema";
import { getAdminSession, generateQRCode, generatePinCode } from "@/lib/auth";
import { eq, desc, ilike, sql, count } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = (page - 1) * limit;

    let query = db
      .select({
        id: clients.id,
        name: clients.name,
        snap: clients.snap,
        qrCode: clients.qrCode,
        pinCode: clients.pinCode,
        createdAt: clients.createdAt,
        cardId: loyaltyCards.id,
        currentStamps: loyaltyCards.currentStamps,
        maxStamps: loyaltyCards.maxStamps,
        status: loyaltyCards.status,
        totalCompleted: loyaltyCards.totalCompleted,
      })
      .from(clients)
      .leftJoin(loyaltyCards, eq(clients.id, loyaltyCards.clientId));

    if (search) {
      query = query.where(
        ilike(clients.name, `%${search}%`)
      ) as typeof query;
    }

    const results = await query
      .orderBy(desc(clients.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count
    const totalResult = await db
      .select({ count: count() })
      .from(clients)
      .where(search ? ilike(clients.name, `%${search}%`) : undefined);

    return NextResponse.json({
      clients: results,
      total: totalResult[0]?.count || 0,
      page,
      limit,
    });
  } catch (error) {
    console.error("Get clients error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des clients" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, snap } = body;

    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Le nom est requis" },
        { status: 400 }
      );
    }

    // Generate unique QR code
    let qrCode = generateQRCode();
    let existingClient = await db
      .select()
      .from(clients)
      .where(eq(clients.qrCode, qrCode))
      .limit(1);

    while (existingClient.length > 0) {
      qrCode = generateQRCode();
      existingClient = await db
        .select()
        .from(clients)
        .where(eq(clients.qrCode, qrCode))
        .limit(1);
    }

    const pinCode = generatePinCode();

    // Create client
    const [newClient] = await db
      .insert(clients)
      .values({
        name: name.trim(),
        snap: snap || null,
        qrCode,
        pinCode,
      })
      .returning();

    // Create loyalty card
    const [newCard] = await db
      .insert(loyaltyCards)
      .values({
        clientId: newClient.id,
        currentStamps: 0,
        maxStamps: 10,
        status: "active",
      })
      .returning();

    // Create notification
    await db.insert(notifications).values({
      type: "client_created",
      title: "Nouveau client",
      message: `${name} a été ajouté au programme de fidélité`,
      clientId: newClient.id,
      metadata: { qrCode, pinCode },
    });

    return NextResponse.json({
      success: true,
      client: {
        ...newClient,
        card: newCard,
      },
    });
  } catch (error) {
    console.error("Create client error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du client" },
      { status: 500 }
    );
  }
}
