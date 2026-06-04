import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import * as employeeService from "../services/employee.service.js";

const router = Router();

const employeeBodySchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().optional().nullable(),
  department: z.string().max(100).optional().nullable(),
  jobTitle: z.string().max(100).optional().nullable(),
  salary: z.number().nonnegative().optional().nullable(),
  hiredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
});

router.use(requireAuth);

router.get("/", async (req, res) => {
  const employees = await employeeService.listEmployees(req.auth!.schemaName);
  res.json({ employees });
});

router.get("/:id", async (req, res) => {
  const employee = await employeeService.getEmployee(
    req.auth!.schemaName,
    req.params.id
  );
  if (!employee) {
    res.status(404).json({ error: "Employee not found" });
    return;
  }
  res.json({ employee });
});

router.post("/", async (req, res) => {
  const parsed = employeeBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }

  const employee = await employeeService.createEmployee(
    req.auth!.schemaName,
    parsed.data
  );
  res.status(201).json({ employee });
});

router.put("/:id", async (req, res) => {
  const parsed = employeeBodySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }

  const employee = await employeeService.updateEmployee(
    req.auth!.schemaName,
    req.params.id,
    parsed.data
  );
  if (!employee) {
    res.status(404).json({ error: "Employee not found" });
    return;
  }
  res.json({ employee });
});

router.delete("/:id", async (req, res) => {
  const deleted = await employeeService.deleteEmployee(
    req.auth!.schemaName,
    req.params.id
  );
  if (!deleted) {
    res.status(404).json({ error: "Employee not found" });
    return;
  }
  res.status(204).send();
});

export default router;
