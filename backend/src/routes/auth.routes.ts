import { Router } from "express";
import { z } from "zod";
import * as authService from "../services/auth.service.js";

const router = Router();

const signupSchema = z.object({
  orgId: z.string().min(2).max(64),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().min(1).max(255).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/signup", async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }

  try {
    const result = await authService.signup(parsed.data);
    res.status(201).json(result);
  } catch (err) {
    const message = (err as Error).message;
    if (message === "ORG_EXISTS") {
      res.status(409).json({ error: "Organization ID already registered" });
      return;
    }
    if (message === "EMAIL_EXISTS" || message === "DUPLICATE") {
      res.status(409).json({ error: "Email already registered" });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Signup failed" });
  }
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }

  try {
    const result = await authService.login(parsed.data);
    res.json(result);
  } catch (err) {
    if ((err as Error).message === "INVALID_CREDENTIALS") {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

export default router;
