
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen, Bookmark, BookmarkCheck, Folder, FolderPlus,
  Plus, Search, Trash2, Pencil, X, ExternalLink,
  BookMarked, Filter, Library
} from "lucide-react";

type ResourceType = "Book" | "Notes" | "PDF" | "Website" | "Video" | "Other";

type Resource = {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  type: ResourceType;
  url: string;
  description: string;
  bookmarked: boolean;
  createdAt: string;
};

type FolderItem = {
  id: string;
  name: string;
  subject: string;
};

const RESOURCE_KEY = "jash-medical-library-v1";
const FOLDER_KEY = "jash-medical-library-folders-v1";

const subjects = [
  "Medicine", "Surgery", "Pathology", "Microbiology",
  "Community Medicine", "Pharmacology", "Forensic Medicine",
  "Obstetrics & Gynaecology", "Paediatrics", "Orthopaedics",
  "Ophthalmology", "ENT", "Psychiatry", "Anatomy",
  "Physiology", "Biochemistry", "Other"
];

const resourceTypes: ResourceType[] = [
  "Book", "Notes", "PDF", "Website", "Video", "Other"
];

const emptyResource = {
  title: "",
  subject: "Medicine",
  chapter: "",
  type: "Notes" as ResourceType,
  url: "",
  description: "",
  bookmarked: false
};

const styles = `
.library {
  min-height:100vh;
  background:var(--bg, #202329);
  color:var(--text, #F5F5F5);
  padding:30px;
  transition:background .2s ease,color .2s ease;
}
.library * { box-sizing:border-box; }

.library .muted {
  color:var(--muted, #A0A5AD);
}

.library .panel {
  background:var(--panel, #30343B);
  border:1px solid var(--border, rgba(255,255,255,.12));
  border-radius:16px;
  padding:20px;
}

.library button {
  cursor:pointer;
  border:1px solid transparent;
  border-radius:9px;
  padding:10px 14px;
  font-weight:600;
  transition:background .18s ease,border-color .18s ease,transform .18s ease;
}

.library button:active {
  transform:scale(.98);
}

.library .primary {
  background:var(--accent, #713542);
  color:white;
}

.library .primary:hover {
  filter:brightness(1.12);
}

.library .secondary {
  background:var(--bg, #202329);
  color:var(--text, #F5F5F5);
  border-color:var(--border, rgba(255,255,255,.12));
}

.library .secondary:hover {
  background:var(--accent, #713542);
  color:white;
}

.library input,
.library select,
.library textarea {
  width:100%;
  background:var(--bg, #202329);
  border:1px solid var(--border, rgba(255,255,255,.15));
  color:var(--text, #F5F5F5);
  padding:11px;
  border-radius:9px;
  margin-top:6px;
  font:inherit;
}

.library input:focus,
.library select:focus,
.library textarea:focus {
  outline:none;
  border-color:var(--accent2, #945A66);
  box-shadow:0 0 0 2px color-mix(in srgb, var(--accent2, #945A66) 20%, transparent);
}

.library input::placeholder,
.library textarea::placeholder {
  color:var(--muted, #A0A5AD);
  opacity:.8;
}

.library select option {
  background:var(--panel, #30343B);
  color:var(--text, #F5F5F5);
}

.library label {
  display:block;
  font-size:13px;
  color:var(--text, #F5F5F5);
  margin-bottom:14px;
}

.library .subject {
  display:flex;
  align-items:center;
  gap:10px;
  width:100%;
  text-align:left;
  background:transparent;
  color:var(--muted, #A0A5AD);
  margin-bottom:5px;
  border-color:transparent;
}

.library .subject:hover {
  background:color-mix(in srgb, var(--accent, #713542) 12%, transparent);
  color:var(--text, #F5F5F5);
}

.library .subject.active {
  background:color-mix(in srgb, var(--accent, #713542) 28%, var(--panel, #30343B));
  color:var(--text, #F5F5F5);
  border-color:var(--accent2, #945A66);
}

.library .resource {
  background:var(--panel, #30343B);
  border:1px solid var(--border, rgba(255,255,255,.12));
  border-radius:13px;
  padding:16px;
  display:flex;
  flex-direction:column;
  gap:10px;
  transition:border-color .2s ease,transform .2s ease;
}

.library .resource:hover {
  border-color:var(--accent2, #945A66);
  transform:translateY(-2px);
}

.library .tag {
  font-size:11px;
  background:color-mix(in srgb, var(--accent, #713542) 25%, var(--panel, #30343B));
  color:var(--text, #F5F5F5);
  padding:5px 9px;
  border-radius:20px;
  display:inline-block;
}

.library .overlay {
  position:fixed;
  inset:0;
  background:rgba(0,0,0,.72);
  display:flex;
  align-items:center;
  justify-content:center;
  padding:16px;
  z-index:50;
}

.library .modal {
  width:min(560px,100%);
  max-height:90vh;
  overflow:auto;
  background:var(--panel, #30343B);
  color:var(--text, #F5F5F5);
  border:1px solid var(--border, rgba(255,255,255,.15));
  border-radius:18px;
  padding:23px;
}

.library .resource-actions {
  display:flex;
  gap:7px;
  margin-top:auto;
  flex-wrap:wrap;
}

.library .resource-actions button {
  padding:7px 10px;
  font-size:12px;
}

.library .stat {
  font-size:27px;
  font-weight:750;
  margin-top:8px;
  color:var(--text, #F5F5F5);
}

.library .mobile-filter {
  display:none;
}

.library .empty-icon {
  width:55px;
  height:55px;
  border-radius:16px;
  background:color-mix(in srgb, var(--accent, #713542) 25%, var(--panel, #30343B));
  display:grid;
  place-items:center;
  margin:0 auto 15px;
  color:var(--accent2, #D69AA5);
}

@media(max-width:850px) {
  .library { padding:18px 12px; }
  .library .layout { grid-template-columns:1fr !important; }
  .library .sidebar-panel { display:none; }
  .library .sidebar-panel.show { display:block; }
  .library .mobile-filter { display:inline-flex; }
  .library .resource-grid { grid-template-columns:1fr !important; }
  .library .stats { grid-template-columns:1fr 1fr !important; }
}
`;

