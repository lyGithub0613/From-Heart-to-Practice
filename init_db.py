#!/usr/bin/env python3
"""
Database initialization script for MySQL
This script creates the database and tables if they don't exist.
"""

from database import Database
import sys

def main():
    print("🔧 Initializing MySQL database...")
    try:
        db = Database()
        print("✅ Database initialized successfully!")
        print(f"📊 Database: {db.config['database']}")
        print(f"🏠 Host: {db.config['host']}:{db.config['port']}")
        print("\n📋 Tables created:")
        print("   - dialogue_sessions")
        print("   - dialogue_qa")
        print("   - etb_summaries")
        print("   - micro_tasks")
    except Exception as e:
        print(f"❌ Error initializing database: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()




