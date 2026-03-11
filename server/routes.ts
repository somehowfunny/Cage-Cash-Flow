import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import { storage } from "./storage";
import { loginSchema, insertTransactionTypeSchema } from "@shared/schema";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

async function seedData() {
  const existingAdmin = await storage.getUserByUsername("admin");
  if (!existingAdmin) {
    await storage.createUser({ username: "admin", password: "admin", role: "admin" });
  }

  const existingWorkstations = await storage.getWorkstations();
  if (existingWorkstations.length === 0) {
    const seedWorkstations = [
      { type: "cage", code: "cage-01", nameEn: "Cage 01", nameDe: "Kasse 01", isActive: true, sortOrder: 1 },
      { type: "cage", code: "cage-02", nameEn: "Cage 02", nameDe: "Kasse 02", isActive: true, sortOrder: 2 },
      { type: "cage", code: "main-cage", nameEn: "Main Cage", nameDe: "Hauptkasse", isActive: true, sortOrder: 3 },
      { type: "cage", code: "petty-cash", nameEn: "Petty Cash", nameDe: "Portokasse", isActive: true, sortOrder: 4 },
      { type: "table", code: "table-01", nameEn: "Table 01", nameDe: "Tisch 01", isActive: true, sortOrder: 1 },
      { type: "table", code: "table-02", nameEn: "Table 02", nameDe: "Tisch 02", isActive: true, sortOrder: 2 },
      { type: "table", code: "table-03", nameEn: "Table 03", nameDe: "Tisch 03", isActive: true, sortOrder: 3 },
    ];
    for (const ws of seedWorkstations) {
      await storage.createWorkstation(ws);
    }
  }

  const existingTypes = await storage.getTransactionTypes();
  if (existingTypes.length === 0) {
    const seedTypes = [
      { code: "CASH_IN", nameEn: "Cash In", nameDe: "Bargeld Rein", direction: "in", category: "cash", sortOrder: 1, isActive: true },
      { code: "CASH_OUT", nameEn: "Cash Out", nameDe: "Bargeld Raus", direction: "out", category: "cash", sortOrder: 1, isActive: true },
      { code: "CC_IN", nameEn: "Credit Card In", nameDe: "Kreditkarte Rein", direction: "in", category: "credit_card", sortOrder: 2, isActive: true },
      { code: "CC_OUT", nameEn: "Credit Card Out", nameDe: "Kreditkarte Raus", direction: "out", category: "credit_card", sortOrder: 2, isActive: true },
      { code: "CASHLESS_IN", nameEn: "Cashless In", nameDe: "Bargeldlos Rein", direction: "in", category: "cashless", sortOrder: 3, isActive: true },
      { code: "CASHLESS_OUT", nameEn: "Cashless Out", nameDe: "Bargeldlos Raus", direction: "out", category: "cashless", sortOrder: 3, isActive: true },
      { code: "TICKET_IN", nameEn: "Ticket In", nameDe: "Ticket Rein", direction: "in", category: "ticket", sortOrder: 4, isActive: true },
      { code: "TICKET_OUT", nameEn: "Ticket Out", nameDe: "Ticket Raus", direction: "out", category: "ticket", sortOrder: 4, isActive: true },
      { code: "CF_CAGE_IN", nameEn: "Credit/Fill from Cage", nameDe: "Kredit/Füllung von Kasse", direction: "in", category: "credit_fill", sortOrder: 5, isActive: true },
      { code: "CF_CAGE_OUT", nameEn: "Credit/Fill to Cage", nameDe: "Kredit/Füllung an Kasse", direction: "out", category: "credit_fill", sortOrder: 5, isActive: true },
      { code: "CF_MAIN_IN", nameEn: "Credit/Fill from Main Cage", nameDe: "Kredit/Füllung von Hauptkasse", direction: "in", category: "credit_fill", sortOrder: 6, isActive: true },
      { code: "CF_MAIN_OUT", nameEn: "Credit/Fill to Main Cage", nameDe: "Kredit/Füllung an Hauptkasse", direction: "out", category: "credit_fill", sortOrder: 6, isActive: true },
      { code: "JETON_BUY", nameEn: "Jeton Buy Back", nameDe: "Jeton Rückkauf", direction: "in", category: "jeton", sortOrder: 7, isActive: true },
      { code: "JETON_SELL", nameEn: "Jeton Selling", nameDe: "Jeton Verkauf", direction: "out", category: "jeton", sortOrder: 7, isActive: true },
      { code: "JETON_RECV", nameEn: "Receive Jetons from Table", nameDe: "Jetons vom Tisch empfangen", direction: "in", category: "jeton", sortOrder: 8, isActive: true },
      { code: "JETON_SEND", nameEn: "Send Jetons to Table", nameDe: "Jetons an Tisch senden", direction: "out", category: "jeton", sortOrder: 8, isActive: true },
      { code: "CF_TABLE_IN", nameEn: "Credit/Fill from Table", nameDe: "Kredit/Füllung vom Tisch", direction: "in", category: "credit_fill", sortOrder: 9, isActive: true },
      { code: "CF_TABLE_OUT", nameEn: "Credit/Fill to Table", nameDe: "Kredit/Füllung an Tisch", direction: "out", category: "credit_fill", sortOrder: 9, isActive: true },
    ];

    for (const tt of seedTypes) {
      await storage.createTransactionType(tt);
    }
  }
}

