import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import multer from "multer";
import path from "path";
import fs from "fs";
import session from "express-session";
import bcrypt from "bcryptjs";
import { fileURLToPath } from "url";
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("agriresolve.db");

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    phone TEXT UNIQUE,
    password TEXT,
    role TEXT DEFAULT 'farmer'
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    description TEXT,
    image_path TEXT,
    status TEXT DEFAULT 'Pending',
    admin_reply TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Create or reset admin
const adminUser = db.prepare("SELECT * FROM users WHERE phone = 'admin'").get() as any;
const defaultAdminPassword = bcrypt.hashSync("admin123", 10);

if (!adminUser) {
  db.prepare("INSERT INTO users (name, phone, password, role) VALUES (?, ?, ?, ?)").run("Admin", "admin", defaultAdminPassword, "admin");
  console.log("Default admin created: admin / admin123");
} else {
  // Always ensure role is admin and password is reset to admin123 for development ease
  db.prepare("UPDATE users SET role = 'admin', password = ? WHERE phone = 'admin'").run(defaultAdminPassword);
  console.log("Admin account verified and password reset to: admin123");
}

// Create uploads dir
const uploadDir = path.join(__dirname, "public/uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.set("trust proxy", 1);
  app.use(session({
    secret: "agri-secret",
    resave: true,
    saveUninitialized: true,
    cookie: { 
      // Only use secure cookies if we are in the AI Studio environment (which is HTTPS)
      secure: !!process.env.APP_URL,
      sameSite: !!process.env.APP_URL ? 'none' : 'lax',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000
    }
  }));

  // Serve static files
  app.use("/uploads", express.static(uploadDir));

  // Auth Routes
  app.post("/api/register", (req, res) => {
    const { name, phone, password } = req.body;
    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      db.prepare("INSERT INTO users (name, phone, password) VALUES (?, ?, ?)").run(name, phone, hashedPassword);
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: "Phone number already registered" });
    }
  });

  app.post("/api/login", (req, res) => {
    const { phone, password } = req.body;
    console.log(`Login attempt for phone: ${phone}`);
    const user = db.prepare("SELECT * FROM users WHERE phone = ?").get(phone) as any;
    if (user && bcrypt.compareSync(password, user.password)) {
      (req.session as any).userId = user.id;
      (req.session as any).role = user.role;
      console.log(`Login successful: ${user.name} (Role: ${user.role})`);
      res.json({ success: true, user: { id: user.id, name: user.name, role: user.role } });
    } else {
      console.log(`Login failed for phone: ${phone}`);
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  app.post("/api/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get("/api/me", (req, res) => {
    const userId = (req.session as any).userId;
    console.log(`Session check - userId: ${userId}`);
    if (userId) {
      const user = db.prepare("SELECT id, name, role FROM users WHERE id = ?").get(userId) as any;
      res.json({ user });
    } else {
      res.json({ user: null });
    }
  });

  // Report Routes
  app.post("/api/reports", upload.single("image"), (req, res) => {
    const userId = (req.session as any).userId;
    console.log(`Report submission attempt by userId: ${userId}`);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { description } = req.body;
    if (!description || description.trim() === "") {
      return res.status(400).json({ error: "Description is required" });
    }

    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

    try {
      db.prepare("INSERT INTO reports (user_id, description, image_path) VALUES (?, ?, ?)").run(userId, description, imagePath);
      console.log(`Report saved successfully for userId: ${userId}`);
      res.json({ success: true });
    } catch (error) {
      console.error("Error saving report:", error);
      res.status(500).json({ error: "Failed to save report" });
    }
  });

  app.get("/api/my-reports", (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const reports = db.prepare("SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC").all(userId);
    res.json({ reports });
  });

  app.get("/api/all-reports", (req, res) => {
    const userId = (req.session as any).userId;
    const role = (req.session as any).role;
    console.log(`Fetch all reports attempt by userId: ${userId}, Role: ${role}`);
    if (!userId || role !== 'admin') {
      console.log("Unauthorized access to all-reports");
      return res.status(401).json({ error: "Unauthorized" });
    }

    const reports = db.prepare(`
      SELECT reports.*, users.name as farmer_name, users.phone as farmer_phone 
      FROM reports 
      JOIN users ON reports.user_id = users.id 
      ORDER BY created_at DESC
    `).all();
    console.log(`Fetched ${reports.length} reports for admin`);
    res.json({ reports });
  });

  app.post("/api/reports/:id/reply", (req, res) => {
    const userId = (req.session as any).userId;
    const role = (req.session as any).role;
    if (!userId || role !== 'admin') return res.status(401).json({ error: "Unauthorized" });

    const { id } = req.params;
    const { status, admin_reply } = req.body;

    db.prepare("UPDATE reports SET status = ?, admin_reply = ? WHERE id = ?").run(status, admin_reply, id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
      root: process.cwd(),
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
