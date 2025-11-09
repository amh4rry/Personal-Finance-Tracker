"""
Database models and setup for the expense tracker application
"""
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Boolean, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import os

# Database setup
DATABASE_URL = "sqlite:///./expense_tracker.db"

# Create engine
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create base class for models
Base = declarative_base()

# Database models
class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_active = Column(Boolean, default=True)

class Expense(Base):
    __tablename__ = "expenses"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(String, nullable=False)  # Foreign key to users
    amount = Column(Float, nullable=False)
    category = Column(String, nullable=False)
    description = Column(String, nullable=True)
    date = Column(String, nullable=False)  # Stored as string for consistency with existing data
    created_at = Column(DateTime, default=datetime.utcnow)

class Settings(Base):
    __tablename__ = "settings"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(String, nullable=False)  # Foreign key to users
    categories = Column(Text, nullable=False)  # JSON string of categories
    currency = Column(String, default="USD")
    currency_symbol = Column(String, default="$")
    theme = Column(String, default="System Default")
    start_date = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Income(Base):
    __tablename__ = "income"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(String, nullable=False)  # Foreign key to users
    amount = Column(Float, nullable=False)
    source = Column(String, nullable=False)  # e.g., "Salary", "Freelance", "Investment"
    description = Column(String, nullable=True)
    date = Column(String, nullable=False)  # Stored as string for consistency
    created_at = Column(DateTime, default=datetime.utcnow)

# Database dependency
def get_db():
    """Get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Create all tables
def create_tables():
    """Create all database tables"""
    Base.metadata.create_all(bind=engine)

# Initialize database with minimal required data
def init_sample_data():
    """Initialize database with minimal required data (demo user and settings only)"""
    db = SessionLocal()
    
    try:
        # Check if demo user already exists
        existing_user = db.query(User).filter(User.email == "demo@example.com").first()
        if existing_user:
            print("Demo user already exists, skipping initialization")
            return
        
        # Create demo user
        demo_user = User(
            id="demo_user",
            name="Demo User",
            email="demo@example.com",
            password_hash="hashed_password_here",  # In real app, use proper hashing
            created_at=datetime.now()
        )
        db.add(demo_user)
        
        # Sample expense categories
        sample_categories = [
            "Food", "Groceries", "Utilities", "Shopping", 
            "Travel", "Healthcare", "Subscriptions", "Entertainment"
        ]
        
        # Note: No sample expenses or income are added by default
        # Users can add their own real data through the application
        
        # Create user settings
        import json
        settings = Settings(
            user_id="demo_user",
            categories=json.dumps(sample_categories),
            currency="USD",
            currency_symbol="$",
            theme="System Default",
            start_date=1
        )
        db.add(settings)
        
        # Commit all changes
        db.commit()
        print("Database initialized with demo user and default settings!")
        
    except Exception as e:
        db.rollback()
        print(f"Error initializing sample data: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    # Create tables and initialize sample data
    create_tables()
    init_sample_data()
    print("Database setup complete!")