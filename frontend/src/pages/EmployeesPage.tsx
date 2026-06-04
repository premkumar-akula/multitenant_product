import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  api,
  type Employee,
  type EmployeeForm,
} from "../api";
import { useAuth } from "../context/AuthContext";

const emptyForm: EmployeeForm = {
  firstName: "",
  lastName: "",
  email: "",
  department: "",
  jobTitle: "",
  salary: undefined,
  hiredAt: "",
};

export default function EmployeesPage() {
  const { user, logout } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<EmployeeForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<{ employees: Employee[] }>("/api/employees");
      setEmployees(res.employees);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function startEdit(emp: Employee) {
    setEditingId(emp.id);
    setForm({
      firstName: emp.first_name,
      lastName: emp.last_name,
      email: emp.email ?? "",
      department: emp.department ?? "",
      jobTitle: emp.job_title ?? "",
      salary: emp.salary ? Number(emp.salary) : undefined,
      hiredAt: emp.hired_at ?? "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const body = {
      ...form,
      email: form.email || null,
      department: form.department || null,
      jobTitle: form.jobTitle || null,
      hiredAt: form.hiredAt || null,
      salary: form.salary ?? null,
    };

    try {
      if (editingId) {
        await api(`/api/employees/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(body),
        });
      } else {
        await api("/api/employees", {
          method: "POST",
          body: JSON.stringify(body),
        });
      }
      cancelEdit();
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this employee?")) return;
    setError("");
    try {
      await api(`/api/employees/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="layout">
      <header className="header">
        <div>
          <h1>Employees</h1>
          <p className="muted">
            Org: <strong>{user?.orgId}</strong> · Client DB:{" "}
            <code>{user?.schemaName}</code>
          </p>
        </div>
        <button type="button" className="secondary" onClick={logout}>
          Log out
        </button>
      </header>

      <section className="card">
        <h2>{editingId ? "Update employee" : "Add employee"}</h2>
        <form className="grid-form" onSubmit={handleSubmit}>
          <label>
            First name
            <input
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              required
            />
          </label>
          <label>
            Last name
            <input
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            Department
            <input
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </label>
          <label>
            Job title
            <input
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
            />
          </label>
          <label>
            Salary
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.salary ?? ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  salary: e.target.value ? Number(e.target.value) : undefined,
                })
              }
            />
          </label>
          <label>
            Hired at
            <input
              type="date"
              value={form.hiredAt}
              onChange={(e) => setForm({ ...form, hiredAt: e.target.value })}
            />
          </label>
          <div className="form-actions">
            <button type="submit">{editingId ? "Save" : "Add"}</button>
            {editingId && (
              <button type="button" className="secondary" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h2>Team ({employees.length})</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : employees.length === 0 ? (
          <p className="muted">No employees yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Department</th>
                <th>Title</th>
                <th>Email</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td>
                    {emp.first_name} {emp.last_name}
                  </td>
                  <td>{emp.department ?? "—"}</td>
                  <td>{emp.job_title ?? "—"}</td>
                  <td>{emp.email ?? "—"}</td>
                  <td className="row-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => startEdit(emp)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => handleDelete(emp.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
