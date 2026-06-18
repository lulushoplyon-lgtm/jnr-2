import { db } from "@/db";
import { adminUsers, cardSettings } from "@/db/schema";
import { hashPassword } from "./auth";
import { eq } from "drizzle-orm";

const defaultCardSettings = [
  { settingKey: "card_title", settingValue: "Gertrude" },
  { settingKey: "card_subtitle", settingValue: "Programme de Fidélité" },
  { settingKey: "card_primary_color", settingValue: "#1a1a2e" },
  { settingKey: "card_secondary_color", settingValue: "#e94560" },
  { settingKey: "card_background", settingValue: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)" },
  { settingKey: "card_text_color", settingValue: "#ffffff" },
  { settingKey: "card_stamp_icon", settingValue: "★" },
  { settingKey: "max_stamps", settingValue: "10" },
  { settingKey: "reward_casquette", settingValue: "1 Casquette Gertrude offerte" },
  { settingKey: "reward_jnr", settingValue: "1 Jnr offerte" },
  { settingKey: "store_name", settingValue: "Gertrude" },
  { settingKey: "store_tagline", settingValue: "Style & Tendance" },
];

export async function initializeDatabase() {
  // Create default admin if not exists
  const existingAdmin = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, "admin@gertrude.com"))
    .limit(1);

  if (existingAdmin.length === 0) {
    const passwordHash = await hashPassword("admin123");
    await db.insert(adminUsers).values({
      email: "admin@gertrude.com",
      name: "Administrateur",
      passwordHash,
      role: "admin",
    });
    console.log("Default admin created: admin@gertrude.com / admin123");
  }

  // Insert default card settings if not exists
  for (const setting of defaultCardSettings) {
    const existing = await db
      .select()
      .from(cardSettings)
      .where(eq(cardSettings.settingKey, setting.settingKey))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(cardSettings).values(setting);
    }
  }
  console.log("Database initialized with default settings");
}

export async function getCardSettings() {
  const settings = await db.select().from(cardSettings);
  const settingsMap: Record<string, string> = {};
  for (const setting of settings) {
    settingsMap[setting.settingKey] = setting.settingValue;
  }
  return settingsMap;
}

export async function updateCardSetting(key: string, value: string) {
  const existing = await db
    .select()
    .from(cardSettings)
    .where(eq(cardSettings.settingKey, key))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(cardSettings)
      .set({ settingValue: value })
      .where(eq(cardSettings.settingKey, key));
  } else {
    await db.insert(cardSettings).values({ settingKey: key, settingValue: value });
  }
}
