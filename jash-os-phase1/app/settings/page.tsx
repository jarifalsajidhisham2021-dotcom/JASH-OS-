
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  Upload,
  Palette,
  Database,
  ShieldCheck,
  Smartphone,
  Monitor,
  Sun,
  Moon,
  RefreshCw,
  Info,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  Settings as SettingsIcon,
  ChevronRight,
  FileJson,
} from "lucide-react";
import { useTheme, type ThemeName } from "../theme-provider";

const THEMES: {
  id: ThemeName;
  name: string;
  description: string;
  colors: string[];
}[] = [
  {
    id: "medical-classic",
    name: "Medical Classic",
    description: "Charcoal, soft ruby and clinical contrast.",
    colors: ["#202329", "#30343B", "#713542", "#D69AA5"],
  },
  {
    id: "medical-futuristic",
    name: "Medical Futuristic",
    description: "Midnight navy with surgical red accents.",
    colors: ["#101B2D", "#1D3048", "#A92740", "#42BBD0"],
  },
  {
    id: "arctic-clinical",
    name: "Arctic Clinical",
    description: "Cool clinical surfaces and medical tones.",
    colors: ["#EAF0F4", "#FFFFFF", "#6CA9CE", "#167C72"],
  },
  {
    id: "surgical-night",
    name: "Surgical Night",
    description: "Near-black surfaces with titanium and orange.",
    colors: ["#151515", "#242424", "#858F99", "#E87524"],
  },
];

const BACKUP_VERSION = 1;
const BACKUP_PREFIX = "jash-os-backup";

