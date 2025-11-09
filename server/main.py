"""
Updated main.py with SQLite database integration
This file replaces the in-memory storage with proper database operations
"""
from fastapi import FastAPI, HTTPException, Query, UploadFile, File, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import uuid
import json
import io
import csv
import random
from decimal import Decimal
from sqlalchemy.orm import Session
from database import get_db, create_tables, init_sample_data, User, Expense, Settings, Income

app = FastAPI(title="Expense Tracker API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str

class ExpenseCreate(BaseModel):
    amount: float
    category: str
    description: str = ""
    date: str

class ExpenseUpdate(BaseModel):
    amount: Optional[float] = None
    category: Optional[str] = None
    description: Optional[str] = None
    date: Optional[str] = None

class IncomeCreate(BaseModel):
    amount: float
    source: str
    description: str = ""
    date: str

class CategoryPrediction(BaseModel):
    category: str
    amount: float
    confidence: float

class MonthlyPrediction(BaseModel):
    month: str
    totalAmount: float
    monthStart: float
    monthEnd: float
    yearEnd: float
    categories: List[CategoryPrediction]

# Category colors for frontend compatibility
category_colors = {
    'Groceries': '#22d3ee',
    'Food': '#f87171',
    'Utilities': '#95989cff',
    'Shopping': '#facc15',
    'Travel': '#f97316',
    'Healthcare': '#22c55e',
    'Subscriptions': '#a855f7'
}

# Initialize database on startup
def init_db():
    """Initialize database tables and sample data"""
    try:
        create_tables()
        init_sample_data()
        print("Database initialized successfully!")
    except Exception as e:
        print(f"Database initialization error: {e}")

# Initialize database
init_db()

# Authentication Routes
@app.post("/auth/login")
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """Login endpoint"""
    # Check if user exists in database
    user = db.query(User).filter(User.email == request.email).first()
    
    if user:
        # For demo user, allow "password", for others check stored password
        if (user.email == "demo@example.com" and request.password == "password") or \
           (user.password_hash == request.password):  # In production, verify hashed password
            return {
                "user": {
                    "id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "created_at": user.created_at.isoformat()
                },
                "token": "mock_jwt_token"
            }
    
    raise HTTPException(status_code=401, detail="Invalid credentials")

@app.post("/auth/register")
def register(request: RegisterRequest, db: Session = Depends(get_db)):
    """Register new user"""
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == request.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    user_id = str(uuid.uuid4())
    new_user = User(
        id=user_id,
        name=request.name,
        email=request.email,
        password_hash=request.password,  # In production, hash the password with bcrypt
        created_at=datetime.now()
    )
    
    db.add(new_user)
    
    # Create default settings for the user
    default_categories = ["Food", "Groceries", "Utilities", "Shopping", "Travel", "Healthcare", "Subscriptions"]
    settings = Settings(
        user_id=user_id,
        categories=json.dumps(default_categories),
        currency="USD",
        currency_symbol="$",
        theme="System Default",
        start_date=1
    )
    db.add(settings)
    
    db.commit()
    db.refresh(new_user)
    
    return {
        "user": {
            "id": new_user.id,
            "name": new_user.name,
            "email": new_user.email,
            "created_at": new_user.created_at.isoformat()
        },
        "token": "mock_jwt_token"
    }

# Dashboard Routes
@app.get("/dashboard/summary")
def get_dashboard_summary(month: int = Query(...), year: int = Query(...), db: Session = Depends(get_db)):
    """Get dashboard summary for a specific month/year"""
    # Get expenses from database for the specified month/year
    expenses = db.query(Expense).filter(
        Expense.user_id == "demo_user"  # In production, get from authenticated user
    ).all()
    
    # Filter expenses for the specified month/year
    filtered_expenses = []
    for exp in expenses:
        exp_date = datetime.strptime(exp.date, "%Y-%m-%d")
        if exp_date.month == month and exp_date.year == year:
            filtered_expenses.append(exp)
    
    # Calculate summary statistics
    total_expenses = sum(exp.amount for exp in filtered_expenses)
    total_transactions = len(filtered_expenses)
    
    # Calculate category breakdown
    categories = {}
    for exp in filtered_expenses:
        if exp.category not in categories:
            categories[exp.category] = 0
        categories[exp.category] += exp.amount
    
    # Convert to expenses_by_category array format for frontend compatibility
    expenses_by_category = []
    if categories:
        total_amount = sum(categories.values())
        for category, amount in categories.items():
            percentage = (amount / total_amount * 100) if total_amount > 0 else 0
            expenses_by_category.append({
                "category": category,
                "amount": round(amount, 2),
                "percentage": round(percentage, 1)
            })
    
    # Calculate average daily spending
    days_in_month = 30  # Simplified
    avg_daily = total_expenses / days_in_month if days_in_month > 0 else 0
    
    # Get total income from database
    incomes = db.query(Income).filter(Income.user_id == "demo_user").all()
    monthly_income = 0
    for inc in incomes:
        inc_date = datetime.strptime(inc.date, "%Y-%m-%d")
        if inc_date.month == month and inc_date.year == year:
            monthly_income += inc.amount
    
    # Use actual income from database only - no defaults
    
    balance = monthly_income - total_expenses
    
    return {
        "total_expenses": round(total_expenses, 2),
        "total_income": round(monthly_income, 2),
        "balance": round(balance, 2),
        "total_transactions": total_transactions,
        "average_daily": round(avg_daily, 2),
        "categories": categories,
        "expenses_by_category": expenses_by_category,
        "month": month,
        "year": year
    }

@app.get("/dashboard/chart-data")
def get_chart_data(month: int = Query(...), year: int = Query(...), db: Session = Depends(get_db)):
    """Get chart data for dashboard visualizations"""
    # Get expenses from database
    expenses = db.query(Expense).filter(Expense.user_id == "demo_user").all()
    
    # Filter expenses for the specified month/year
    filtered_expenses = []
    for exp in expenses:
        exp_date = datetime.strptime(exp.date, "%Y-%m-%d")
        if exp_date.month == month and exp_date.year == year:
            filtered_expenses.append(exp)
    
    # Category breakdown for pie chart
    category_data = {}
    for exp in filtered_expenses:
        if exp.category not in category_data:
            category_data[exp.category] = 0
        category_data[exp.category] += exp.amount
    
    # Format pie chart data
    pie_chart = []
    total_amount = sum(category_data.values())
    for category, amount in category_data.items():
        percentage = (amount / total_amount * 100) if total_amount > 0 else 0
        pie_chart.append({
            "name": category,
            "value": round(amount, 2),
            "percentage": round(percentage, 1),
            "color": category_colors.get(category, '#64748b')
        })
    
    # Generate trend data (last 6 months)
    trend_data = []
    for i in range(6):
        past_month = month - i if month - i > 0 else month - i + 12
        past_year = year if month - i > 0 else year - 1
        
        month_expenses = db.query(Expense).filter(Expense.user_id == "demo_user").all()
        month_total = sum(
            exp.amount for exp in month_expenses 
            if datetime.strptime(exp.date, "%Y-%m-%d").month == past_month and 
               datetime.strptime(exp.date, "%Y-%m-%d").year == past_year
        )
        
        month_names = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        # Get actual income for this month
        month_incomes = db.query(Income).filter(Income.user_id == "demo_user").all()
        month_income = sum(
            inc.amount for inc in month_incomes 
            if datetime.strptime(inc.date, "%Y-%m-%d").month == past_month and 
               datetime.strptime(inc.date, "%Y-%m-%d").year == past_year
        )
        
        trend_data.append({
            "month": month_names[past_month],
            "expenses": round(month_total, 2),
            "income": round(month_income, 2),
            "savings": round(month_income - month_total, 2)
        })
    
    trend_data.reverse()  # Show chronological order
    
    # Generate monthly comparison data using real historical data
    monthly_comparison = []
    last_month = month - 1 if month > 1 else 12
    last_year = year if month > 1 else year - 1
    
    # Get last month's expenses for comparison
    last_month_expenses = db.query(Expense).filter(Expense.user_id == "demo_user").all()
    last_month_category_data = {}
    for exp in last_month_expenses:
        exp_date = datetime.strptime(exp.date, "%Y-%m-%d")
        if exp_date.month == last_month and exp_date.year == last_year:
            if exp.category not in last_month_category_data:
                last_month_category_data[exp.category] = 0
            last_month_category_data[exp.category] += exp.amount
    
    for category, amount in category_data.items():
        last_month_amount = last_month_category_data.get(category, 0)
        change = ((amount - last_month_amount) / last_month_amount * 100) if last_month_amount > 0 else 0
        
        monthly_comparison.append({
            "category": category,
            "thisMonth": round(amount, 2),
            "lastMonth": round(last_month_amount, 2),
            "change": round(change, 1)
        })
    
    # Top categories for radial chart
    top_categories = sorted(category_data.items(), key=lambda x: x[1], reverse=True)[:5]
    radial_data = []
    for i, (category, amount) in enumerate(top_categories):
        percentage = (amount / total_amount * 100) if total_amount > 0 else 0
        radial_data.append({
            "name": category,
            "value": round(percentage, 1),
            "fill": category_colors.get(category, '#64748b')
        })
    
    return {
        "pie_chart": pie_chart,
        "trend_data": trend_data,
        "monthly_comparison": monthly_comparison,
        "top_categories": radial_data
    }

# Expense Routes
@app.get("/expenses")
def get_expenses(db: Session = Depends(get_db)):
    """Get all expenses"""
    expenses = db.query(Expense).filter(Expense.user_id == "demo_user").all()
    return [
        {
            "id": exp.id,
            "amount": exp.amount,
            "category": exp.category,
            "description": exp.description,
            "date": exp.date,
            "created_at": exp.created_at.isoformat()
        }
        for exp in expenses
    ]

@app.post("/expenses")
def create_expense(expense: ExpenseCreate, db: Session = Depends(get_db)):
    """Create a new expense"""
    new_expense = Expense(
        user_id="demo_user",  # In production, get from authenticated user
        amount=expense.amount,
        category=expense.category,
        description=expense.description,
        date=expense.date
    )
    
    db.add(new_expense)
    db.commit()
    db.refresh(new_expense)
    
    return {
        "message": "Expense created successfully",
        "expense": {
            "id": new_expense.id,
            "amount": new_expense.amount,
            "category": new_expense.category,
            "description": new_expense.description,
            "date": new_expense.date,
            "created_at": new_expense.created_at.isoformat()
        }
    }

@app.put("/expenses/{expense_id}")
def update_expense(expense_id: int, expense: ExpenseUpdate, db: Session = Depends(get_db)):
    """Update an existing expense"""
    db_expense = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == "demo_user"
    ).first()
    
    if not db_expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    # Update fields that are provided
    if expense.amount is not None:
        db_expense.amount = expense.amount
    if expense.category is not None:
        db_expense.category = expense.category
    if expense.description is not None:
        db_expense.description = expense.description
    if expense.date is not None:
        db_expense.date = expense.date
    
    db.commit()
    db.refresh(db_expense)
    
    return {
        "message": "Expense updated successfully",
        "expense": {
            "id": db_expense.id,
            "amount": db_expense.amount,
            "category": db_expense.category,
            "description": db_expense.description,
            "date": db_expense.date
        }
    }

