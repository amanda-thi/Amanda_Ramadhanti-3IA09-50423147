import { useState, useEffect } from "react";
import "./App.css";

type Subject = {
  id: number;
  name: string;
  notes: string[];
  date: string;
};

export default function App() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [isEditingDate, setIsEditingDate] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:3001/subjects")
      .then((res) => res.json())
      .then((data) => {
        setSubjects(data);
        if (data.length > 0) setActiveId(data[0].id);
      })
      .catch((err) => {
        console.error("DB ERROR:", err);
        alert("Database tidak bisa diakses!");
      })
      .finally(() => setLoading(false));
  }, []);

  const activeSubject = subjects.find((s) => s.id === activeId);

  if (loading) {
    return <div style={{ padding: 30 }}>Loading database...</div>;
  }

  if (!activeSubject) {
    return <div style={{ padding: 30 }}>Tidak ada data subject.</div>;
  }

  const createSubject = () => {
    const newSubject = {
      name: `Subject ${subjects.length + 1}`,
      notes: [""],
      date: "2025-02-01",
    };

    fetch("http://localhost:3001/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSubject),
    })
      .then((res) => res.json())
      .then((data) => {
        setSubjects((prev) => [...prev, data]);
        setActiveId(data.id);
      });
  };

  const renameSubject = (id: number) => {
    const newName = prompt("Enter new subject name:");
    if (!newName) return;

    const target = subjects.find((s) => s.id === id);
    if (!target) return;

    const updated = { ...target, name: newName };

    fetch(`http://localhost:3001/subjects/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    }).then(() => {
      setSubjects((prev) => prev.map((s) => (s.id === id ? updated : s)));
    });
  };

  const deleteSubject = (id: number) => {
    if (subjects.length <= 1) return alert("Minimal harus ada 1 subject!");

    fetch(`http://localhost:3001/subjects/${id}`, {
      method: "DELETE",
    }).then(() => {
      const filtered = subjects.filter((s) => s.id !== id);
      setSubjects(filtered);
      setActiveId(filtered[0].id);
    });
  };

  const updateDate = (newDate: string) => {
    const updated = { ...activeSubject, date: newDate };

    fetch(`http://localhost:3001/subjects/${activeSubject.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    }).then(() => {
      setSubjects((prev) =>
        prev.map((s) => (s.id === activeSubject.id ? updated : s))
      );
    });
  };

  const updateNote = (index: number, value: string) => {
    const updatedNotes = activeSubject.notes.map((n, i) =>
      i === index ? value : n
    );

    const updated = { ...activeSubject, notes: updatedNotes };

    fetch(`http://localhost:3001/subjects/${activeSubject.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    }).then(() => {
      setSubjects((prev) =>
        prev.map((s) => (s.id === activeSubject.id ? updated : s))
      );
    });
  };

  const addNoteRow = () => {
    const updated = {
      ...activeSubject,
      notes: [...activeSubject.notes, ""],
    };

    fetch(`http://localhost:3001/subjects/${activeSubject.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    }).then(() => {
      setSubjects((prev) =>
        prev.map((s) => (s.id === activeSubject.id ? updated : s))
      );
    });
  };

  const removeNoteRow = (index: number) => {
    if (activeSubject.notes.length === 1) return;

    const updated = {
      ...activeSubject,
      notes: activeSubject.notes.filter((_, i) => i !== index),
    };

    fetch(`http://localhost:3001/subjects/${activeSubject.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    }).then(() => {
      setSubjects((prev) =>
        prev.map((s) => (s.id === activeSubject.id ? updated : s))
      );
    });
  };

  const filteredSubjects = subjects.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div id="header">
      <div className="container-left">
        <img src="/logo.png" className="logo-img" alt="logo" />

        <input
          className="search"
          placeholder="Search Subject"
          onChange={(e) => setSearch(e.target.value)}
        />

        <button className="create-button" onClick={createSubject}>
          + Create
        </button>

        <div className="subject">
          {filteredSubjects.map((s) => (
            <div key={s.id} className="subject-row">
              <button
                className="subject-class"
                onClick={() => setActiveId(s.id)}
                onDoubleClick={() => renameSubject(s.id)}
              >
                🔴 {s.name}
              </button>
              <button
                className="delete-btn"
                onClick={() => deleteSubject(s.id)}
              >
                ❌
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="main">
        <div className="subject-title-row">
          <span className="subject-title-text">🟡 {activeSubject.name}</span>
          <span
            className="rename-icon"
            onClick={() => renameSubject(activeSubject.id)}
          >
            ✏️
          </span>
        </div>

        <div className="date">
          {isEditingDate ? (
            <input
              type="date"
              value={activeSubject.date}
              onChange={(e) => updateDate(e.target.value)}
              onBlur={() => setIsEditingDate(false)}
            />
          ) : (
            <span onClick={() => setIsEditingDate(true)}>
              {activeSubject.date}
            </span>
          )}
        </div>

        <div id="notes-container">
          {activeSubject.notes?.map((note, i) => (
            <textarea
              key={i}
              className="note-input"
              value={note}
              placeholder="Write a note..."
              onChange={(e) => updateNote(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  addNoteRow();
                }

                if (
                  e.key === "Backspace" &&
                  note === "" &&
                  activeSubject.notes.length > 1
                ) {
                  e.preventDefault();
                  removeNoteRow(i);
                }
              }}
              rows={1}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
