import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  balance: decimal("balance", { precision: 10, scale: 2 }).default("0.00"),
  role: varchar("role").default("bidder").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const adFormatEnum = pgEnum('ad_format', [
  'banner',
  'video',
  'mobile',
  'native',
  'display'
]);

export const auctionStatusEnum = pgEnum('auction_status', [
  'active',
  'completed',
  'cancelled'
]);

export const bidStatusEnum = pgEnum('bid_status', [
  'active',
  'won',
  'lost',
  'cancelled'
]);

export const userRoleEnum = pgEnum('user_role', [
  'bidder',
  'admin',
  'super_admin'
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'pending',
  'completed',
  'failed',
  'cancelled'
]);

export const mediaInventory = pgTable("media_inventory", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  format: adFormatEnum("format").notNull(),
  dimensions: varchar("dimensions"), // e.g., "728x90"
  audienceDescription: text("audience_description"),
  estimatedImpressions: integer("estimated_impressions"),
  platformName: varchar("platform_name"), // e.g., "TechCrunch", "YouTube"
  placement: varchar("placement"), // e.g., "Homepage", "Above fold"
  reservePrice: decimal("reserve_price", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true),
  
  // Location Information
  province: varchar("province"),
  town: varchar("town"),
  suburb: varchar("suburb"),
  mallName: varchar("mall_name"),
  venueType: varchar("venue_type"), // e.g., "Shopping Mall", "Airport", "Transit Hub"
  
  // Visual Assets
  images: text("images").array(), // Array of image URLs
  
  // Screen/Display Specifications
  screenWidth: integer("screen_width"), // in pixels or cm
  screenHeight: integer("screen_height"), // in pixels or cm
  screenUnit: varchar("screen_unit"), // "px", "cm", "inches"
  
  // Traffic & Impact Metrics
  monthlyFootcount: integer("monthly_footcount"), // Average monthly foot traffic
  monthlyImpacts: integer("monthly_impacts"), // Estimated monthly ad impressions
  peakHours: varchar("peak_hours"), // e.g., "9AM-12PM, 5PM-8PM"
  
  // SEM Demographic Profile
  ageGroup18_24: integer("age_group_18_24"), // Percentage
  ageGroup25_34: integer("age_group_25_34"), // Percentage
  ageGroup35_44: integer("age_group_35_44"), // Percentage
  ageGroup45_54: integer("age_group_45_54"), // Percentage
  ageGroup55Plus: integer("age_group_55_plus"), // Percentage
  
  genderMale: integer("gender_male"), // Percentage
  genderFemale: integer("gender_female"), // Percentage
  
  incomeLow: integer("income_low"), // Percentage (e.g., <R15k/month)
  incomeMiddle: integer("income_middle"), // Percentage (e.g., R15k-R40k/month)
  incomeHigh: integer("income_high"), // Percentage (e.g., >R40k/month)
  
  // Additional Demographics
  primaryAudience: text("primary_audience"), // e.g., "Upmarket shoppers", "Business travelers"
  topCategories: text("top_categories").array(), // e.g., ["Retail", "Fashion", "Electronics"]
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const auctions = pgTable("auctions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inventoryId: varchar("inventory_id").references(() => mediaInventory.id).notNull(),
  startTime: timestamp("start_time").defaultNow(),
  endTime: timestamp("end_time").notNull(),
  status: auctionStatusEnum("status").default('active'),
  currentHighestBid: decimal("current_highest_bid", { precision: 10, scale: 2 }),
  winningBidId: varchar("winning_bid_id"),
  totalBidders: integer("total_bidders").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const bids = pgTable("bids", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  auctionId: varchar("auction_id").references(() => auctions.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: bidStatusEnum("status").default('active'),
  isWinning: boolean("is_winning").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  type: varchar("type").notNull(), // 'bid_placed', 'auction_won', 'auction_lost', 'outbid'
  isRead: boolean("is_read").default(false),
  relatedAuctionId: varchar("related_auction_id").references(() => auctions.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  auctionId: varchar("auction_id").references(() => auctions.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: paymentStatusEnum("status").default('pending'),
  payfastPaymentId: varchar("payfast_payment_id"), // PayFast's unique payment ID
  payfastPaymentStatus: varchar("payfast_payment_status"), // COMPLETE, FAILED, etc.
  merchantPaymentId: varchar("merchant_payment_id").notNull(), // Our internal reference
  paymentMethod: varchar("payment_method"), // EFT, Credit Card, etc.
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const assistantLogs = pgTable("assistant_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  query: text("query").notNull(),
  response: text("response").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  bids: many(bids),
  notifications: many(notifications),
  payments: many(payments),
}));

export const mediaInventoryRelations = relations(mediaInventory, ({ many }) => ({
  auctions: many(auctions),
}));

export const auctionsRelations = relations(auctions, ({ one, many }) => ({
  inventory: one(mediaInventory, {
    fields: [auctions.inventoryId],
    references: [mediaInventory.id],
  }),
  bids: many(bids),
  payments: many(payments),
}));

export const bidsRelations = relations(bids, ({ one }) => ({
  auction: one(auctions, {
    fields: [bids.auctionId],
    references: [auctions.id],
  }),
  user: one(users, {
    fields: [bids.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  auction: one(auctions, {
    fields: [notifications.relatedAuctionId],
    references: [auctions.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  user: one(users, {
    fields: [payments.userId],
    references: [users.id],
  }),
  auction: one(auctions, {
    fields: [payments.auctionId],
    references: [auctions.id],
  }),
}));

export const assistantLogsRelations = relations(assistantLogs, ({ one }) => ({
  user: one(users, {
    fields: [assistantLogs.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
});

export const insertMediaInventorySchema = createInsertSchema(mediaInventory).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAuctionSchema = createInsertSchema(auctions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBidSchema = createInsertSchema(bids).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isWinning: true,
}).extend({
  amount: z.number().positive(),
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAssistantLogSchema = createInsertSchema(assistantLogs).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type MediaInventory = typeof mediaInventory.$inferSelect;
export type InsertMediaInventory = z.infer<typeof insertMediaInventorySchema>;
export type Auction = typeof auctions.$inferSelect;
export type InsertAuction = z.infer<typeof insertAuctionSchema>;
export type Bid = typeof bids.$inferSelect;
export type InsertBid = z.infer<typeof insertBidSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type AssistantLog = typeof assistantLogs.$inferSelect;
export type InsertAssistantLog = z.infer<typeof insertAssistantLogSchema>;

// Extended types for API responses
export type AuctionWithInventory = Auction & {
  inventory: MediaInventory;
  userBid?: Bid;
};

export type BidWithUser = Bid & {
  user: User;
};

export type AuctionWithDetails = Auction & {
  inventory: MediaInventory;
  bids: BidWithUser[];
  userBid?: Bid;
};