@app.delete("/expenses/{expense_id}")
def delete_expense(expense_id: int, db: Session = Depends(get_db)):
    """Delete an expense"""
    db_expense = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == "demo_user"
    ).first()
    
    if not db_expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    db.delete(db_expense)
    db.commit()
    
    return {"message": "Expense deleted successfully"}

@app.delete("/expenses/clear-all")
def clear_all_expenses(db: Session = Depends(get_db)):
    """Delete all expenses for the user"""
    deleted_count = db.query(Expense).filter(Expense.user_id == "demo_user").delete()
    db.commit()
    return {"message": f"Deleted {deleted_count} expenses"}

# Transactions Routes
@app.get("/transactions")
def get_transactions(
    month: Optional[int] = Query(None),
    year: Optional[int] = Query(None),
    show_all: Optional[bool] = Query(False),
    db: Session = Depends(get_db)
):
    """Get transactions (expenses) with optional date filtering"""
    # Get all expenses for the demo user
    query = db.query(Expense).filter(Expense.user_id == "demo_user")
    
    expenses = query.all()
    
    # Convert to transactions format expected by frontend
    transactions = []
    for exp in expenses:
        # Parse the date to check if we should include this transaction
        exp_date = datetime.strptime(exp.date, "%Y-%m-%d")
        
        # If show_all is False and month/year are provided, filter by date
        if not show_all and month is not None and year is not None:
            if exp_date.month != month or exp_date.year != year:
                continue
        
        transactions.append({
            "id": exp.id,
            "name": exp.description or "Unnamed",
            "category": exp.category,
            "amount": float(exp.amount),  # Ensure it's a float
            "date": exp.date,
            "formatted_date": exp_date.strftime("%b %d, %Y"),  # Mar 15, 2025
            "tags": "",  # Optional field for future use
            "user_id": exp.user_id
        })
    
    # Sort by date descending (newest first)
    transactions.sort(key=lambda x: x["date"], reverse=True)
    
    return transactions

