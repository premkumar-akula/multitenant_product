import { pool } from "../db/pool.js";

export type EmployeeInput = {
  firstName: string;
  lastName: string;
  email?: string | null;
  department?: string | null;
  jobTitle?: string | null;
  salary?: number | null;
  hiredAt?: string | null;
};

export type Employee = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  department: string | null;
  job_title: string | null;
  salary: string | null;
  hired_at: string | null;
  created_at: string;
  updated_at: string;
};

function qualified(schemaName: string, table: string) {
  return `"${schemaName}".${table}`;
}

export async function listEmployees(schemaName: string): Promise<Employee[]> {
  const table = qualified(schemaName, "employees");
  const result = await pool.query(
    `SELECT * FROM ${table} ORDER BY last_name, first_name`
  );
  return result.rows;
}

export async function getEmployee(
  schemaName: string,
  id: string
): Promise<Employee | null> {
  const table = qualified(schemaName, "employees");
  const result = await pool.query(`SELECT * FROM ${table} WHERE id = $1`, [id]);
  return result.rows[0] ?? null;
}

export async function createEmployee(
  schemaName: string,
  input: EmployeeInput
): Promise<Employee> {
  const table = qualified(schemaName, "employees");
  const result = await pool.query(
    `INSERT INTO ${table}
       (first_name, last_name, email, department, job_title, salary, hired_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      input.firstName,
      input.lastName,
      input.email ?? null,
      input.department ?? null,
      input.jobTitle ?? null,
      input.salary ?? null,
      input.hiredAt ?? null,
    ]
  );
  return result.rows[0];
}

export async function updateEmployee(
  schemaName: string,
  id: string,
  input: Partial<EmployeeInput>
): Promise<Employee | null> {
  const existing = await getEmployee(schemaName, id);
  if (!existing) return null;

  const table = qualified(schemaName, "employees");
  const result = await pool.query(
    `UPDATE ${table}
     SET first_name = $1,
         last_name = $2,
         email = $3,
         department = $4,
         job_title = $5,
         salary = $6,
         hired_at = $7,
         updated_at = NOW()
     WHERE id = $8
     RETURNING *`,
    [
      input.firstName ?? existing.first_name,
      input.lastName ?? existing.last_name,
      input.email !== undefined ? input.email : existing.email,
      input.department !== undefined ? input.department : existing.department,
      input.jobTitle !== undefined ? input.jobTitle : existing.job_title,
      input.salary !== undefined ? input.salary : existing.salary,
      input.hiredAt !== undefined ? input.hiredAt : existing.hired_at,
      id,
    ]
  );
  return result.rows[0];
}

export async function deleteEmployee(
  schemaName: string,
  id: string
): Promise<boolean> {
  const table = qualified(schemaName, "employees");
  const result = await pool.query(
    `DELETE FROM ${table} WHERE id = $1 RETURNING id`,
    [id]
  );
  return result.rowCount !== null && result.rowCount > 0;
}