export default function MedicalLibraryPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [selectedSubject, setSelectedSubject] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [bookmarksOnly, setBookmarksOnly] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [folderSubject, setFolderSubject] = useState("Medicine");
  const [activeFolder, setActiveFolder] = useState<string | null>(null);

  const [form, setForm] = useState(emptyResource);

  useEffect(() => {
    try {
      const savedResources = localStorage.getItem(RESOURCE_KEY);
      const savedFolders = localStorage.getItem(FOLDER_KEY);

      if (savedResources) setResources(JSON.parse(savedResources));
      if (savedFolders) setFolders(JSON.parse(savedFolders));
    } catch {
      console.error("Could not load Medical Library data.");
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(RESOURCE_KEY, JSON.stringify(resources));
      localStorage.setItem(FOLDER_KEY, JSON.stringify(folders));
    }
  }, [resources, folders, loaded]);

  const filteredResources = useMemo(() => {
    const query = search.toLowerCase().trim();

    return resources.filter(item => {
      const matchesSubject =
        selectedSubject === "All" || item.subject === selectedSubject;

      const matchesType =
        selectedType === "All" || item.type === selectedType;

      const matchesBookmark = !bookmarksOnly || item.bookmarked;

      const matchesFolder =
        !activeFolder || item.chapter === activeFolder;

      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.chapter.toLowerCase().includes(query) ||
        item.subject.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);

      return matchesSubject && matchesType &&
        matchesBookmark && matchesFolder && matchesSearch;
    });
  }, [resources, selectedSubject, selectedType, bookmarksOnly, search, activeFolder]);

  const totalBookmarks = resources.filter(r => r.bookmarked).length;
  const subjectsUsed = new Set(resources.map(r => r.subject)).size;

  function openNew() {
    setEditing(null);
    setForm({
      ...emptyResource,
      subject: selectedSubject === "All" ? "Medicine" : selectedSubject
    });
    setShowForm(true);
  }

  function openEdit(item: Resource) {
    setEditing(item.id);
    setForm({
      title: item.title,
      subject: item.subject,
      chapter: item.chapter,
      type: item.type,
      url: item.url,
      description: item.description,
      bookmarked: item.bookmarked
    });
    setShowForm(true);
  }

  function saveResource() {
    if (!form.title.trim()) {
      alert("Please enter a resource title.");
      return;
    }

    const item: Resource = {
      ...form,
      id: editing || crypto.randomUUID(),
      createdAt: editing
        ? resources.find(r => r.id === editing)?.createdAt || new Date().toISOString()
        : new Date().toISOString()
    };

    setResources(old =>
      editing
        ? old.map(r => r.id === editing ? item : r)
        : [item, ...old]
    );

    setShowForm(false);
    setEditing(null);
    setForm(emptyResource);
  }

  function deleteResource(id: string) {
    if (confirm("Delete this resource?")) {
      setResources(old => old.filter(r => r.id !== id));
    }
  }

  function toggleBookmark(id: string) {
    setResources(old =>
      old.map(r =>
        r.id === id ? { ...r, bookmarked: !r.bookmarked } : r
      )
    );
  }

  function saveFolder() {
    if (!folderName.trim()) {
      alert("Enter a folder name.");
      return;
    }

    setFolders(old => [
      ...old,
      {
        id: crypto.randomUUID(),
        name: folderName.trim(),
        subject: folderSubject
      }
    ]);

    setFolderName("");
    setShowFolderForm(false);
  }

  function deleteFolder(id: string) {
    if (confirm("Delete this folder? Resources will not be deleted.")) {
      const folder = folders.find(f => f.id === id);
      setFolders(old => old.filter(f => f.id !== id));
      if (activeFolder === folder?.name) setActiveFolder(null);
    }
  }

  if (!loaded) {
    return (
      <main className="library">
        <style>{styles}</style>
        Loading Medical Library...
      </main>
    );
  }

  return (
    <main className="library">
      <style>{styles}</style>

      <div style={{maxWidth:1350, margin:"0 auto"}}>
        <div style={{
          display:"flex", justifyContent:"space-between",
          alignItems:"center", gap:15, flexWrap:"wrap"
        }}>
          <div>
            <div className="muted" style={{fontSize:12,letterSpacing:2}}>
              JASH OS / ACADEMIC RESOURCES
            </div>
            <h1 style={{fontSize:30,margin:"9px 0"}}>Medical Library</h1>
            <p className="muted">
              Your personal collection of medical knowledge and study resources.
            </p>
          </div>

          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            <button className="secondary" onClick={() => setShowFolderForm(true)}>
              <FolderPlus size={15} style={{verticalAlign:"middle",marginRight:5}} />
              New folder
            </button>
            <button className="primary" onClick={openNew}>
              <Plus size={16} style={{verticalAlign:"middle",marginRight:5}} />
              Add resource
            </button>
          </div>
        </div>

        <div className="stats" style={{
          display:"grid",gridTemplateColumns:"repeat(3,1fr)",
          gap:13,margin:"25px 0"
        }}>
          <div className="panel">
            <div className="muted">Total resources</div>
            <div className="stat">{resources.length}</div>
          </div>
          <div className="panel">
            <div className="muted">Bookmarked</div>
            <div className="stat">{totalBookmarks}</div>
          </div>
          <div className="panel">
            <div className="muted">Subjects covered</div>
            <div className="stat">{subjectsUsed}</div>
          </div>
        </div>

        <div className="layout" style={{
          display:"grid",gridTemplateColumns:"245px minmax(0,1fr)",
          gap:18,alignItems:"start"
        }}>
          <aside className={`panel sidebar-panel ${showSidebar ? "show" : ""}`}>
            <h3 style={{marginTop:0}}>Library sections</h3>

            <button
              className={`subject ${selectedSubject === "All" && !bookmarksOnly ? "active" : ""}`}
              onClick={() => {
                setSelectedSubject("All");
                setBookmarksOnly(false);
                setActiveFolder(null);
              }}
            >
              <Library size={17}/> All resources
            </button>

            <button
              className={`subject ${bookmarksOnly ? "active" : ""}`}
              onClick={() => {
                setBookmarksOnly(true);
                setActiveFolder(null);
              }}
            >
              <Bookmark size={17}/> Bookmarks
            </button>

            <div className="muted" style={{
              fontSize:11,letterSpacing:1.4,margin:"20px 0 9px"
            }}>
              SUBJECTS
            </div>

            {subjects.map(subject => (
              <button
                key={subject}
                className={`subject ${selectedSubject === subject && !bookmarksOnly ? "active" : ""}`}
                onClick={() => {
                  setSelectedSubject(subject);
                  setBookmarksOnly(false);
                  setActiveFolder(null);
                }}
              >
                <BookOpen size={15}/>
                <span>{subject}</span>
              </button>
            ))}

            <div className="muted" style={{
              fontSize:11,letterSpacing:1.4,margin:"22px 0 9px"
            }}>
              MY FOLDERS
            </div>

            {folders.length === 0 && (
              <p className="muted" style={{fontSize:12}}>No folders created yet.</p>
            )}

            {folders.map(folder => (
              <div key={folder.id} style={{
                display:"flex",alignItems:"center",gap:4
              }}>
                <button
                  className={`subject ${activeFolder === folder.name ? "active" : ""}`}
                  style={{flex:1,minWidth:0}}
                  onClick={() => {
                    setActiveFolder(folder.name);
                    setSelectedSubject(folder.subject);
                    setBookmarksOnly(false);
                  }}
                >
                  <Folder size={15}/>
                  <span style={{overflow:"hidden",textOverflow:"ellipsis"}}>
                    {folder.name}
                  </span>
                </button>
                <button
                  className="secondary"
                  style={{padding:5}}
                  onClick={() => deleteFolder(folder.id)}
                  aria-label="Delete folder"
                >
                  <X size={12}/>
                </button>
              </div>
            ))}
          </aside>

          <section>
            <div className="panel" style={{marginBottom:15}}>
              <div style={{
                display:"flex",justifyContent:"space-between",
                alignItems:"center",gap:10,flexWrap:"wrap"
              }}>
                <div>
                  <h2 style={{margin:0,fontSize:20}}>
                    {activeFolder || (bookmarksOnly ? "Bookmarked resources" :
                      selectedSubject === "All" ? "All resources" : selectedSubject)}
                  </h2>
                  <p className="muted" style={{fontSize:13}}>
                    {filteredResources.length} resource{filteredResources.length === 1 ? "" : "s"} found
                  </p>
                </div>

                <button className="secondary mobile-filter"
                  onClick={() => setShowSidebar(!showSidebar)}>
                  <Filter size={15}/> Subjects
                </button>
              </div>

              <div style={{
                display:"grid",gridTemplateColumns:"minmax(0,1fr) 160px",
                gap:10,marginTop:12
              }}>
                <div style={{position:"relative"}}>
                  <Search size={16} style={{
                    position:"absolute",left:12,top:18,
                    color:"var(--muted, #A0A5AD)"
                  }}/>
                  <input
                    style={{paddingLeft:38,marginTop:0}}
                    placeholder="Search title, chapter or description..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>

                <select
                  style={{marginTop:0}}
                  value={selectedType}
                  onChange={e => setSelectedType(e.target.value)}
                >
                  <option value="All">All types</option>
                  {resourceTypes.map(type => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredResources.length === 0 ? (
              <div className="panel" style={{
                textAlign:"center",padding:"55px 20px"
              }}>
                <div className="empty-icon">
                  <BookMarked size={25}/>
                </div>
                <h3>No resources here yet</h3>
                <p className="muted" style={{fontSize:13}}>
                  Add a book, note, PDF or useful link to build your library.
                </p>
                <button className="primary" onClick={openNew}>
                  <Plus size={15} style={{verticalAlign:"middle",marginRight:5}}/>
                  Add your first resource
                </button>
              </div>
            ) : (
              <div className="resource-grid" style={{
                display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",
                gap:13
              }}>
                {filteredResources.map(item => (
                  <article className="resource" key={item.id}>
                    <div style={{
                      display:"flex",justifyContent:"space-between",
                      alignItems:"center"
                    }}>
                      <span className="tag">{item.type}</span>
                      <button
                        className="secondary"
                        style={{padding:7}}
                        onClick={() => toggleBookmark(item.id)}
                        aria-label="Toggle bookmark"
                      >
                        {item.bookmarked
                          ? <BookmarkCheck size={16} color="var(--accent2, #D69AA5)"/>
                          : <Bookmark size={16}/>}
                      </button>
                    </div>

                    <div>
                      <h3 style={{margin:"4px 0 7px",fontSize:17}}>
                        {item.title}
                      </h3>
                      <div className="muted" style={{fontSize:12}}>
                        {item.subject}
                        {item.chapter ? ` · ${item.chapter}` : ""}
                      </div>
                    </div>

                    {item.description && (
                      <p className="muted" style={{
                        fontSize:13,lineHeight:1.55,margin:"0"
                      }}>
                        {item.description}
                      </p>
                    )}

                    <div className="resource-actions">
                      {item.url && (
                        <button className="primary"
                          onClick={() => window.open(item.url, "_blank", "noopener,noreferrer")}>
                          <ExternalLink size={13} style={{verticalAlign:"middle",marginRight:4}}/>
                          Open resource
                        </button>
                      )}
                      <button className="secondary" onClick={() => openEdit(item)}>
                        <Pencil size={13} style={{verticalAlign:"middle",marginRight:4}}/>
                        Edit
                      </button>
                      <button className="secondary" onClick={() => deleteResource(item.id)}>
                        <Trash2 size={13} style={{verticalAlign:"middle",marginRight:4}}/>
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <footer className="muted" style={{
          textAlign:"center",fontSize:12,marginTop:30
        }}>
          JASH OS · MEDICAL KNOWLEDGE LIBRARY
        </footer>
      </div>

      {showForm && (
        <div className="overlay" onMouseDown={e => {
          if (e.target === e.currentTarget) setShowForm(false);
        }}>
          <div className="modal">
            <div style={{
              display:"flex",justifyContent:"space-between",
              alignItems:"center"
            }}>
              <h2 style={{marginTop:0}}>
                {editing ? "Edit resource" : "Add library resource"}
              </h2>
              <button className="secondary" onClick={() => setShowForm(false)}>
                <X size={17}/>
              </button>
            </div>

            <label>Resource title *
              <input value={form.title}
                onChange={e => setForm({...form,title:e.target.value})}
                placeholder="e.g. Bailey & Love's Short Practice of Surgery"/>
            </label>

            <label>Subject
              <select value={form.subject}
                onChange={e => setForm({...form,subject:e.target.value})}>
                {subjects.map(s => <option key={s}>{s}</option>)}
              </select>
            </label>

            <label>Chapter / folder
              <input value={form.chapter}
                onChange={e => setForm({...form,chapter:e.target.value})}
                placeholder="e.g. Acute Appendicitis"/>
            </label>

            <label>Resource type
              <select value={form.type}
                onChange={e => setForm({...form,type:e.target.value as ResourceType})}>
                {resourceTypes.map(t => <option key={t}>{t}</option>)}
              </select>
            </label>

            <label>Resource link (optional)
              <input type="url" value={form.url}
                onChange={e => setForm({...form,url:e.target.value})}
                placeholder="https://..."/>
            </label>

            <label>Description / notes
              <textarea rows={3} value={form.description}
                onChange={e => setForm({...form,description:e.target.value})}
                placeholder="Add a short description or reminder..."/>
            </label>

            <label style={{display:"flex",alignItems:"center",gap:9}}>
              <input type="checkbox" checked={form.bookmarked}
                style={{width:16,margin:0,accentColor:"var(--accent2, #945A66)"}}
                onChange={e => setForm({...form,bookmarked:e.target.checked})}/>
              Save as bookmark
            </label>

            <div style={{
              display:"flex",justifyContent:"flex-end",gap:9
            }}>
              <button className="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button className="primary" onClick={saveResource}>
                Save resource
              </button>
            </div>
          </div>
        </div>
      )}

      {showFolderForm && (
        <div className="overlay" onMouseDown={e => {
          if (e.target === e.currentTarget) setShowFolderForm(false);
        }}>
          <div className="modal">
            <div style={{
              display:"flex",justifyContent:"space-between",
              alignItems:"center"
            }}>
              <h2 style={{marginTop:0}}>Create folder</h2>
              <button className="secondary" onClick={() => setShowFolderForm(false)}>
                <X size={17}/>
              </button>
            </div>

            <label>Folder name
              <input value={folderName}
                onChange={e => setFolderName(e.target.value)}
                placeholder="e.g. Cardiovascular System"/>
            </label>

            <label>Subject
              <select value={folderSubject}
                onChange={e => setFolderSubject(e.target.value)}>
                {subjects.map(s => <option key={s}>{s}</option>)}
              </select>
            </label>

            <div style={{
              display:"flex",justifyContent:"flex-end",gap:9
            }}>
              <button className="secondary" onClick={() => setShowFolderForm(false)}>
                Cancel
              </button>
              <button className="primary" onClick={saveFolder}>
                Create folder
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