# Settings Routes
@app.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    """Get user settings"""
    settings = db.query(Settings).filter(Settings.user_id == "demo_user").first()
    
    if not settings:
        # Return default settings if none exist
        return {
            "categories": ["Food", "Groceries", "Utilities", "Shopping", "Travel", "Healthcare", "Subscriptions"],
            "currency": "USD",
            "currency_symbol": "$",
            "theme": "System Default",
            "start_date": 1
        }
    
    return {
        "categories": json.loads(settings.categories),
        "currency": settings.currency,
        "currency_symbol": settings.currency_symbol,
        "theme": settings.theme,
        "start_date": settings.start_date
    }

@app.post("/settings/categories")
def add_category(category_name: str, db: Session = Depends(get_db)):
    """Add a new category"""
    settings = db.query(Settings).filter(Settings.user_id == "demo_user").first()
    
    if not settings:
        # Create default settings if none exist
        categories = ["Food", "Groceries", "Utilities", "Shopping", "Travel", "Healthcare", "Subscriptions"]
        settings = Settings(
            user_id="demo_user",
            categories=json.dumps(categories),
            currency="USD",
            currency_symbol="$",
            theme="System Default",
            start_date=1
        )
        db.add(settings)
    
    categories = json.loads(settings.categories)
    if category_name not in categories:
        categories.append(category_name)
        settings.categories = json.dumps(categories)
        settings.updated_at = datetime.now()
        db.commit()
        return {"message": f"Category '{category_name}' added successfully", "categories": categories}
    
    return {"message": f"Category '{category_name}' already exists", "categories": categories}

