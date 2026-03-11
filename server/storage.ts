import { eq, desc, and } from "drizzle-orm";
import { db } from "./db";
import {
  users, transactionTypes, transactions, shifts,
  type User, type InsertUser,
  type TransactionType, type InsertTransactionType,
  type Transaction, type InsertTransaction,
  type Shift, type InsertShift,
} from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getTransactionTypes(): Promise<TransactionType[]>;
  getTransactionType(id: number): Promise<TransactionType | undefined>;
  createTransactionType(tt: InsertTransactionType): Promise<TransactionType>;
  updateTransactionType(id: number, tt: Partial<InsertTransactionType>): Promise<TransactionType | undefined>;
  deleteTransactionType(id: number): Promise<void>;

  getTransactions(shiftId?: number): Promise<Transaction[]>;
  createTransaction(tx: InsertTransaction): Promise<Transaction>;

  getShifts(): Promise<Shift[]>;
  getActiveShift(): Promise<Shift | undefined>;
  getShift(id: number): Promise<Shift | undefined>;
  createShift(shift: InsertShift): Promise<Shift>;
  updateShift(id: number, data: Partial<Shift>): Promise<Shift | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [created] = await db.insert(users).values(user).returning();
    return created;
  }

  async getTransactionTypes(): Promise<TransactionType[]> {
    return db.select().from(transactionTypes).orderBy(transactionTypes.sortOrder);
  }

  async getTransactionType(id: number): Promise<TransactionType | undefined> {
    const [tt] = await db.select().from(transactionTypes).where(eq(transactionTypes.id, id));
    return tt;
  }

  async createTransactionType(tt: InsertTransactionType): Promise<TransactionType> {
    const [created] = await db.insert(transactionTypes).values(tt).returning();
    return created;
  }

  async updateTransactionType(id: number, data: Partial<InsertTransactionType>): Promise<TransactionType | undefined> {
    const [updated] = await db.update(transactionTypes).set(data).where(eq(transactionTypes.id, id)).returning();
    return updated;
  }

  async deleteTransactionType(id: number): Promise<void> {
    await db.delete(transactionTypes).where(eq(transactionTypes.id, id));
  }

  async getTransactions(shiftId?: number): Promise<Transaction[]> {
    if (shiftId) {
      return db.select().from(transactions).where(eq(transactions.shiftId, shiftId)).orderBy(desc(transactions.createdAt));
    }
    return db.select().from(transactions).orderBy(desc(transactions.createdAt));
  }

  async createTransaction(tx: InsertTransaction): Promise<Transaction> {
    const [created] = await db.insert(transactions).values(tx).returning();
    return created;
  }

  async getShifts(): Promise<Shift[]> {
    return db.select().from(shifts).orderBy(desc(shifts.openedAt));
  }

  async getActiveShift(): Promise<Shift | undefined> {
    const [shift] = await db.select().from(shifts)
      .where(
        and(
          eq(shifts.cageId, "main"),
          eq(shifts.status, "open")
        )
      )
      .orderBy(desc(shifts.openedAt));

    if (shift) return shift;

    const [countingShift] = await db.select().from(shifts)
      .where(
        and(
          eq(shifts.cageId, "main"),
          eq(shifts.status, "counting")
        )
      )
      .orderBy(desc(shifts.openedAt));

    if (countingShift) return countingShift;

    const [confirmedShift] = await db.select().from(shifts)
      .where(
        and(
          eq(shifts.cageId, "main"),
          eq(shifts.status, "confirmed")
        )
      )
      .orderBy(desc(shifts.openedAt));

    return confirmedShift;
  }

  async getShift(id: number): Promise<Shift | undefined> {
    const [shift] = await db.select().from(shifts).where(eq(shifts.id, id));
    return shift;
  }

  async createShift(shift: InsertShift): Promise<Shift> {
    const [created] = await db.insert(shifts).values(shift).returning();
    return created;
  }

  async updateShift(id: number, data: Partial<Shift>): Promise<Shift | undefined> {
    const updateData: any = { ...data };
    if (data.status === "closed") {
      updateData.closedAt = new Date();
    }
    delete updateData.id;
    delete updateData.openedAt;
    const [updated] = await db.update(shifts).set(updateData).where(eq(shifts.id, id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
