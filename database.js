import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database file path
const DB_PATH = path.join(__dirname, 'data', 'sessions.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database
const db = new Database(DB_PATH);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
const createTables = () => {
  // Dialogue sessions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS dialogue_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emotion TEXT NOT NULL,
      spoken_text TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Dialogue Q&A pairs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS dialogue_qa (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      question_number INTEGER NOT NULL,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES dialogue_sessions(id) ON DELETE CASCADE
    )
  `);

  // ETB summaries table
  db.exec(`
    CREATE TABLE IF NOT EXISTS etb_summaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL UNIQUE,
      emotion TEXT NOT NULL,
      thought TEXT NOT NULL,
      behavior TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES dialogue_sessions(id) ON DELETE CASCADE
    )
  `);

  // Micro-task recommendations table
  db.exec(`
    CREATE TABLE IF NOT EXISTS micro_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      task_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT,
      is_completed INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (session_id) REFERENCES dialogue_sessions(id) ON DELETE CASCADE
    )
  `);

  // Create indexes for better query performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_dialogue_sessions_created_at ON dialogue_sessions(created_at);
    CREATE INDEX IF NOT EXISTS idx_dialogue_qa_session_id ON dialogue_qa(session_id);
    CREATE INDEX IF NOT EXISTS idx_etb_summaries_session_id ON etb_summaries(session_id);
    CREATE INDEX IF NOT EXISTS idx_micro_tasks_session_id ON micro_tasks(session_id);
  `);
};

// Initialize database on first load
createTables();

// Database operations
export const dbOperations = {
  // Create a new dialogue session
  createSession: (emotion, spokenText = null) => {
    const stmt = db.prepare(`
      INSERT INTO dialogue_sessions (emotion, spoken_text, created_at, updated_at)
      VALUES (?, ?, datetime('now'), datetime('now'))
    `);
    const result = stmt.run(emotion, spokenText);
    return result.lastInsertRowid;
  },

  // Add Q&A pair to a session
  addQA: (sessionId, questionNumber, question, answer) => {
    const stmt = db.prepare(`
      INSERT INTO dialogue_qa (session_id, question_number, question, answer, created_at)
      VALUES (?, ?, ?, ?, datetime('now'))
    `);
    stmt.run(sessionId, questionNumber, question, answer);
    
    // Update session updated_at
    const updateStmt = db.prepare(`
      UPDATE dialogue_sessions 
      SET updated_at = datetime('now')
      WHERE id = ?
    `);
    updateStmt.run(sessionId);
  },

  // Save ETB summary
  saveETBSummary: (sessionId, emotion, thought, behavior) => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO etb_summaries (session_id, emotion, thought, behavior, created_at)
      VALUES (?, ?, ?, ?, datetime('now'))
    `);
    stmt.run(sessionId, emotion, thought, behavior);
  },

  // Save micro-task recommendations
  saveMicroTasks: (sessionId, tasks) => {
    const stmt = db.prepare(`
      INSERT INTO micro_tasks (session_id, task_id, title, description, category, is_completed, created_at)
      VALUES (?, ?, ?, ?, ?, 0, datetime('now'))
    `);
    
    const insertMany = db.transaction((tasks) => {
      for (const task of tasks) {
        stmt.run(
          sessionId,
          task.id || `task_${Date.now()}_${Math.random()}`,
          task.title,
          task.description,
          task.category || null
        );
      }
    });
    
    insertMany(tasks);
  },

  // Mark micro-task as completed
  completeMicroTask: (taskId, sessionId) => {
    const stmt = db.prepare(`
      UPDATE micro_tasks 
      SET is_completed = 1, completed_at = datetime('now')
      WHERE task_id = ? AND session_id = ?
    `);
    const result = stmt.run(taskId, sessionId);
    return result.changes > 0;
  },

  // Get all sessions with summary info
  getAllSessions: (limit = 50, offset = 0) => {
    const stmt = db.prepare(`
      SELECT 
        s.id,
        s.emotion,
        s.spoken_text,
        s.created_at,
        s.updated_at,
        COUNT(DISTINCT qa.id) as qa_count,
        COUNT(DISTINCT etb.id) as has_etb,
        COUNT(DISTINCT mt.id) as task_count
      FROM dialogue_sessions s
      LEFT JOIN dialogue_qa qa ON s.id = qa.session_id
      LEFT JOIN etb_summaries etb ON s.id = etb.session_id
      LEFT JOIN micro_tasks mt ON s.id = mt.session_id
      GROUP BY s.id
      ORDER BY s.created_at DESC
      LIMIT ? OFFSET ?
    `);
    return stmt.all(limit, offset);
  },

  // Get session by ID with full details
  getSessionById: (sessionId) => {
    // Get session info
    const sessionStmt = db.prepare(`
      SELECT * FROM dialogue_sessions WHERE id = ?
    `);
    const session = sessionStmt.get(sessionId);
    
    if (!session) {
      return null;
    }

    // Get Q&A pairs
    const qaStmt = db.prepare(`
      SELECT question_number, question, answer, created_at
      FROM dialogue_qa
      WHERE session_id = ?
      ORDER BY question_number ASC
    `);
    const qaPairs = qaStmt.all(sessionId);

    // Get ETB summary
    const etbStmt = db.prepare(`
      SELECT emotion, thought, behavior, created_at
      FROM etb_summaries
      WHERE session_id = ?
    `);
    const etbSummary = etbStmt.get(sessionId);

    // Get micro-tasks
    const tasksStmt = db.prepare(`
      SELECT id, task_id, title, description, category, is_completed, created_at, completed_at
      FROM micro_tasks
      WHERE session_id = ?
      ORDER BY created_at ASC
    `);
    const tasks = tasksStmt.all(sessionId);

    return {
      ...session,
      qaPairs,
      etbSummary,
      tasks
    };
  },

  // Get statistics
  getStatistics: () => {
    const stats = {
      totalSessions: db.prepare('SELECT COUNT(*) as count FROM dialogue_sessions').get().count,
      totalQAPairs: db.prepare('SELECT COUNT(*) as count FROM dialogue_qa').get().count,
      totalETBSummaries: db.prepare('SELECT COUNT(*) as count FROM etb_summaries').get().count,
      totalTasks: db.prepare('SELECT COUNT(*) as count FROM micro_tasks').get().count,
      completedTasks: db.prepare('SELECT COUNT(*) as count FROM micro_tasks WHERE is_completed = 1').get().count,
      emotions: db.prepare(`
        SELECT emotion, COUNT(*) as count 
        FROM dialogue_sessions 
        GROUP BY emotion 
        ORDER BY count DESC
      `).all()
    };
    return stats;
  }
};

export default db;