@app.delete("/settings/categories/{category_name}")
def remove_category(category_name: str, db: Session = Depends(get_db)):
    """Remove a category"""
    settings = db.query(Settings).filter(Settings.user_id == "demo_user").first()
    
    if not settings:
        raise HTTPException(status_code=404, detail="Settings not found")
    
    categories = json.loads(settings.categories)
    if category_name in categories:
        categories.remove(category_name)
        settings.categories = json.dumps(categories)
        settings.updated_at = datetime.now()
        db.commit()
        return {"message": f"Category '{category_name}' removed successfully", "categories": categories}
    
    return {"message": f"Category '{category_name}' not found", "categories": categories}

@app.post("/settings/currency")
def update_currency(currency_data: dict, db: Session = Depends(get_db)):
    """Update currency settings"""
    settings = db.query(Settings).filter(Settings.user_id == "demo_user").first()
    
    if not settings:
        # Create settings if none exist
        settings = Settings(
            user_id="demo_user",
            categories=json.dumps(["Food", "Groceries", "Utilities", "Shopping", "Travel", "Healthcare", "Subscriptions"]),
            currency=currency_data.get("currency", "USD"),
            currency_symbol=currency_data.get("symbol", "$"),
            theme="System Default",
            start_date=1
        )
        db.add(settings)
    else:
        settings.currency = currency_data.get("currency", settings.currency)
        settings.currency_symbol = currency_data.get("symbol", settings.currency_symbol)
        settings.updated_at = datetime.now()
    
    db.commit()
    return {"message": "Currency updated successfully", "currency": settings.currency, "symbol": settings.currency_symbol}

