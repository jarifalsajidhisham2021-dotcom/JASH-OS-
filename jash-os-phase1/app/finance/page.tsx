
"use client";

import { useEffect, useMemo, useState } from "react";

type TransactionType = "Income" | "Expense";

type Transaction = {
  id: string;
  title: string;
  type: TransactionType;
  category: string;
  amount: number;
  date: string;
  note: string;
};

type FinanceData = {
  transactions: Transaction[];
  monthlyBudget: number;
  savingsGoal: number;
  currency: string;
};

const KEY = "jash-finance-v1";

const categories = [
  "Food",
  "Transport",
  "Education",
  "Medical",
  "Shopping",
  "Entertainment",
  "Bills",
  "Tuition",
  "Salary",
  "Allowance",
  "Savings",
  "Other",
];

const currencies = ["BDT", "USD", "GBP", "EUR", "SAR"];

function localDate() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount || 0);
  } catch {
    return `${currency} ${(amount || 0).toFixed(2)}`;
  }
}

const emptyForm = {
  title: "",
  type: "Expense" as TransactionType,
  category: "Food",
  amount: "",
  date: localDate(),
  note: "",
};

function readSavedData(): FinanceData {
  const defaults: FinanceData = {
    transactions: [],
    monthlyBudget: 10000,
    savingsGoal: 50000,
    currency: "BDT",
  };

  if (typeof window === "undefined") return defaults;

  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults;

    const saved = JSON.parse(raw);

    // Keep compatibility with previously saved Finance records.
    const transactions = Array.isArray(saved.transactions)
      ? saved.transactions.map((item: any, index: number) => ({
          id: String(item.id ?? index),
          title: String(item.title ?? item.name ?? item.description ?? "Untitled"),
          type: (item.type === "Income" || item.type === "income"
            ? "Income"
            : "Expense") as TransactionType,
          category: String(item.category ?? "Other"),
          amount: Number(item.amount ?? 0),
          date: String(item.date ?? localDate()),
          note: String(item.note ?? ""),
        }))
      : [];

    return {
      transactions,
      monthlyBudget: Number(
        saved.monthlyBudget ?? saved.budget ?? defaults.monthlyBudget
      ),
      savingsGoal: Number(
        saved.savingsGoal ?? saved.savings ?? defaults.savingsGoal
      ),
      currency: currencies.includes(saved.currency)
        ? saved.currency
        : "BDT",
    };
  } catch {
    return defaults;
  }
}