type Notice = {
  type: "success" | "error" | "info";
  message: string;
};

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  const [notice, setNotice] = useState<Notice | null>(null);
  const [storageSize, setStorageSize] = useState("Calculating...");
  const [storageCount, setStorageCount] = useState(0);
  const [lastBackup, setLastBackup] = useState("");
  const [restoring, setRestoring] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshStorage = () => {
    try {
      const entries = Object.keys(localStorage).filter((key) =>
        key.startsWith("jash-")
      );

      let bytes = 0;

      entries.forEach((key) => {
        const value = localStorage.getItem(key) || "";
        bytes += new Blob([key + value]).size;
      });

      setStorageCount(entries.length);

      if (bytes < 1024) {
        setStorageSize(`${bytes} B`);
      } else if (bytes < 1024 * 1024) {
        setStorageSize(`${(bytes / 1024).toFixed(1)} KB`);
      } else {
        setStorageSize(`${(bytes / (1024 * 1024)).toFixed(2)} MB`);
      }
    } catch {
      setStorageSize("Unavailable");
    }
  };

  useEffect(() => {
    refreshStorage();

    const saved = localStorage.getItem("jash-os-last-backup");
    if (saved) setLastBackup(saved);
  }, []);

  const showNotice = (
    type: Notice["type"],
    message: string
  ) => {
    setNotice({ type, message });
  };

  const exportBackup = () => {
    try {
      const data: Record<string, string> = {};

      Object.keys(localStorage)
        .filter((key) => key.startsWith("jash-"))
        .forEach((key) => {
          const value = localStorage.getItem(key);
          if (value !== null) data[key] = value;
        });

      const backup = {
        application: "JASH OS",
        backupVersion: BACKUP_VERSION,
        createdAt: new Date().toISOString(),
        data,
      };

      const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const date = new Date().toISOString().slice(0, 10);

      link.href = url;
      link.download = `${BACKUP_PREFIX}-${date}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      const timestamp = new Date().toLocaleString();
      localStorage.setItem("jash-os-last-backup", timestamp);

      setLastBackup(timestamp);
      refreshStorage();

      showNotice(
        "success",
        `Backup downloaded successfully. ${Object.keys(data).length} data records included.`
      );
    } catch {
      showNotice("error", "Backup could not be created.");
    }
  };

  const importBackup = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setRestoring(true);

    try {
      const text = await file.text();
      const backup = JSON.parse(text);

      if (
        backup.application !== "JASH OS" ||
        backup.backupVersion !== BACKUP_VERSION ||
        !backup.data ||
        typeof backup.data !== "object" ||
        Array.isArray(backup.data)
      ) {
        throw new Error("Invalid JASH OS backup file.");
      }

      const entries = Object.entries(backup.data) as [string, unknown][];

      if (
        entries.length === 0 ||
        entries.some(
          ([key, value]) =>
            !key.startsWith("jash-") ||
            typeof value !== "string"
        )
      ) {
        throw new Error("Backup contains invalid data.");
      }

      const confirmed = window.confirm(
        "Restore this JASH OS backup?\n\nExisting JASH OS data with matching keys will be replaced. Other saved data will remain untouched.\n\nFor safety, download a backup of your current data before continuing."
      );

      if (!confirmed) {
        setRestoring(false);
        event.target.value = "";
        return;
      }

      // The validation above guarantees every backup value is a string.
      const validEntries = entries as [string, string][];

      validEntries.forEach(([key, value]) => {
        localStorage.setItem(key, value);
      });

      const restoredTheme = backup.data["jash-os-theme-v1"];

      if (
        restoredTheme === "medical-classic" ||
        restoredTheme === "medical-futuristic" ||
        restoredTheme === "arctic-clinical" ||
        restoredTheme === "surgical-night"
      ) {
        setTheme(restoredTheme);
      }

      showNotice(
        "success",
        "Backup restored successfully. Reloading JASH OS..."
      );

      window.setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error
          ? error.message
          : "Could not restore this backup."
      );
    } finally {
      setRestoring(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const selectedTheme =
    THEMES.find((item) => item.id === theme)?.name || "Medical Classic";

  return (
    <main className="settings-page">
      <header className="settings-topbar">
        <button
          className="back-button"
          onClick={() => (window.location.href = "/")}
          aria-label="Back to dashboard"
        >
          <ArrowLeft size={19} />
        </button>

        <div className="topbar-heading">
          <span className="eyebrow">JASH OS / CONTROL CENTER</span>
          <h1>Settings</h1>
        </div>

        <div className="settings-top-icon">
          <SettingsIcon size={21} />
        </div>
      </header>

      <div className="settings-content">
        <section className="welcome-section">
          <div className="welcome-icon">
            <SettingsIcon size={23} />
          </div>
          <div>
            <h2>Personalize your workspace.</h2>
            <p>
              Manage your appearance, protect your study data
              and configure your JASH OS experience.
            </p>
          </div>
        </section>

        {notice && (
          <div className={`notice ${notice.type}`}>
            {notice.type === "success" ? (
              <CheckCircle2 size={19} />
            ) : (
              <AlertCircle size={19} />
            )}
            <span>{notice.message}</span>
            <button
              onClick={() => setNotice(null)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        {/* THEME STUDIO */}
        <section className="settings-section">
          <div className="section-heading">
            <div className="section-icon">
              <Palette size={20} />
            </div>
            <div>
              <h2>Theme Studio</h2>
              <p>Choose the appearance of your entire workspace.</p>
            </div>
          </div>

          <div className="active-theme">
            <div>
              <span className="small-label">CURRENT THEME</span>
              <strong>{selectedTheme}</strong>
            </div>
            <span className="active-indicator">
              <Check size={14} /> Active
            </span>
          </div>

          <div className="theme-grid">
            {THEMES.map((item) => {
              const active = theme === item.id;

              return (
                <button
                  key={item.id}
                  className={`theme-card ${active ? "selected" : ""}`}
                  onClick={() => {
                    setTheme(item.id);
                    showNotice(
                      "success",
                      `${item.name} theme applied across JASH OS.`
                    );
                  }}
                  aria-pressed={active}
                >
                  <div className="theme-preview">
                    <div
                      className="preview-sidebar"
                      style={{ background: item.colors[0] }}
                    />
                    <div
                      className="preview-main"
                      style={{ background: item.colors[1] }}
                    >
                      <div
                        className="preview-line"
                        style={{ background: item.colors[2] }}
                      />
                      <div
                        className="preview-card"
                        style={{ background: item.colors[0] }}
                      />
                      <div className="preview-dots">
                        {item.colors.map((color, index) => (
                          <span
                            key={index}
                            style={{ background: color }}
                          />
                        ))}
                      </div>
                    </div>
                    {active && (
                      <span className="theme-check">
                        <Check size={15} />
                      </span>
                    )}
                  </div>

                  <div className="theme-info">
                    <strong>{item.name}</strong>
                    <span>{item.description}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="theme-note">
            <ShieldCheck size={17} />
            <span>
              Your selected theme is saved automatically and
              synchronized across supported pages.
            </span>
          </div>
        </section>

        {/* DATA MANAGEMENT */}
        <section className="settings-section">
          <div className="section-heading">
            <div className="section-icon">
              <Database size={20} />
            </div>
            <div>
              <h2>Data Management</h2>
              <p>Your academic and personal workspace data.</p>
            </div>
          </div>

          <div className="storage-card">
            <div className="storage-main">
              <div className="storage-icon">
                <HardDrive size={21} />
              </div>
              <div>
                <span className="small-label">LOCAL STORAGE</span>
                <strong>{storageSize}</strong>
                <p>{storageCount} JASH OS data records</p>
              </div>
            </div>
            <button
              className="refresh-button"
              onClick={refreshStorage}
              aria-label="Refresh storage information"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          <div className="data-action">
            <div className="data-action-icon">
              <Download size={20} />
            </div>
            <div className="data-action-text">
              <strong>Create Data Backup</strong>
              <p>
                Download your saved JASH OS data as a JSON file.
              </p>
            </div>
            <button
              className="primary-action"
              onClick={exportBackup}
            >
              <Download size={16} />
              Backup
            </button>
          </div>

          <div className="data-action">
            <div className="data-action-icon">
              <Upload size={20} />
            </div>
            <div className="data-action-text">
              <strong>Restore Data</strong>
              <p>
                Import a previously downloaded JASH OS backup.
              </p>
            </div>
            <button
              className="secondary-action"
              onClick={() => fileInputRef.current?.click()}
              disabled={restoring}
            >
              <Upload size={16} />
              {restoring ? "Restoring..." : "Restore"}
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={importBackup}
            hidden
          />

          <div className="backup-info">
            <Info size={17} />
            <div>
              <strong>Backup reminder</strong>
              <p>
                Keep a copy of your backup somewhere safe.
                Restoring replaces matching saved records.
                It does not delete unrelated browser data.
              </p>
              {lastBackup && (
                <span>Last backup: {lastBackup}</span>
              )}
            </div>
          </div>
        </section>

        {/* APP INFORMATION */}
        <section className="settings-section">
          <div className="section-heading">
            <div className="section-icon">
              <Info size={20} />
            </div>
            <div>
              <h2>About JASH OS</h2>
              <p>Your personal medical study operating system.</p>
            </div>
          </div>

          <div className="info-list">
            <div className="info-row">
              <div className="info-row-icon">
                <Smartphone size={18} />
              </div>
              <div>
                <strong>Application</strong>
                <span>JASH OS</span>
              </div>
              <ChevronRight size={17} className="info-chevron" />
            </div>

            <div className="info-row">
              <div className="info-row-icon">
                <FileJson size={18} />
              </div>
              <div>
                <strong>Version</strong>
                <span>1.0 · Personal Edition</span>
              </div>
              <ChevronRight size={17} className="info-chevron" />
            </div>

            <div className="info-row">
              <div className="info-row-icon">
                <ShieldCheck size={18} />
              </div>
              <div>
                <strong>Data storage</strong>
                <span>Browser local storage</span>
              </div>
              <ChevronRight size={17} className="info-chevron" />
            </div>

            <div className="info-row">
              <div className="info-row-icon">
                <Monitor size={18} />
              </div>
              <div>
                <strong>Current appearance</strong>
                <span>{selectedTheme}</span>
              </div>
              <ChevronRight size={17} className="info-chevron" />
            </div>
          </div>
        </section>

        <footer className="settings-footer">
          <div className="footer-logo">
            <span>J</span>
          </div>
          <strong>JASH OS</strong>
          <p>Organize. Study. Progress.</p>
          <span>Made for your medical journey.</span>
        </footer>
      </div>

      <style jsx global>{`
        .settings-page {
          min-height: 100vh;
          background: var(--bg);
          color: var(--text);
          padding-bottom: 50px;
        }

        .settings-topbar {
          height: 82px;
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 0 28px;
          border-bottom: 1px solid var(--border);
          background: var(--panel);
        }

        .back-button,
        .settings-top-icon,
        .refresh-button {
          width: 42px;
          height: 42px;
          border: 1px solid var(--border);
          background: transparent;
          color: var(--text);
          border-radius: 12px;
          display: grid;
          place-items: center;
          cursor: pointer;
        }

        .topbar-heading {
          flex: 1;
        }

        .eyebrow,
        .small-label {
          color: var(--muted);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .topbar-heading h1 {
          margin: 3px 0 0;
          font-size: 21px;
          font-weight: 800;
        }

        .settings-top-icon {
          color: var(--accent);
        }

        .settings-content {
          width: min(100% - 40px, 920px);
          margin: 30px auto;
          display: flex;
          flex-direction: column;
          gap: 22px;
        }

        .welcome-section {
          display: flex;
          gap: 17px;
          align-items: center;
          padding: 24px;
          border: 1px solid var(--border);
          border-radius: 18px;
          background: var(--panel);
        }

        .welcome-icon,
        .section-icon {
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 14px;
          background: color-mix(in srgb, var(--accent) 16%, transparent);
          color: var(--accent);
        }

        .welcome-section h2 {
          font-size: 19px;
          margin: 0 0 7px;
        }

        .welcome-section p,
        .section-heading p {
          font-size: 13px;
          color: var(--muted);
          margin: 0;
          line-height: 1.6;
        }

        .settings-section {
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 18px;
          padding: 24px;
        }

        .section-heading {
          display: flex;
          gap: 14px;
          align-items: center;
          margin-bottom: 23px;
        }

        .section-heading h2 {
          font-size: 17px;
          margin: 0 0 5px;
        }

        .active-theme {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 16px;
          border: 1px solid var(--border);
          border-radius: 12px;
          margin-bottom: 16px;
        }

        .active-theme > div {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .active-theme strong {
          font-size: 14px;
        }

        .active-indicator {
          display: flex;
          align-items: center;
          gap: 5px;
          color: var(--accent);
          font-size: 12px;
          font-weight: 700;
        }

        .theme-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .theme-card {
          min-width: 0;
          overflow: hidden;
          padding: 0;
          text-align: left;
          color: var(--text);
          border: 1px solid var(--border);
          background: transparent;
          border-radius: 14px;
          cursor: pointer;
          transition: border-color 0.2s, transform 0.2s;
        }

        .theme-card:hover {
          transform: translateY(-2px);
        }

        .theme-card.selected {
          border: 2px solid var(--accent);
        }

        .theme-preview {
          height: 112px;
          display: flex;
          position: relative;
          overflow: hidden;
        }

        .preview-sidebar {
          width: 23%;
          height: 100%;
        }

        .preview-main {
          flex: 1;
          padding: 13px;
        }

        .preview-line {
          width: 48%;
          height: 9px;
          border-radius: 5px;
          margin-bottom: 12px;
        }

        .preview-card {
          height: 37px;
          border-radius: 7px;
          margin-bottom: 9px;
        }

        .preview-dots {
          display: flex;
          gap: 5px;
        }

        .preview-dots span {
          width: 13px;
          height: 13px;
          border-radius: 50%;
        }

        .theme-check {
          position: absolute;
          top: 9px;
          right: 9px;
          width: 25px;
          height: 25px;
          border-radius: 50%;
          background: var(--accent);
          color: white;
          display: grid;
          place-items: center;
        }

        .theme-info {
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .theme-info strong {
          font-size: 13px;
        }

        .theme-info span {
          color: var(--muted);
          font-size: 11px;
          line-height: 1.5;
        }

        .theme-note,
        .backup-info {
          display: flex;
          gap: 10px;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.6;
          margin-top: 17px;
        }

        .theme-note svg,
        .backup-info > svg {
          flex-shrink: 0;
          color: var(--accent);
          margin-top: 1px;
        }

        .storage-card {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 17px;
          border: 1px solid var(--border);
          border-radius: 13px;
          margin-bottom: 14px;
        }

        .storage-main {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .storage-icon,
        .data-action-icon,
        .info-row-icon {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          background: color-mix(in srgb, var(--accent) 14%, transparent);
          color: var(--accent);
          flex-shrink: 0;
        }

        .storage-main > div:last-child {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .storage-main strong {
          font-size: 18px;
        }

        .storage-main p {
          font-size: 11px;
          color: var(--muted);
          margin: 0;
        }

        .refresh-button {
          width: 36px;
          height: 36px;
        }

        .data-action {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 16px 0;
          border-bottom: 1px solid var(--border);
        }

        .data-action:last-of-type {
          border-bottom: none;
        }

        .data-action-text {
          flex: 1;
          min-width: 0;
        }

        .data-action-text strong {
          font-size: 13px;
          display: block;
          margin-bottom: 5px;
        }

        .data-action-text p {
          color: var(--muted);
          font-size: 11px;
          line-height: 1.5;
          margin: 0;
        }

        .primary-action,
        .secondary-action {
          border: none;
          border-radius: 10px;
          padding: 10px 13px;
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }

        .primary-action {
          background: var(--accent);
          color: white;
        }

        .secondary-action {
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text);
        }

        .secondary-action:disabled {
          opacity: 0.5;
          cursor: wait;
        }

        .backup-info {
          padding: 14px;
          border-radius: 12px;
          background: color-mix(in srgb, var(--accent) 7%, transparent);
        }

        .backup-info strong {
          color: var(--text);
          font-size: 12px;
        }

        .backup-info p {
          margin: 4px 0;
        }

        .backup-info span {
          font-size: 11px;
          color: var(--muted);
        }

        .info-list {
          display: flex;
          flex-direction: column;
        }

        .info-row {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 13px 0;
          border-bottom: 1px solid var(--border);
        }

        .info-row:last-child {
          border-bottom: none;
        }

        .info-row-icon {
          width: 37px;
          height: 37px;
        }

        .info-row > div:nth-child(2) {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .info-row strong {
          font-size: 12px;
        }

        .info-row span {
          color: var(--muted);
          font-size: 11px;
        }

        .info-chevron {
          color: var(--muted);
        }

        .settings-footer {
          text-align: center;
          padding: 22px 10px;
          display: flex;
          align-items: center;
          flex-direction: column;
          gap: 7px;
          color: var(--muted);
        }

        .footer-logo {
          width: 38px;
          height: 38px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          background: var(--accent);
          color: white;
          font-weight: 900;
          font-size: 20px;
          margin-bottom: 5px;
        }

        .settings-footer strong {
          color: var(--text);
          font-size: 13px;
          letter-spacing: 2px;
        }

        .settings-footer p,
        .settings-footer > span {
          margin: 0;
          font-size: 11px;
        }

        .notice {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 13px 15px;
          border: 1px solid var(--border);
          border-radius: 12px;
          font-size: 12px;
          line-height: 1.5;
        }

        .notice.success {
          color: #43b98b;
        }

        .notice.error {
          color: #e47777;
        }

        .notice.info {
          color: var(--accent);
        }

        .notice span {
          flex: 1;
        }

        .notice button {
          border: none;
          background: transparent;
          color: inherit;
          font-size: 20px;
          cursor: pointer;
        }

        @media (max-width: 600px) {
          .settings-topbar {
            height: 70px;
            padding: 0 15px;
          }

          .settings-content {
            width: calc(100% - 24px);
            margin: 17px auto;
            gap: 14px;
          }

          .welcome-section {
            padding: 17px;
            align-items: flex-start;
          }

          .welcome-section h2 {
            font-size: 16px;
          }

          .welcome-section p {
            font-size: 12px;
          }

          .settings-section {
            padding: 17px;
            border-radius: 15px;
          }

          .section-heading {
            gap: 11px;
            margin-bottom: 18px;
          }

          .section-heading h2 {
            font-size: 15px;
          }

          .section-heading p {
            font-size: 11px;
          }

          .section-icon {
            width: 41px;
            height: 41px;
          }

          .theme-grid {
            gap: 10px;
          }

          .theme-preview {
            height: 88px;
          }

          .theme-info {
            padding: 10px;
          }

          .theme-info strong {
            font-size: 11px;
          }

          .theme-info span {
            font-size: 10px;
          }

          .data-action {
            gap: 9px;
          }

          .data-action-icon {
            width: 35px;
            height: 35px;
          }

          .data-action-text strong {
            font-size: 11px;
          }

          .data-action-text p {
            font-size: 10px;
          }

          .primary-action,
          .secondary-action {
            padding: 9px;
            font-size: 10px;
          }
        }

        @media (max-width: 370px) {
          .theme-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}