@app.post("/settings/theme")
def update_theme(theme_data: dict, db: Session = Depends(get_db)):
    """Update theme settings"""
    settings = db.query(Settings).filter(Settings.user_id == "demo_user").first()
    
    if not settings:
        # Create settings if none exist
        settings = Settings(
            user_id="demo_user",
            categories=json.dumps(["Food", "Groceries", "Utilities", "Shopping", "Travel", "Healthcare", "Subscriptions"]),
            currency="USD",
            currency_symbol="$",
            theme=theme_data.get("theme", "System Default"),
            start_date=1
        )
        db.add(settings)
    else:
        settings.theme = theme_data.get("theme", settings.theme)
        settings.updated_at = datetime.now()
    
    db.commit()
    return {"message": "Theme updated successfully", "theme": settings.theme}

@app.post("/settings/start-date")
def update_start_date(start_date: int, db: Session = Depends(get_db)):
    """Update start date settings"""
    settings = db.query(Settings).filter(Settings.user_id == "demo_user").first()
    
    if not settings:
        # Create settings if none exist
        settings = Settings(
            user_id="demo_user",
            categories=json.dumps(["Food", "Groceries", "Utilities", "Shopping", "Travel", "Healthcare", "Subscriptions"]),
            currency="USD",
            currency_symbol="$",
            theme="System Default",
            start_date=start_date
        )
        db.add(settings)
    else:
        settings.start_date = start_date
        settings.updated_at = datetime.now()
    
    db.commit()
    return {"message": "Start date updated successfully", "start_date": settings.start_date}

# Income Routes
@app.get("/income")
def get_income(db: Session = Depends(get_db)):
    """Get all income records"""
    income_records = db.query(Income).filter(Income.user_id == "demo_user").all()
    return [
        {
            "id": inc.id,
            "amount": inc.amount,
            "source": inc.source,
            "description": inc.description,
            "date": inc.date,
            "created_at": inc.created_at.isoformat()
        }
        for inc in income_records
    ]

@app.post("/income")
def create_income(income: IncomeCreate, db: Session = Depends(get_db)):
    """Create a new income record"""
    new_income = Income(
        user_id="demo_user",  # In production, get from authenticated user
        amount=income.amount,
        source=income.source,
        description=income.description,
        date=income.date
    )
    
    db.add(new_income)
    db.commit()
    db.refresh(new_income)
    
    return {
        "message": "Income record created successfully",
        "income": {
            "id": new_income.id,
            "amount": new_income.amount,
            "source": new_income.source,
            "description": new_income.description,
            "date": new_income.date,
            "created_at": new_income.created_at.isoformat()
        }
    }

@app.delete("/income/clear-all")
def clear_all_income(user_id: str = Header(..., alias="user-id"), db: Session = Depends(get_db)):
    """Delete all income records for the user"""
    deleted_count = db.query(Income).filter(Income.user_id == user_id).delete()
    db.commit()
    return {"message": f"Deleted {deleted_count} income records", "deleted_count": deleted_count}

# Additional Danger Zone Endpoints
@app.post("/danger/reset-settings")
def reset_user_settings(user_id: str = Header(..., alias="user-id"), db: Session = Depends(get_db)):
    """Reset user settings to default values"""
    settings = db.query(Settings).filter(Settings.user_id == user_id).first()
    if settings:
        # Reset to default values
        settings.categories = json.dumps(["Food", "Groceries", "Utilities", "Shopping", "Travel", "Healthcare", "Subscriptions"])
        settings.currency = "USD"
        settings.currency_symbol = "$"
        settings.theme = "System Default"
        settings.start_date = 1
        db.commit()
        return {"message": "Settings reset to defaults successfully"}
    else:
        raise HTTPException(status_code=404, detail="User settings not found")

