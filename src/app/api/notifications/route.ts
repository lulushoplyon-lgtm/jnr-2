import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { eq, desc, count as drizzleCount } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get("unread") === "true";

    let query = db.select().from(notifications);

    if (unreadOnly) {
      query = query.where(eq(notifications.isRead, false)) as typeof query;
    }

    const results = await query.orderBy(desc(notifications.createdAt)).limit(100);

    const unreadCount = await db
      .select({ count: drizzleCount() })
      .from(notifications)
      .where(eq(notifications.isRead, false));

    return NextResponse.json({
      notifications: results,
      unreadCount: unreadCount[0]?.count || 0,
    });
  } catch (error) {
    console.error("Get notifications error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des notifications" },
      { status: 500 }
    );
  }
}
