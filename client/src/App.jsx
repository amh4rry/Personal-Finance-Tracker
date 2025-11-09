import { useState, useEffect } from 'react'
import './App.css'
import Dashboard from './components/Dashboard'
import Settings from './components/Settings'
import Transactions from './components/Transactions'
import ExpenseForm from './components/ExpenseForm'
import IncomeForm from './components/IncomeForm'
import Prediction from './components/Prediction'
import ImportAnalysis from './components/ImportAnalysis'
import Login from './components/Login'
import Register from './components/Register'
import { SettingsProvider } from './contexts/SettingsContext'
import { DollarSign, Grid, Settings as SettingsIcon, TrendingUp, Upload, LogOut, Plus } from 'lucide-react'

function App() {
  const [currentView, setCurrentView] = useState('dashboard')
  const [user, setUser] = useState(null)
  const [authView, setAuthView] = useState('login') // 'login' or 'register'

  // Check for saved user session on app load
  useEffect(() => {
    const checkAuthState = () => {
      const token = localStorage.getItem('auth_token')
      const userData = localStorage.getItem('user_data')
      
      if (token && userData) {
        try {
          const user = JSON.parse(userData)
          setUser(user)
        } catch (error) {
          console.error('Error parsing user data:', error)
          // Clear invalid data
          localStorage.removeItem('auth_token')
          localStorage.removeItem('user_data')
          localStorage.removeItem('expense_tracker_user') // Clean up old key
        }
      } else {
        // Try old format for backward compatibility
        const savedUser = localStorage.getItem('expense_tracker_user')
        if (savedUser) {
          try {
            setUser(JSON.parse(savedUser))
            localStorage.removeItem('expense_tracker_user') // Clean up old key
          } catch (error) {
            localStorage.removeItem('expense_tracker_user')
          }
        }
      }
    }
    
    checkAuthState()
  }, [])

  const handleLogin = (userData) => {
    setUser(userData)
    // Token and user data are already stored by Login component
    setCurrentView('dashboard')
  }

  const handleRegister = (userData) => {
    if (userData.message) {
      // Registration successful, but need to login
      alert(userData.message)
      setAuthView('login')
    } else {
      // Auto-login after registration
      setUser(userData)
      setCurrentView('dashboard')
    }
  }

  const handleLogout = () => {
    setUser(null)
    // Clear all authentication data
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_data')
    localStorage.removeItem('expense_tracker_user') // Clean up old key
    setCurrentView('dashboard')
    setAuthView('login')
  }

  const handleAddExpense = () => {
    setCurrentView('expense-form')
  }

  const handleExpenseFormBack = () => {
    setCurrentView('dashboard')
  }

  const handleExpenseSubmit = (newExpense) => {
    console.log('New expense created:', newExpense)
    // You can add any additional logic here like showing a success message
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard onAddExpense={handleAddExpense} user={user} />
      case 'transactions':
        return <Transactions user={user} />
      case 'income':
        return <IncomeForm user={user} />
      case 'prediction':
        return <Prediction user={user} />
      case 'import-analysis':
        return <ImportAnalysis user={user} />
      case 'settings':
        return <Settings user={user} onLogout={handleLogout} />
      case 'expense-form':
        return <ExpenseForm onBack={handleExpenseFormBack} onSubmit={handleExpenseSubmit} user={user} />
      default:
        return <Dashboard onAddExpense={handleAddExpense} user={user} />
    }
  }

  const renderAuthView = () => {
    if (authView === 'login') {
      return (
        <Login 
          onLogin={handleLogin} 
          onSwitchToRegister={() => setAuthView('register')}
        />
      )
    } else {
      return (
        <Register 
          onRegister={handleRegister} 
          onSwitchToLogin={() => setAuthView('login')}
        />
      )
    }
  }

  // If user is not logged in, show auth views
  if (!user) {
    return (
      <div className="app">
        {renderAuthView()}
      </div>
    )
  }

  return (
    <SettingsProvider>
      <div className="app">
        {/* Header */}
        <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <div className="owl-logo">🦉</div>
            <div className="user-welcome">
              Welcome, {user.name}
            </div>
          </div>
          <nav className="nav-buttons">
            <button 
              className={`nav-button ${currentView === 'dashboard' ? 'active' : ''}`}
              onClick={() => setCurrentView('dashboard')}
              title="Dashboard"
            >
              <DollarSign size={20} />
            </button>
            <button 
              className={`nav-button ${currentView === 'transactions' ? 'active' : ''}`}
              onClick={() => setCurrentView('transactions')}
              title="Transactions"
            >
              <Grid size={20} />
            </button>
            <button 
              className={`nav-button ${currentView === 'income' ? 'active' : ''}`}
              onClick={() => setCurrentView('income')}
              title="Income"
            >
              <Plus size={20} />
            </button>
            <button 
              className={`nav-button ${currentView === 'prediction' ? 'active' : ''}`}
              onClick={() => setCurrentView('prediction')}
              title="Predictions"
            >
              <TrendingUp size={20} />
            </button>
            <button 
              className={`nav-button ${currentView === 'import-analysis' ? 'active' : ''}`}
              onClick={() => setCurrentView('import-analysis')}
              title="Import & Analysis"
            >
              <Upload size={20} />
            </button>
            <button 
              className={`nav-button ${currentView === 'settings' ? 'active' : ''}`}
              onClick={() => setCurrentView('settings')}
              title="Settings"
            >
              <SettingsIcon size={20} />
            </button>
            <button 
              className="nav-button logout-button"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </nav>
        </div>
      </header>

        {/* Main Content */}
        <main className="main-content">
          {renderView()}
        </main>
      </div>
    </SettingsProvider>
  )
}

export default App
