import express, { Request, Response, NextFunction } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "enterprise-secret-key";

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // --- Mock Database (Replace with Prisma/Postgres in production) ---
  const adminPassword = await bcrypt.hash("admin123", 10);
  const bossPassword = await bcrypt.hash("3624", 10);
  
  const users = [
    { id: "1", employeeId: "ADMIN001", name: "Super Admin", password: adminPassword, role: "SUPER_ADMIN", supervisorId: "" },
    { id: "2", employeeId: "jhfboss", name: "JHF Boss", password: bossPassword, role: "SUPER_ADMIN", supervisorId: "" },
  ];

  const tasks = [];
  const attendanceRecords: any[] = [];

  // --- Auth Middleware ---
  const authenticate = (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch {
      res.status(401).json({ error: "Invalid token" });
    }
  };

  // --- API Routes ---
  app.get("/api/debug/users", (req, res) => {
    res.json(users.map(u => ({ employeeId: u.employeeId, passwordHash: u.password })));
  });

  app.get("/api/test", (req, res) => {
    res.json({ status: "ok", usersCount: users.length });
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    const { employeeId, password } = req.body;
    const trimmedId = (employeeId || "").toString().trim();
    console.log(`Login attempt for: ${trimmedId}`);
    const user = users.find(u => u.employeeId.toLowerCase() === trimmedId.toLowerCase());
    if (user) {
      console.log(`User found: ${user.name}`);
      const isMatch = await bcrypt.compare(password, user.password);
      console.log(`Password match: ${isMatch}`);
      if (isMatch) {
        const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET);
        return res.json({ token, user: { id: user.id, name: user.name, role: user.role, employeeId: user.employeeId, supervisorId: user.supervisorId } });
      }
    } else {
      console.log(`User not found: ${trimmedId}`);
    }
    res.status(401).json({ error: "Invalid credentials" });
  });

  app.get("/api/users", authenticate, (req: Request, res: Response) => {
    const allowedRoles = ['SUPER_ADMIN', 'HOD', 'IN_CHARGE', 'ENGINEER', 'OFFICER'];
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    res.json(users.map(({ password, ...u }) => u));
  });

  app.post("/api/users", authenticate, async (req: Request, res: Response) => {
    if (req.user.role !== 'SUPER_ADMIN' && req.user.role !== 'HOD') {
      return res.status(403).json({ error: "Forbidden" });
    }
    const { employeeId, name, role, password, avatar, supervisorId } = req.body;
    const newUser = {
      id: Date.now().toString(),
      employeeId,
      name,
      role,
      avatar,
      supervisorId,
      password: await bcrypt.hash(password || "123456", 10)
    };
    users.push(newUser);
    const { password: _, ...userWithoutPassword } = newUser;
    res.status(201).json(userWithoutPassword);
  });

  app.put("/api/users/:id", authenticate, async (req: Request, res: Response) => {
    if (req.user.role !== 'SUPER_ADMIN' && req.user.role !== 'HOD') {
      return res.status(403).json({ error: "Forbidden" });
    }
    const { id } = req.params;
    const { name, role, employeeId, password, avatar, supervisorId } = req.body;
    const index = users.findIndex(u => u.id === id);
    if (index !== -1) {
      const updatedUser = { ...users[index], name, role, employeeId, avatar, supervisorId };
      if (password) {
        updatedUser.password = await bcrypt.hash(password, 10);
      }
      users[index] = updatedUser;
      const { password: _, ...userWithoutPassword } = users[index];
      res.json(userWithoutPassword);
    } else {
      res.status(404).json({ error: "User not found" });
    }
  });

  app.delete("/api/users/:id", authenticate, (req: Request, res: Response) => {
    if (req.user.role !== 'SUPER_ADMIN' && req.user.role !== 'HOD') {
      return res.status(403).json({ error: "Forbidden" });
    }
    const { id } = req.params;
    const index = users.findIndex(u => u.id === id);
    if (index !== -1) {
      users.splice(index, 1);
      res.status(204).send();
    } else {
      res.status(404).json({ error: "User not found" });
    }
  });

  app.get("/api/tasks", authenticate, (req: Request, res: Response) => {
    res.json(tasks);
  });

  app.get("/api/system/backup", authenticate, (req: Request, res: Response) => {
    if (req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: "Forbidden" });
    }
    const backupData = {
      users: users, // Include everything for full restore
      tasks: tasks,
      timestamp: new Date().toISOString()
    };
    res.json(backupData);
  });

  app.post("/api/system/restore", authenticate, (req: Request, res: Response) => {
    console.log(`Restore request received from user: ${req.user.name} (${req.user.role})`);
    if (req.user.role !== 'SUPER_ADMIN') {
      console.warn(`Unauthorized restore attempt by user: ${req.user.name}`);
      return res.status(403).json({ error: "Forbidden" });
    }
    const restoredUsers = req.body.users;
    const restoredTasks = req.body.tasks;
    
    console.log(`Restoring ${restoredUsers?.length || 0} users and ${restoredTasks?.length || 0} tasks`);

    if (!Array.isArray(restoredUsers)) {
      console.error('Restore failed: users array missing or invalid');
      return res.status(400).json({ error: "Invalid backup format: users array missing" });
    }

    try {
      // Clear and replace
      users.length = 0;
      users.push(...restoredUsers);
      
      if (Array.isArray(restoredTasks)) {
        tasks.length = 0;
        tasks.push(...restoredTasks);
      } else {
        tasks.length = 0; // If tasks missing in backup, clear current tasks
      }

      console.log('System restored successfully');
      res.json({ message: "System restored successfully", userCount: users.length, taskCount: tasks.length });
    } catch (err) {
      console.error('Error during system restore:', err);
      res.status(500).json({ error: "Internal server error during restore" });
    }
  });

  app.post("/api/tasks", authenticate, (req: Request, res: Response) => {
    const user = (req as any).user;
    if (user.role === 'TECHNICIAN') {
      return res.status(403).json({ error: "Technicians are not authorized to create tasks" });
    }
    const newTask = {
      ...req.body,
      id: Date.now().toString(),
      taskId: `${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${new Date().getHours()}${new Date().getMinutes()}-001`,
      createdAt: new Date(),
      status: "PENDING",
      progress: 0
    };
    tasks.push(newTask);
    res.status(201).json(newTask);
  });

  app.get("/api/attendance", authenticate, (req: Request, res: Response) => {
    const today = new Date().toISOString().split('T')[0];
    res.json(attendanceRecords.filter(r => r.date === today));
  });

  app.post("/api/attendance", authenticate, (req: Request, res: Response) => {
    const { technicianId, status } = req.body;
    const today = new Date().toISOString().split('T')[0];
    const index = attendanceRecords.findIndex(r => r.technicianId === technicianId && r.date === today);
    if (index !== -1) {
      attendanceRecords[index].status = status;
    } else {
      attendanceRecords.push({ id: Date.now().toString(), technicianId, status, date: today });
    }
    res.json({ success: true });
  });

  app.put("/api/tasks/:id", authenticate, (req: Request, res: Response) => {
    const { id } = req.params;
    const index = tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      tasks[index] = { ...tasks[index], ...req.body };
      res.json(tasks[index]);
    } else {
      res.status(404).json({ error: "Task not found" });
    }
  });

  // --- API 404 Handler ---
  app.use("/api/*", (req, res) => {
    res.status(404).json({ error: `API endpoint ${req.originalUrl} not found` });
  });

  // --- Vite Integration ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => res.sendFile(path.join(distPath, "index.html")));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
