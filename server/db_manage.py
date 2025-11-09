#!/usr/bin/env python3
"""
Database management script for Expense Tracker
Provides utilities to reset, clean, or recreate the database
"""

from database import SessionLocal, User, Expense, Income, Settings, create_tables
import json
import os
from datetime import datetime

def reset_database():
    """Reset database - remove all data and recreate with just demo user"""
    db = SessionLocal()
    
    try:
        print("Resetting Database")
        print("=" * 20)
        
        # Count current data
        user_count = db.query(User).count()
        expense_count = db.query(Expense).count()
        income_count = db.query(Income).count()
        settings_count = db.query(Settings).count()
        
        print(f"Current data:")
        print(f"  Users: {user_count}")
        print(f"  Expenses: {expense_count}")
        print(f"  Income: {income_count}")
        print(f"  Settings: {settings_count}")
        
        # Clear all data
        print("\nClearing all data...")
        db.query(Expense).delete()
        db.query(Income).delete()
        db.query(Settings).delete()
        db.query(User).delete()
        
        # Recreate demo user
        demo_user = User(
            id="demo_user",
            name="Demo User",
            email="demo@example.com",
            password_hash="hashed_password_here",
            created_at=datetime.now()
        )
        db.add(demo_user)
        
        # Create default settings
        default_categories = [
            "Food", "Groceries", "Utilities", "Shopping", 
            "Travel", "Healthcare", "Subscriptions", "Entertainment", 
            "Transportation", "Education", "Bills"
        ]
        settings = Settings(
            user_id="demo_user",
            categories=json.dumps(default_categories),
            currency="USD",
            currency_symbol="$",
            theme="System Default",
            start_date=1
        )
        db.add(settings)
        
        db.commit()
        
        print("\nDatabase reset complete!")
        print("- Demo user: demo@example.com / password")
        print("- Default categories loaded")
        print("- Ready for your real data!")
        
    except Exception as e:
        db.rollback()
        print(f"Error resetting database: {e}")
        raise
    finally:
        db.close()

def delete_database():
    """Completely delete the database file"""
    db_file = "expense_tracker.db"
    
    if os.path.exists(db_file):
        os.remove(db_file)
        print(f"Database file '{db_file}' deleted.")
    else:
        print(f"Database file '{db_file}' not found.")

def recreate_database():
    """Delete and recreate the database from scratch"""
    print("Recreating Database from Scratch")
    print("=" * 35)
    
    # Delete existing database
    delete_database()
    
    # Recreate tables
    create_tables()
    print("Database tables created.")
    
    # Reset with demo user
    reset_database()

def show_database_stats():
    """Show current database statistics"""
    db = SessionLocal()
    
    try:
        print("Database Statistics")
        print("=" * 20)
        
        user_count = db.query(User).count()
        expense_count = db.query(Expense).count()
        income_count = db.query(Income).count()
        settings_count = db.query(Settings).count()
        
        print(f"Users: {user_count}")
        print(f"Expenses: {expense_count}")
        print(f"Income records: {income_count}")
        print(f"Settings: {settings_count}")
        
        if expense_count > 0:
            total_expenses = sum(exp.amount for exp in db.query(Expense).all())
            print(f"Total expenses: ${total_expenses:.2f}")
        
        if income_count > 0:
            total_income = sum(inc.amount for inc in db.query(Income).all())
            print(f"Total income: ${total_income:.2f}")
        
    except Exception as e:
        print(f"Error reading database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1:
        command = sys.argv[1].lower()
        
        if command == "reset":
            reset_database()
        elif command == "delete":
            delete_database()
        elif command == "recreate":
            recreate_database()
        elif command == "stats":
            show_database_stats()
        else:
            print("Unknown command. Available commands:")
            print("  python db_manage.py reset    - Clear all data, keep demo user")
            print("  python db_manage.py delete   - Delete database file")
            print("  python db_manage.py recreate - Delete and recreate from scratch")
            print("  python db_manage.py stats    - Show database statistics")
    else:
        print("Database Management Tool")
        print("Available commands:")
        print("  python db_manage.py reset    - Clear all data, keep demo user")
        print("  python db_manage.py delete   - Delete database file")
        print("  python db_manage.py recreate - Delete and recreate from scratch")
        print("  python db_manage.py stats    - Show database statistics")