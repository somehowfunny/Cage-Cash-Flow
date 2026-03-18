import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, numeric, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("operator"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const transactionTypes = pgTable("transaction_types", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameDe: text("name_de").notNull(),
  direction: text("direction").notNull(), // 'in' or 'out'
  category: text("category").notNull(), // 'cash', 'credit_card', 'cashless', 'ticket', 'credit_fill', 'jeton', 'inventory', 'other'
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const insertTransactionTypeSchema = createInsertSchema(transactionTypes).omit({ id: true });
export type InsertTransactionType = z.infer<typeof insertTransactionTypeSchema>;
export type TransactionType = typeof transactionTypes.$inferSelect;

export const shifts = pgTable("shifts", {
  id: serial("id").primaryKey(),
  shiftNumber: integer("shift_number").notNull(),
  cageId: text("cage_id").notNull().default("main"),
  openedBy: integer("opened_by").notNull(),
  closedBy: integer("closed_by"),
  countedBy: integer("counted_by"),
  confirmedBy: integer("confirmed_by"),
  status: text("status").notNull().default("open"), // 'open', 'counting', 'confirmed', 'closed'
  inventoryType: text("inventory_type").notNull().default("fixed"), // 'fixed' or 'floating'
  openingInventory: numeric("opening_inventory").notNull().default("0"),
  closingInventory: numeric("closing_inventory"),
  openingJetonInventory: numeric("opening_jeton_inventory").notNull().default("0"),
  closingJetonInventory: numeric("closing_jeton_inventory"),
  handoverNotes: text("handover_notes"),
  openedAt: timestamp("opened_at").notNull().defaultNow(),
  closedAt: timestamp("closed_at"),
});

export const insertShiftSchema = createInsertSchema(shifts).omit({ id: true, openedAt: true, closedAt: true });
export type InsertShift = z.infer<typeof insertShiftSchema>;
export type Shift = typeof shifts.$inferSelect;

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  shiftId: integer("shift_id").notNull(),
  transactionTypeId: integer("transaction_type_id").notNull(),
  amount: numeric("amount").notNull(),
  direction: text("direction").notNull(), // 'in' or 'out'
  description: text("description"),
  performedBy: integer("performed_by").notNull(),
  tableNumber: text("table_number"),
  referenceNumber: text("reference_number"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true, createdAt: true });
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

export const workstations = pgTable("workstations", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // 'cage', 'table', 'slot'
  code: text("code").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameDe: text("name_de").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const insertWorkstationSchema = createInsertSchema(workstations).omit({ id: true });
export type InsertWorkstation = z.infer<typeof insertWorkstationSchema>;
export type Workstation = typeof workstations.$inferSelect;

export type TransactionWithShift = Transaction & {
  shiftStatus: string;
  shiftNumber: number;
};

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export type LoginData = z.infer<typeof loginSchema>;