function requireAuth(req: Request, res: Response, next: Function) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

function parseId(param: string | string[] | undefined): number {
  const val = Array.isArray(param) ? param[0] : param;
  const num = parseInt(val || "", 10);
  if (isNaN(num)) throw new Error("Invalid ID");
  return num;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "cage-session-secret-dev",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: false,
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000,
      },
    })
  );

  await seedData();

  app.post("/api/auth/login", async (req, res) => {
    try {
      const result = loginSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid input" });
      }
      const { username, password } = result.data;
      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      req.session.userId = user.id;
      const { password: _, ...safeUser } = user;
      return res.json(safeUser);
    } catch (err) {
      return res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    const { password: _, ...safeUser } = user;
    return res.json(safeUser);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out" });
    });
  });

  app.get("/api/transaction-types", requireAuth, async (_req, res) => {
    const types = await storage.getTransactionTypes();
    return res.json(types);
  });

  app.post("/api/transaction-types", requireAuth, async (req, res) => {
    try {
      const tt = await storage.createTransactionType(req.body);
      return res.status(201).json(tt);
    } catch (err: any) {
      return res.status(400).json({ message: err.message || "Failed to create" });
    }
  });

  app.patch("/api/transaction-types/:id", requireAuth, async (req, res) => {
    try {
      const id = parseId(req.params.id);
      const updated = await storage.updateTransactionType(id, req.body);
      if (!updated) return res.status(404).json({ message: "Not found" });
      return res.json(updated);
    } catch {
      return res.status(400).json({ message: "Invalid ID" });
    }
  });

  app.delete("/api/transaction-types/:id", requireAuth, async (req, res) => {
    try {
      const id = parseId(req.params.id);
      await storage.deleteTransactionType(id);
      return res.json({ message: "Deleted" });
    } catch {
      return res.status(400).json({ message: "Invalid ID" });
    }
  });

  app.get("/api/transactions", requireAuth, async (req, res) => {
    const shiftId = req.query.shiftId ? parseInt(req.query.shiftId as string) : undefined;
    const txs = await storage.getTransactions(shiftId);
    return res.json(txs);
  });

  app.post("/api/transactions", requireAuth, async (req, res) => {
    try {
      const tx = await storage.createTransaction(req.body);
      return res.status(201).json(tx);
    } catch (err: any) {
      return res.status(400).json({ message: err.message || "Failed to create" });
    }
  });

  app.get("/api/shifts", requireAuth, async (req, res) => {
    const cageId = req.query.cageId as string | undefined;
    const allShifts = await storage.getShifts(cageId);
    return res.json(allShifts);
  });

  app.get("/api/shifts/active", requireAuth, async (req, res) => {
    const cageId = req.query.cageId as string | undefined;
    const shift = await storage.getActiveShift(cageId);
    if (!shift) return res.status(404).json({ message: "No active shift" });
    return res.json(shift);
  });

  app.post("/api/shifts", requireAuth, async (req, res) => {
    try {
      const shift = await storage.createShift(req.body);
      return res.status(201).json(shift);
    } catch (err: any) {
      return res.status(400).json({ message: err.message || "Failed to create" });
    }
  });

  app.patch("/api/shifts/:id", requireAuth, async (req, res) => {
    try {
      const id = parseId(req.params.id);
      const updated = await storage.updateShift(id, req.body);
      if (!updated) return res.status(404).json({ message: "Not found" });
      return res.json(updated);
    } catch {
      return res.status(400).json({ message: "Invalid ID" });
    }
  });

  app.get("/api/workstations", requireAuth, async (req, res) => {
    const type = req.query.type as string | undefined;
    const ws = await storage.getWorkstations(type);
    return res.json(ws);
  });

  app.post("/api/workstations", requireAuth, async (req, res) => {
    try {
      const ws = await storage.createWorkstation(req.body);
      return res.status(201).json(ws);
    } catch (err: any) {
      return res.status(400).json({ message: err.message || "Failed to create" });
    }
  });

  app.patch("/api/workstations/:id", requireAuth, async (req, res) => {
    try {
      const id = parseId(req.params.id);
      const updated = await storage.updateWorkstation(id, req.body);
      if (!updated) return res.status(404).json({ message: "Not found" });
      return res.json(updated);
    } catch {
      return res.status(400).json({ message: "Invalid ID" });
    }
  });

  app.delete("/api/workstations/:id", requireAuth, async (req, res) => {
    try {
      const id = parseId(req.params.id);
      await storage.deleteWorkstation(id);
      return res.json({ message: "Deleted" });
    } catch {
      return res.status(400).json({ message: "Invalid ID" });
    }
  });

  return httpServer;
}
