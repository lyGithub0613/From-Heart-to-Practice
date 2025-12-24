import mysql.connector
from mysql.connector import Error
import os
from dotenv import load_dotenv
from datetime import datetime
from contextlib import contextmanager

# Load environment variables
load_dotenv()

class Database:
    def __init__(self):
        self.config = {
            'host': os.getenv('MYSQL_HOST', 'localhost'),
            'port': int(os.getenv('MYSQL_PORT', 3306)),
            'user': os.getenv('MYSQL_USER', 'root'),
            'password': os.getenv('MYSQL_PASSWORD', ''),
            'database': os.getenv('MYSQL_DATABASE', 'from_heart_practice'),
            'charset': 'utf8mb4',
            'collation': 'utf8mb4_unicode_ci',
        }
        self.connection = None
        self._ensure_database_exists()
        self._create_tables()

    def _ensure_database_exists(self):
        """Ensure the database exists, create if it doesn't"""
        db_name = self.config['database']
        # Connect without specifying database
        temp_config = self.config.copy()
        temp_config.pop('database', None)
        
        try:
            conn = mysql.connector.connect(**temp_config)
            cursor = conn.cursor()
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS {db_name} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
            cursor.close()
            conn.close()
        except Error as e:
            print(f"Error creating database: {e}")

    @contextmanager
    def _get_connection(self):
        """Context manager for database connections"""
        conn = None
        try:
            conn = mysql.connector.connect(**self.config)
            yield conn
        except Error as e:
            print(f"Database connection error: {e}")
            if conn:
                conn.rollback()
            raise
        finally:
            if conn and conn.is_connected():
                conn.close()

    def _create_tables(self):
        """Create all necessary tables if they don't exist"""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            
            # Dialogue sessions table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS dialogue_sessions (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    emotion VARCHAR(255) NOT NULL,
                    spoken_text TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    INDEX idx_created_at (created_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            """)
            
            # Dialogue Q&A pairs table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS dialogue_qa (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    session_id INT NOT NULL,
                    question_number INT NOT NULL,
                    question TEXT NOT NULL,
                    answer TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (session_id) REFERENCES dialogue_sessions(id) ON DELETE CASCADE,
                    INDEX idx_session_id (session_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            """)
            
            # ETB summaries table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS etb_summaries (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    session_id INT NOT NULL UNIQUE,
                    emotion VARCHAR(255) NOT NULL,
                    thought TEXT NOT NULL,
                    behavior TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (session_id) REFERENCES dialogue_sessions(id) ON DELETE CASCADE,
                    INDEX idx_session_id (session_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            """)
            
            # Micro-task recommendations table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS micro_tasks (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    session_id INT NOT NULL,
                    task_id VARCHAR(255) NOT NULL,
                    title VARCHAR(500) NOT NULL,
                    description TEXT NOT NULL,
                    category VARCHAR(255),
                    is_completed TINYINT(1) DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    completed_at DATETIME,
                    FOREIGN KEY (session_id) REFERENCES dialogue_sessions(id) ON DELETE CASCADE,
                    INDEX idx_session_id (session_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            """)
            
            conn.commit()
            cursor.close()

    # Create a new dialogue session
    def create_session(self, emotion, spoken_text=None):
        """Create a new dialogue session and return the session ID"""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO dialogue_sessions (emotion, spoken_text, created_at, updated_at)
                VALUES (%s, %s, NOW(), NOW())
            """, (emotion, spoken_text))
            session_id = cursor.lastrowid
            conn.commit()
            cursor.close()
            return session_id

    # Add Q&A pair to a session
    def add_qa(self, session_id, question_number, question, answer):
        """Add a Q&A pair to a session"""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO dialogue_qa (session_id, question_number, question, answer, created_at)
                VALUES (%s, %s, %s, %s, NOW())
            """, (session_id, question_number, question, answer))
            
            # Update session updated_at
            cursor.execute("""
                UPDATE dialogue_sessions 
                SET updated_at = NOW()
                WHERE id = %s
            """, (session_id,))
            
            conn.commit()
            cursor.close()

    # Save ETB summary
    def save_etb_summary(self, session_id, emotion, thought, behavior):
        """Save or update ETB summary for a session"""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO etb_summaries (session_id, emotion, thought, behavior, created_at)
                VALUES (%s, %s, %s, %s, NOW())
                ON DUPLICATE KEY UPDATE
                    emotion = VALUES(emotion),
                    thought = VALUES(thought),
                    behavior = VALUES(behavior)
            """, (session_id, emotion, thought, behavior))
            conn.commit()
            cursor.close()

    # Save micro-task recommendations
    def save_micro_tasks(self, session_id, tasks):
        """Save multiple micro-tasks for a session"""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            for task in tasks:
                task_id = task.get('id') or f"task_{int(datetime.now().timestamp() * 1000)}_{hash(str(task))}"
                cursor.execute("""
                    INSERT INTO micro_tasks (session_id, task_id, title, description, category, is_completed, created_at)
                    VALUES (%s, %s, %s, %s, %s, 0, NOW())
                """, (
                    session_id,
                    task_id,
                    task.get('title', ''),
                    task.get('description', ''),
                    task.get('category')
                ))
            conn.commit()
            cursor.close()

    # Mark micro-task as completed
    def complete_micro_task(self, task_id, session_id):
        """Mark a micro-task as completed"""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                UPDATE micro_tasks 
                SET is_completed = 1, completed_at = NOW()
                WHERE task_id = %s AND session_id = %s
            """, (task_id, session_id))
            success = cursor.rowcount > 0
            conn.commit()
            cursor.close()
            return success

    # Get all sessions with summary info
    def get_all_sessions(self, limit=50, offset=0):
        """Get all sessions with summary information"""
        with self._get_connection() as conn:
            cursor = conn.cursor(dictionary=True)
            cursor.execute("""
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
                LIMIT %s OFFSET %s
            """, (limit, offset))
            results = cursor.fetchall()
            cursor.close()
            return results

    # Get session by ID with full details
    def get_session_by_id(self, session_id):
        """Get a session by ID with all related data"""
        with self._get_connection() as conn:
            cursor = conn.cursor(dictionary=True)
            
            # Get session info
            cursor.execute("""
                SELECT * FROM dialogue_sessions WHERE id = %s
            """, (session_id,))
            session = cursor.fetchone()
            
            if not session:
                cursor.close()
                return None

            # Get Q&A pairs
            cursor.execute("""
                SELECT question_number, question, answer, created_at
                FROM dialogue_qa
                WHERE session_id = %s
                ORDER BY question_number ASC
            """, (session_id,))
            qa_pairs = cursor.fetchall()

            # Get ETB summary
            cursor.execute("""
                SELECT emotion, thought, behavior, created_at
                FROM etb_summaries
                WHERE session_id = %s
            """, (session_id,))
            etb_summary = cursor.fetchone()

            # Get micro-tasks
            cursor.execute("""
                SELECT id, task_id, title, description, category, is_completed, created_at, completed_at
                FROM micro_tasks
                WHERE session_id = %s
                ORDER BY created_at ASC
            """, (session_id,))
            tasks = cursor.fetchall()

            cursor.close()
            
            return {
                **session,
                'qaPairs': qa_pairs,
                'etbSummary': etb_summary,
                'tasks': tasks
            }

    # Get statistics
    def get_statistics(self):
        """Get database statistics"""
        with self._get_connection() as conn:
            cursor = conn.cursor(dictionary=True)
            
            stats = {}
            
            # Total sessions
            cursor.execute("SELECT COUNT(*) as count FROM dialogue_sessions")
            stats['totalSessions'] = cursor.fetchone()['count']
            
            # Total Q&A pairs
            cursor.execute("SELECT COUNT(*) as count FROM dialogue_qa")
            stats['totalQAPairs'] = cursor.fetchone()['count']
            
            # Total ETB summaries
            cursor.execute("SELECT COUNT(*) as count FROM etb_summaries")
            stats['totalETBSummaries'] = cursor.fetchone()['count']
            
            # Total tasks
            cursor.execute("SELECT COUNT(*) as count FROM micro_tasks")
            stats['totalTasks'] = cursor.fetchone()['count']
            
            # Completed tasks
            cursor.execute("SELECT COUNT(*) as count FROM micro_tasks WHERE is_completed = 1")
            stats['completedTasks'] = cursor.fetchone()['count']
            
            # Emotions distribution
            cursor.execute("""
                SELECT emotion, COUNT(*) as count 
                FROM dialogue_sessions 
                GROUP BY emotion 
                ORDER BY count DESC
            """)
            stats['emotions'] = cursor.fetchall()
            
            cursor.close()
            return stats