@app.delete("/danger/clear-everything")
def clear_everything(user_id: str = Header(..., alias="user-id"), db: Session = Depends(get_db)):
    """Clear ALL user data (expenses, income, settings) - NUCLEAR option"""
    # Delete expenses
    expenses_deleted = db.query(Expense).filter(Expense.user_id == user_id).delete()
    # Delete income
    income_deleted = db.query(Income).filter(Income.user_id == user_id).delete()
    
    # Reset settings instead of deleting (keep user account)
    settings = db.query(Settings).filter(Settings.user_id == user_id).first()
    if settings:
        settings.categories = json.dumps(["Food", "Groceries", "Utilities", "Shopping", "Travel", "Healthcare", "Subscriptions"])
        settings.currency = "USD"
        settings.currency_symbol = "$"
        settings.theme = "System Default"
        settings.start_date = 1
    
    db.commit()
    return {
        "message": "All data cleared and settings reset successfully",
        "expenses_deleted": expenses_deleted,
        "income_deleted": income_deleted
    }

@app.get("/danger/export-all")
def export_all_data(user_id: str = Header(..., alias="user-id"), db: Session = Depends(get_db)):
    """Export all user data before deletion (backup)"""
    # Get all user data
    expenses = db.query(Expense).filter(Expense.user_id == user_id).all()
    income = db.query(Income).filter(Income.user_id == user_id).all()
    settings = db.query(Settings).filter(Settings.user_id == user_id).first()
    
    # Prepare export data
    export_data = {
        "export_date": datetime.now().isoformat(),
        "user_id": user_id,
        "expenses": [
            {
                "id": exp.id,
                "amount": exp.amount,
                "category": exp.category,
                "description": exp.description,
                "date": exp.date
            } for exp in expenses
        ],
        "income": [
            {
                "id": inc.id,
                "amount": inc.amount,
                "source": inc.source,
                "description": inc.description,
                "date": inc.date
            } for inc in income
        ],
        "settings": {
            "categories": json.loads(settings.categories) if settings else [],
            "currency": settings.currency if settings else "USD",
            "currency_symbol": settings.currency_symbol if settings else "$",
            "theme": settings.theme if settings else "System Default",
            "start_date": settings.start_date if settings else 1
        }
    }
    
    # Return as JSON response
    return export_data

# Predictions endpoint (using existing logic with database data)
@app.get("/predictions/{month}")
def get_predictions(month: int, db: Session = Depends(get_db)):
    """Get expense predictions for a given month"""
    # Get historical expenses from database
    expenses = db.query(Expense).filter(Expense.user_id == "demo_user").all()
    
    # Calculate predictions based on historical data
    categories = {}
    for exp in expenses:
        if exp.category not in categories:
            categories[exp.category] = []
        categories[exp.category].append(exp.amount)
    
    # Generate predictions for each category
    category_predictions = []
    total_predicted = 0
    
    for category, amounts in categories.items():
        if amounts:
            avg_amount = sum(amounts) / len(amounts)
            # Add some variation based on month
            seasonal_factor = 1 + (random.random() - 0.5) * 0.3
            predicted_amount = avg_amount * seasonal_factor
            confidence = min(0.95, 0.6 + (len(amounts) / 50))  # Higher confidence with more data
            
            category_predictions.append(CategoryPrediction(
                category=category,
                amount=round(predicted_amount, 2),
                confidence=round(confidence, 2)
            ))
            total_predicted += predicted_amount
    
    # Generate month names
    month_names = ["", "January", "February", "March", "April", "May", "June",
                   "July", "August", "September", "October", "November", "December"]
    
    return MonthlyPrediction(
        month=month_names[month],
        totalAmount=round(total_predicted, 2),
        monthStart=round(total_predicted * 0.8, 2),
        monthEnd=round(total_predicted * 1.2, 2),
        yearEnd=round(total_predicted * 12, 2),
        categories=category_predictions
    )

