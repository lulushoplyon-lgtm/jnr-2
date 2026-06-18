import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ============================================================================
// ENUMS
// ============================================================================

export const userRoles = ["admin", "staff"] as const;
export type UserRole = (typeof userRoles)[number];

export const rewardTypes = ["casquette", "jnr"] as const;
export type RewardType = (typeof rewardTypes)[number];

export const cardStatuses = ["active", "completed", "expired"] as const;
export type CardStatus = (typeof cardStatuses)[number];

// ============================================================================
// ADMIN USERS TABLE
// ============================================================================

export const adminUsers = pgTable(
  "admin_users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    name: varchar("name", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: varchar("role", { length: 50 }).notNull().default("admin"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("admin_users_email_idx").on(table.email),
  ]
);

// ============================================================================
// CLIENTS TABLE
// ============================================================================

export const clients = pgTable(
  "clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 255 }).notNull(),
    snap: varchar("snap", { length: 255 }),
    qrCode: varchar("qr_code", { length: 255 }).notNull().unique(),
    pinCode: varchar("pin_code", { length: 10 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("clients_qr_code_idx").on(table.qrCode),
    index("clients_name_idx").on(table.name),
  ]
);

// ============================================================================
// LOYALTY CARDS TABLE
// ============================================================================

export const loyaltyCards = pgTable(
  "loyalty_cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    currentStamps: integer("current_stamps").notNull().default(0),
    maxStamps: integer("max_stamps").notNull().default(10),
    status: varchar("status", { length: 50 }).notNull().default("active"),
    totalCompleted: integer("total_completed").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    index("loyalty_cards_client_idx").on(table.clientId),
    index("loyalty_cards_status_idx").on(table.status),
  ]
);

// ============================================================================
// STAMPS TABLE
// ============================================================================

export const stamps = pgTable(
  "stamps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => loyaltyCards.id, { onDelete: "cascade" }),
    stampNumber: integer("stamp_number").notNull(),
    addedBy: uuid("added_by").references(() => adminUsers.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("stamps_card_idx").on(table.cardId),
  ]
);

// ============================================================================
// REWARDS TABLE
// ============================================================================

export const rewards = pgTable(
  "rewards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => loyaltyCards.id, { onDelete: "cascade" }),
    rewardType: varchar("reward_type", { length: 50 }).notNull(),
    isClaimed: boolean("is_claimed").notNull().default(false),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("rewards_client_idx").on(table.clientId),
    index("rewards_card_idx").on(table.cardId),
  ]
);

// ============================================================================
// NOTIFICATIONS TABLE
// ============================================================================

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: varchar("type", { length: 50 }).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    message: text("message").notNull(),
    clientId: uuid("client_id").references(() => clients.id, {
      onDelete: "cascade",
    }),
    isRead: boolean("is_read").notNull().default(false),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("notifications_type_idx").on(table.type),
    index("notifications_read_idx").on(table.isRead),
  ]
);

// ============================================================================
// SCAN HISTORY TABLE
// ============================================================================

export const scanHistory = pgTable(
  "scan_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => loyaltyCards.id, { onDelete: "cascade" }),
    scannedBy: uuid("scanned_by").references(() => adminUsers.id),
    scanResult: varchar("scan_result", { length: 255 }).notNull(),
    success: boolean("success").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("scan_history_client_idx").on(table.clientId),
    index("scan_history_card_idx").on(table.cardId),
  ]
);

// ============================================================================
// CARD SETTINGS TABLE (for admin customization)
// ============================================================================

export const cardSettings = pgTable("card_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  settingKey: varchar("setting_key", { length: 100 }).notNull().unique(),
  settingValue: text("setting_value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdateFn(() => new Date()),
});

// ============================================================================
// RELATIONS
// ============================================================================

export const clientsRelations = relations(clients, ({ one, many }) => ({
  loyaltyCard: one(loyaltyCards, {
    fields: [clients.id],
    references: [loyaltyCards.clientId],
  }),
  rewards: many(rewards),
  scans: many(scanHistory),
  notifications: many(notifications),
}));

export const loyaltyCardsRelations = relations(loyaltyCards, ({ one, many }) => ({
  client: one(clients, {
    fields: [loyaltyCards.clientId],
    references: [clients.id],
  }),
  stamps: many(stamps),
  rewards: many(rewards),
  scans: many(scanHistory),
}));

export const stampsRelations = relations(stamps, ({ one }) => ({
  card: one(loyaltyCards, {
    fields: [stamps.cardId],
    references: [loyaltyCards.id],
  }),
}));

export const rewardsRelations = relations(rewards, ({ one }) => ({
  client: one(clients, {
    fields: [rewards.clientId],
    references: [clients.id],
  }),
  card: one(loyaltyCards, {
    fields: [rewards.cardId],
    references: [loyaltyCards.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  client: one(clients, {
    fields: [notifications.clientId],
    references: [clients.id],
  }),
}));

export const scanHistoryRelations = relations(scanHistory, ({ one }) => ({
  client: one(clients, {
    fields: [scanHistory.clientId],
    references: [clients.id],
  }),
  card: one(loyaltyCards, {
    fields: [scanHistory.cardId],
    references: [loyaltyCards.id],
  }),
}));