export default function FinancePage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState(10000);
  const [savingsGoal, setSavingsGoal] = useState(50000);
  const [currency, setCurrency] = useState("BDT");

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState("All");
  const [selectedMonth, setSelectedMonth] = useState(
    localDate().slice(0, 7)
  );
  const [search, setSearch] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = readSavedData();
    setTransactions(saved.transactions);
    setMonthlyBudget(saved.monthlyBudget);
    setSavingsGoal(saved.savingsGoal);
    setCurrency(saved.currency);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;

    const data: FinanceData = {
      transactions,
      monthlyBudget,
      savingsGoal,
      currency,
    };

    localStorage.setItem(KEY, JSON.stringify(data));
  }, [transactions, monthlyBudget, savingsGoal, currency, loaded]);

  const monthlyTransactions = useMemo(
    () =>
      transactions.filter((item) => item.date.slice(0, 7) === selectedMonth),
    [transactions, selectedMonth]
  );

  const totalIncome = monthlyTransactions
    .filter((item) => item.type === "Income")
    .reduce((sum, item) => sum + item.amount, 0);

  const totalExpenses = monthlyTransactions
    .filter((item) => item.type === "Expense")
    .reduce((sum, item) => sum + item.amount, 0);

  const balance = totalIncome - totalExpenses;

  const spentPercent =
    monthlyBudget > 0
      ? Math.min((totalExpenses / monthlyBudget) * 100, 100)
      : 0;

  const savingsProgress =
    savingsGoal > 0
      ? Math.min((Math.max(balance, 0) / savingsGoal) * 100, 100)
      : 0;

  const filteredTransactions = useMemo(() => {
    return monthlyTransactions
      .filter((item) => {
        const matchesType =
          filterType === "All" || item.type === filterType;

        const matchesSearch =
          item.title.toLowerCase().includes(search.toLowerCase()) ||
          item.category.toLowerCase().includes(search.toLowerCase()) ||
          item.note.toLowerCase().includes(search.toLowerCase());

        return matchesType && matchesSearch;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [monthlyTransactions, filterType, search]);

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};

    monthlyTransactions
      .filter((item) => item.type === "Expense")
      .forEach((item) => {
        totals[item.category] =
          (totals[item.category] || 0) + item.amount;
      });

    return Object.entries(totals).sort((a, b) => b[1] - a[1]);
  }, [monthlyTransactions]);

  function resetForm() {
    setForm({ ...emptyForm, date: localDate() });
    setEditingId(null);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const amount = Number(form.amount);

    if (!form.title.trim() || !Number.isFinite(amount) || amount <= 0) {
      return;
    }

    const transaction: Transaction = {
      id: editingId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: form.title.trim(),
      type: form.type,
      category: form.category,
      amount,
      date: form.date,
      note: form.note.trim(),
    };

    if (editingId) {
      setTransactions((previous) =>
        previous.map((item) =>
          item.id === editingId ? transaction : item
        )
      );
    } else {
      setTransactions((previous) => [transaction, ...previous]);
    }

    resetForm();
  }

  function editTransaction(item: Transaction) {
    setForm({
      title: item.title,
      type: item.type,
      category: item.category,
      amount: String(item.amount),
      date: item.date,
      note: item.note,
    });

    setEditingId(item.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteTransaction(id: string) {
    if (!window.confirm("Delete this transaction?")) return;

    setTransactions((previous) =>
      previous.filter((item) => item.id !== id)
    );

    if (editingId === id) resetForm();
  }

  function exportCSV() {
    const headers = [
      "Date",
      "Title",
      "Type",
      "Category",
      "Amount",
      "Note",
    ];

    const rows = filteredTransactions.map((item) => [
      item.date,
      item.title,
      item.type,
      item.category,
      item.amount,
      item.note,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `jash-finance-${selectedMonth}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }

  const monthLabel = new Date(
    `${selectedMonth}-01T00:00:00`
  ).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  if (!loaded) {
    return <main className="finance-page">Loading Finance...</main>;
  }

  return (
    <main className="finance-page">
      <style jsx global>{`
        .finance-page {
          min-height: 100vh;
          padding: 30px;
          background: var(--bg);
          color: var(--text);
          box-sizing: border-box;
        }

        .finance-container {
          max-width: 1250px;
          margin: 0 auto;
        }

        .finance-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 26px;
        }

        .finance-header h1 {
          margin: 0;
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -0.8px;
        }

        .finance-header p {
          margin: 7px 0 0;
          color: var(--muted);
          font-size: 14px;
        }

        .finance-card {
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 18px;
          padding: 21px;
          min-width: 0;
        }

        .finance-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 20px;
        }

        .finance-stat-label {
          color: var(--muted);
          font-size: 13px;
          margin-bottom: 12px;
        }

        .finance-stat-value {
          font-size: 25px;
          font-weight: 800;
          overflow-wrap: anywhere;
        }

        .finance-positive {
          color: #38b88a;
        }

        .finance-negative {
          color: #e07886;
        }

        .finance-section-title {
          font-size: 17px;
          font-weight: 750;
          margin: 0 0 17px;
        }

        .finance-main-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.1fr) minmax(300px, 0.9fr);
          gap: 20px;
          align-items: start;
        }

        .finance-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .finance-field {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .finance-field.full {
          grid-column: 1 / -1;
        }

        .finance-field label {
          font-size: 12px;
          font-weight: 650;
          color: var(--muted);
        }

        .finance-input,
        .finance-select {
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
          border: 1px solid var(--border);
          border-radius: 10px;
          background: var(--bg);
          color: var(--text);
          padding: 11px 12px;
          font: inherit;
          font-size: 14px;
          outline: none;
        }

        .finance-input:focus,
        .finance-select:focus {
          border-color: var(--accent2);
        }

        .finance-button {
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 10px 14px;
          background: var(--bg);
          color: var(--text);
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .finance-button:hover {
          border-color: var(--accent2);
          transform: translateY(-1px);
        }

        .finance-button.primary {
          background: var(--accent);
          border-color: var(--accent);
          color: white;
        }

        .finance-button.danger {
          color: #e07886;
        }

        .finance-button-row {
          display: flex;
          gap: 9px;
          flex-wrap: wrap;
          margin-top: 15px;
        }

        .finance-progress-track {
          height: 10px;
          width: 100%;
          background: var(--bg);
          border-radius: 20px;
          overflow: hidden;
          margin: 13px 0 9px;
        }

        .finance-progress-track > div {
          height: 100%;
          border-radius: 20px;
          background: var(--accent2);
          transition: width 0.3s ease;
        }

        .finance-progress-meta {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          color: var(--muted);
          font-size: 12px;
        }

        .finance-budget-stack {
          display: grid;
          gap: 19px;
        }

        .finance-budget-item strong {
          font-size: 16px;
        }

        .finance-budget-item p {
          color: var(--muted);
          font-size: 12px;
          margin: 6px 0 0;
        }

        .finance-month-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 16px;
        }

        .finance-month-row h2 {
          font-size: 17px;
          margin: 0;
        }

        .finance-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .finance-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 620px;
          font-size: 13px;
        }

        .finance-table th {
          text-align: left;
          color: var(--muted);
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          padding: 12px 9px;
          border-bottom: 1px solid var(--border);
        }

        .finance-table td {
          padding: 13px 9px;
          border-bottom: 1px solid var(--border);
          vertical-align: middle;
        }

        .finance-table tr:last-child td {
          border-bottom: none;
        }

        .finance-type {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 750;
        }

        .finance-type.income {
          color: #38b88a;
          background: rgba(56, 184, 138, 0.12);
        }

        .finance-type.expense {
          color: #e07886;
          background: rgba(224, 120, 134, 0.12);
        }

        .finance-actions {
          display: flex;
          gap: 6px;
        }

        .finance-actions button {
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text);
          padding: 6px 8px;
          border-radius: 7px;
          cursor: pointer;
          font-size: 11px;
        }

        .finance-actions button:hover {
          border-color: var(--accent2);
        }

        .finance-category-list {
          display: grid;
          gap: 15px;
        }

        .finance-category-row {
          display: grid;
          gap: 7px;
        }

        .finance-category-heading {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          font-size: 13px;
        }

        .finance-category-heading span:last-child {
          color: var(--muted);
        }

        .finance-category-row .finance-progress-track {
          margin: 0;
          height: 7px;
        }

        .finance-empty {
          text-align: center;
          color: var(--muted);
          padding: 30px 12px;
          font-size: 13px;
        }

        .finance-muted {
          color: var(--muted);
        }

        .finance-bottom-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 20px;
          margin-top: 20px;
        }

        @media (max-width: 900px) {
          .finance-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .finance-main-grid,
          .finance-bottom-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .finance-page {
            padding: 17px 12px;
          }

          .finance-header h1 {
            font-size: 25px;
          }

          .finance-card {
            padding: 16px;
            border-radius: 14px;
          }

          .finance-grid {
            gap: 10px;
          }

          .finance-stat-value {
            font-size: 20px;
          }

          .finance-form-grid {
            grid-template-columns: 1fr;
          }

          .finance-field.full {
            grid-column: auto;
          }
        }
      `}</style>

      <div className="finance-container">
        <header className="finance-header">
          <div>
            <h1>Finance</h1>
            <p>Your personal money management workspace.</p>
          </div>

          <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
            <select
              className="finance-select"
              style={{ width: "auto" }}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {currencies.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <input
              className="finance-input"
              style={{ width: "auto" }}
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </div>
        </header>

        <section className="finance-grid">
          <div className="finance-card">
            <div className="finance-stat-label">Monthly Income</div>
            <div className="finance-stat-value finance-positive">
              {money(totalIncome, currency)}
            </div>
          </div>

          <div className="finance-card">
            <div className="finance-stat-label">Monthly Expenses</div>
            <div className="finance-stat-value finance-negative">
              {money(totalExpenses, currency)}
            </div>
          </div>

          <div className="finance-card">
            <div className="finance-stat-label">Monthly Balance</div>
            <div
              className={`finance-stat-value ${
                balance >= 0 ? "finance-positive" : "finance-negative"
              }`}
            >
              {money(balance, currency)}
            </div>
          </div>

          <div className="finance-card">
            <div className="finance-stat-label">Transactions</div>
            <div className="finance-stat-value">
              {monthlyTransactions.length}
            </div>
          </div>
        </section>

        <section className="finance-main-grid">
          <div className="finance-card">
            <h2 className="finance-section-title">
              {editingId ? "Edit Transaction" : "Add Transaction"}
            </h2>

            <form onSubmit={handleSubmit}>
              <div className="finance-form-grid">
                <div className="finance-field full">
                  <label>Transaction Title</label>
                  <input
                    className="finance-input"
                    placeholder="e.g. Monthly tuition income"
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="finance-field">
                  <label>Type</label>
                  <select
                    className="finance-select"
                    value={form.type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        type: e.target.value as TransactionType,
                        category:
                          e.target.value === "Income" ? "Tuition" : "Food",
                      })
                    }
                  >
                    <option value="Expense">Expense</option>
                    <option value="Income">Income</option>
                  </select>
                </div>

                <div className="finance-field">
                  <label>Category</label>
                  <select
                    className="finance-select"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="finance-field">
                  <label>Amount ({currency})</label>
                  <input
                    className="finance-input"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(e) =>
                      setForm({ ...form, amount: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="finance-field">
                  <label>Date</label>
                  <input
                    className="finance-input"
                    type="date"
                    value={form.date}
                    onChange={(e) =>
                      setForm({ ...form, date: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="finance-field full">
                  <label>Note (optional)</label>
                  <input
                    className="finance-input"
                    placeholder="Add a short note..."
                    value={form.note}
                    onChange={(e) =>
                      setForm({ ...form, note: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="finance-button-row">
                <button className="finance-button primary" type="submit">
                  {editingId ? "Save Changes" : "Add Transaction"}
                </button>

                {editingId && (
                  <button
                    className="finance-button"
                    type="button"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="finance-card">
            <h2 className="finance-section-title">
              Monthly Budget & Savings
            </h2>

            <div className="finance-budget-stack">
              <div className="finance-budget-item">
                <div className="finance-month-row">
                  <strong>Expense Budget</strong>
                  <span className="finance-muted">
                    {Math.round(spentPercent)}% used
                  </span>
                </div>

                <input
                  className="finance-input"
                  type="number"
                  min="0"
                  value={monthlyBudget}
                  onChange={(e) =>
                    setMonthlyBudget(Math.max(0, Number(e.target.value)))
                  }
                  aria-label="Monthly expense budget"
                />

                <div className="finance-progress-track">
                  <div style={{ width: `${spentPercent}%` }} />
                </div>

                <div className="finance-progress-meta">
                  <span>Spent: {money(totalExpenses, currency)}</span>
                  <span>Budget: {money(monthlyBudget, currency)}</span>
                </div>

                <p>
                  {totalExpenses > monthlyBudget
                    ? "You have exceeded your monthly budget."
                    : `Remaining: ${money(
                        Math.max(monthlyBudget - totalExpenses, 0),
                        currency
                      )}`}
                </p>
              </div>

              <div className="finance-budget-item">
                <div className="finance-month-row">
                  <strong>Savings Goal</strong>
                  <span className="finance-muted">
                    {Math.round(savingsProgress)}%
                  </span>
                </div>

                <input
                  className="finance-input"
                  type="number"
                  min="0"
                  value={savingsGoal}
                  onChange={(e) =>
                    setSavingsGoal(Math.max(0, Number(e.target.value)))
                  }
                  aria-label="Savings goal"
                />

                <div className="finance-progress-track">
                  <div style={{ width: `${savingsProgress}%` }} />
                </div>

                <div className="finance-progress-meta">
                  <span>Current balance: {money(Math.max(balance, 0), currency)}</span>
                  <span>Goal: {money(savingsGoal, currency)}</span>
                </div>

                <p>
                  {savingsGoal > 0 && balance >= savingsGoal
                    ? "Your savings goal has been reached!"
                    : "Your monthly positive balance is used as a simple savings progress indicator."}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="finance-card" style={{ marginTop: 20 }}>
          <div className="finance-month-row">
            <div>
              <h2 className="finance-section-title" style={{ marginBottom: 5 }}>
                Transaction History
              </h2>
              <span className="finance-muted" style={{ fontSize: 12 }}>
                {monthLabel}
              </span>
            </div>

            <button className="finance-button" onClick={exportCSV}>
              Export CSV
            </button>
          </div>

          <div
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 15,
            }}
          >
            <input
              className="finance-input"
              style={{ flex: "1 1 180px" }}
              placeholder="Search transactions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              className="finance-select"
              style={{ width: "auto" }}
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="All">All transactions</option>
              <option value="Income">Income only</option>
              <option value="Expense">Expenses only</option>
            </select>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="finance-empty">
              No transactions found for {monthLabel}.
              <br />
              Add a transaction to start tracking your money.
            </div>
          ) : (
            <div className="finance-table-wrap">
              <table className="finance-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTransactions.map((item) => (
                    <tr key={item.id}>
                      <td>{item.date}</td>
                      <td>
                        <strong>{item.title}</strong>
                        {item.note && (
                          <div
                            className="finance-muted"
                            style={{ fontSize: 11, marginTop: 4 }}
                          >
                            {item.note}
                          </div>
                        )}
                      </td>
                      <td>{item.category}</td>
                      <td>
                        <span
                          className={`finance-type ${
                            item.type === "Income" ? "income" : "expense"
                          }`}
                        >
                          {item.type}
                        </span>
                      </td>
                      <td
                        className={
                          item.type === "Income"
                            ? "finance-positive"
                            : "finance-negative"
                        }
                      >
                        <strong>
                          {item.type === "Income" ? "+" : "-"}
                          {money(item.amount, currency)}
                        </strong>
                      </td>
                      <td>
                        <div className="finance-actions">
                          <button
                            onClick={() => editTransaction(item)}
                            type="button"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteTransaction(item.id)}
                            type="button"
                            style={{ color: "#e07886" }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="finance-bottom-grid">
          <div className="finance-card">
            <h2 className="finance-section-title">
              Expense by Category
            </h2>

            {categoryTotals.length === 0 ? (
              <div className="finance-empty">
                No expenses recorded this month.
              </div>
            ) : (
              <div className="finance-category-list">
                {categoryTotals.map(([category, amount]) => {
                  const percentage =
                    totalExpenses > 0
                      ? (amount / totalExpenses) * 100
                      : 0;

                  return (
                    <div className="finance-category-row" key={category}>
                      <div className="finance-category-heading">
                        <strong>{category}</strong>
                        <span>
                          {money(amount, currency)} ·{" "}
                          {Math.round(percentage)}%
                        </span>
                      </div>

                      <div className="finance-progress-track">
                        <div style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="finance-card">
            <h2 className="finance-section-title">
              Finance Overview
            </h2>

            <div style={{ display: "grid", gap: 16 }}>
              <div>
                <div className="finance-stat-label">
                  Highest expense category
                </div>
                <strong style={{ fontSize: 19 }}>
                  {categoryTotals.length > 0
                    ? categoryTotals[0][0]
                    : "Not available"}
                </strong>
              </div>

              <div>
                <div className="finance-stat-label">
                  Average expense per transaction
                </div>
                <strong style={{ fontSize: 19 }}>
                  {money(
                    monthlyTransactions.filter(
                      (item) => item.type === "Expense"
                    ).length > 0
                      ? totalExpenses /
                          monthlyTransactions.filter(
                            (item) => item.type === "Expense"
                          ).length
                      : 0,
                    currency
                  )}
                </strong>
              </div>

              <div>
                <div className="finance-stat-label">
                  Income minus expenses
                </div>
                <strong
                  className={
                    balance >= 0
                      ? "finance-positive"
                      : "finance-negative"
                  }
                  style={{ fontSize: 19 }}
                >
                  {money(balance, currency)}
                </strong>
              </div>

              <p
                className="finance-muted"
                style={{ fontSize: 12, lineHeight: 1.6, margin: 0 }}
              >
                This overview is calculated from transactions recorded for
                the selected month.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
