
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

import leadsRouter from "./leads";
import dashboardRouter from "./dashboard";

dotenv.config();

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  "http://localhost:3000",
  process.env.FRONTEND_URL,
].filter(Boolean) as string[];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "x-admin-secret"],
  })
);

app.use(express.json());

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

// Make Socket.IO available to API routes.
app.locals.io = io;

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Prowider backend is running!",
    timestamp: new Date().toISOString(),
  });
});

// Customer enquiry API
app.use("/api/leads", leadsRouter);

// Provider dashboard API
app.use("/api", dashboardRouter);

// Socket connection
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const PORT = Number(process.env.PORT) || 4000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Prowider backend running on port ${PORT}`);
});