# CSV Import/Export (simplified for database)
@app.post("/import")
async def import_expenses(file: UploadFile = File(...), user_id: str = Header(..., alias="user-id"), db: Session = Depends(get_db)):
    """Import expenses from CSV file"""
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be a CSV")
    
    content = await file.read()
    csv_content = content.decode('utf-8')
    csv_reader = csv.DictReader(io.StringIO(csv_content))
    
    imported_count = 0
    skipped_count = 0
    errors = []
    
    for row_num, row in enumerate(csv_reader, start=2):  # Start at 2 because row 1 is header
        try:
            # Parse and validate date
            date_str = row.get('date', '').strip()
            if date_str:
                # Try different date formats
                try:
                    date_obj = datetime.strptime(date_str, "%Y-%m-%d")
                except ValueError:
                    try:
                        date_obj = datetime.strptime(date_str, "%m/%d/%Y")
                    except ValueError:
                        try:
                            date_obj = datetime.strptime(date_str, "%d/%m/%Y")
                        except ValueError:
                            date_obj = datetime.now()
                            errors.append(f"Row {row_num}: Invalid date format '{date_str}', using current date")
            else:
                date_obj = datetime.now()
            
            # Parse amount
            amount_str = row.get('amount', '0').strip()
            try:
                amount = float(amount_str.replace('$', '').replace(',', ''))
                if amount < 0:
                    amount = abs(amount)  # Convert negative to positive for expenses
            except ValueError:
                errors.append(f"Row {row_num}: Invalid amount '{amount_str}', skipping row")
                skipped_count += 1
                continue
            
            expense = Expense(
                user_id=user_id,
                amount=amount,
                category=row.get('category', 'Other').strip() or 'Other',
                description=row.get('description', '').strip(),
                date=date_obj.strftime("%Y-%m-%d")
            )
            db.add(expense)
            imported_count += 1
        except Exception as e:
            errors.append(f"Row {row_num}: {str(e)}")
            skipped_count += 1
            continue
    
    db.commit()
    
    response_message = f"Successfully imported {imported_count} expenses"
    if skipped_count > 0:
        response_message += f", skipped {skipped_count} rows"
    
    return {
        "message": response_message,
        "imported_count": imported_count,
        "skipped_count": skipped_count,
        "errors": errors[:10]  # Limit to first 10 errors
    }

@app.get("/import/analytics")
def get_import_analytics(user_id: str = Header(..., alias="user-id"), db: Session = Depends(get_db)):
    """Get analytics for imported data"""
    # Get all expenses for the user
    expenses = db.query(Expense).filter(Expense.user_id == user_id).all()
    
    if not expenses:
        return {
            "total_records": 0,
            "date_range": None,
            "categories": [],
            "monthly_breakdown": [],
            "top_categories": [],
            "recent_imports": []
        }
    
    # Calculate analytics
    total_amount = sum(exp.amount for exp in expenses)
    total_records = len(expenses)
    
    # Date range
    dates = [datetime.strptime(exp.date, "%Y-%m-%d") for exp in expenses]
    min_date = min(dates).strftime("%Y-%m-%d")
    max_date = max(dates).strftime("%Y-%m-%d")
    
    # Category breakdown
    category_totals = {}
    for exp in expenses:
        category_totals[exp.category] = category_totals.get(exp.category, 0) + exp.amount
    
    categories = [{"category": cat, "amount": amt, "count": sum(1 for e in expenses if e.category == cat)} 
                 for cat, amt in category_totals.items()]
    categories.sort(key=lambda x: x["amount"], reverse=True)
    
    # Monthly breakdown
    monthly_totals = {}
    for exp in expenses:
        month_key = exp.date[:7]  # YYYY-MM
        monthly_totals[month_key] = monthly_totals.get(month_key, 0) + exp.amount
    
    monthly_breakdown = [{"month": month, "amount": amt} 
                        for month, amt in sorted(monthly_totals.items())]
    
    # Recent imports (last 10)
    recent_imports = []
    for exp in sorted(expenses, key=lambda x: x.id, reverse=True)[:10]:
        recent_imports.append({
            "date": exp.date,
            "category": exp.category,
            "amount": exp.amount,
            "description": exp.description
        })
    
    return {
        "total_records": total_records,
        "total_amount": total_amount,
        "date_range": {"start": min_date, "end": max_date},
        "categories": categories,
        "monthly_breakdown": monthly_breakdown,
        "top_categories": categories[:5],
        "recent_imports": recent_imports
    }

@app.get("/export")
def export_expenses(db: Session = Depends(get_db)):
    """Export expenses to CSV"""
    expenses = db.query(Expense).filter(Expense.user_id == "demo_user").all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow(['Date', 'Category', 'Amount', 'Description'])
    
    # Write data
    for exp in expenses:
        writer.writerow([exp.date, exp.category, exp.amount, exp.description])
    
    output.seek(0)
    
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode('utf-8')),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=expenses.csv"}
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)