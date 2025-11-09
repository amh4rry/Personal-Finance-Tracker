import { useState } from 'react'
import { X, Plus, Download, Upload, Save, RefreshCw, Trash2, Settings as SettingsIcon, User, Palette, Calendar, DollarSign, RotateCcw, Zap } from 'lucide-react'
import { useSettings } from '../contexts/SettingsContext'

const Settings = ({ user, onLogout }) => {
  const {
    settings,
    loading,
    fetchSettings,
    updateCategories,
    updateCurrency,
    updateTheme,
    updateStartDate
  } = useSettings()

  const [newCategory, setNewCategory] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('') // 'success' or 'error'

  const API_BASE = 'http://localhost:8000'

  const showMessage = (msg, type = 'success') => {
    setMessage(msg)
    setMessageType(type)
    setTimeout(() => {
      setMessage('')
      setMessageType('')
    }, 3000)
  }



  const addCategory = async () => {
    if (!newCategory.trim()) {
      showMessage('Please enter a category name', 'error')
      return
    }

    setSaving(true)
    try {
      const response = await fetch(`${API_BASE}/settings/categories?category_name=${encodeURIComponent(newCategory)}`, {
        method: 'POST'
      })
      
      if (response.ok) {
        const data = await response.json()
        updateCategories(data.categories)
        setNewCategory('')
        showMessage(data.message || 'Category added successfully')
      } else {
        const error = await response.json()
        showMessage(error.detail || 'Failed to add category', 'error')
      }
    } catch (error) {
      console.error('Error adding category:', error)
      showMessage('Network error. Category added locally.', 'error')
      // Fallback: add locally
      updateCategories([...settings.categories, newCategory])
      setNewCategory('')
    } finally {
      setSaving(false)
    }
  }

  const removeCategory = async (categoryName) => {
    if (!confirm(`Are you sure you want to remove the "${categoryName}" category?`)) {
      return
    }

    setSaving(true)
    try {
      const response = await fetch(`${API_BASE}/settings/categories/${encodeURIComponent(categoryName)}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        const data = await response.json()
        updateCategories(data.categories)
        showMessage(data.message || 'Category removed successfully')
      } else {
        const error = await response.json()
        showMessage(error.detail || 'Failed to remove category', 'error')
      }
    } catch (error) {
      console.error('Error removing category:', error)
      showMessage('Network error. Category removed locally.', 'error')
      // Fallback: remove locally
      updateCategories(settings.categories.filter(cat => cat !== categoryName))
    } finally {
      setSaving(false)
    }
  }

  const handleCurrencyUpdate = async (currency, symbol) => {
    setSaving(true)
    const success = await updateCurrency(currency, symbol)
    if (success) {
      showMessage('Currency updated successfully')
    } else {
      showMessage('Failed to update currency', 'error')
    }
    setSaving(false)
  }

  const handleThemeUpdate = async (theme) => {
    setSaving(true)
    const success = await updateTheme(theme)
    if (success) {
      showMessage('Theme updated successfully')
    } else {
      showMessage('Failed to update theme', 'error')
    }
    setSaving(false)
  }

  const handleStartDateUpdate = async (startDate) => {
    setSaving(true)
    const success = await updateStartDate(startDate)
    if (success) {
      showMessage('Start date updated successfully')
    } else {
      showMessage('Failed to update start date', 'error')
    }
    setSaving(false)
  }

  const exportToCSV = async () => {
    try {
      const response = await fetch(`${API_BASE}/export`)
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.style.display = 'none'
        a.href = url
        a.download = 'expenses.csv'
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Error exporting CSV:', error)
    }
  }



  const clearAllData = async () => {
    if (!confirm('⚠️ This will permanently delete ALL your expenses and income data. This action cannot be undone. Are you sure?')) {
      return
    }

    setSaving(true)
    try {
      // Delete all expenses
      const expensesResponse = await fetch(`${API_BASE}/expenses/clear-all`, {
        method: 'DELETE',
        headers: {
          'user-id': user.id
        }
      })
      
      // Delete all income
      const incomeResponse = await fetch(`${API_BASE}/income/clear-all`, {
        method: 'DELETE',
        headers: {
          'user-id': user.id
        }
      })

      if (expensesResponse.ok && incomeResponse.ok) {
        const expensesData = await expensesResponse.json()
        const incomeData = await incomeResponse.json()
        showMessage(`Data cleared: ${expensesData.deleted_count} expenses, ${incomeData.deleted_count} income records`)
      } else {
        throw new Error('Failed to clear data')
      }
    } catch (error) {
      console.error('Error clearing data:', error)
      showMessage('Failed to clear data', 'error')
    } finally {
      setSaving(false)
    }
  }

  const resetSettings = async () => {
    if (!confirm('⚠️ This will reset all your settings (categories, currency, theme) to default values. Continue?')) {
      return
    }

    setSaving(true)
    try {
      const response = await fetch(`${API_BASE}/danger/reset-settings`, {
        method: 'POST',
        headers: {
          'user-id': user.id
        }
      })

      if (response.ok) {
        showMessage('Settings reset to defaults successfully')
        // Refresh settings after reset
        fetchSettings()
      } else {
        throw new Error('Failed to reset settings')
      }
    } catch (error) {
      console.error('Error resetting settings:', error)
      showMessage('Failed to reset settings', 'error')
    } finally {
      setSaving(false)
    }
  }

  const clearEverything = async () => {
    if (!confirm('🚨 NUCLEAR OPTION: This will delete ALL your data AND reset settings. This cannot be undone. Type "DELETE EVERYTHING" to confirm.')) {
      return
    }

    const confirmation = prompt('Type "DELETE EVERYTHING" to confirm this action:')
    if (confirmation !== 'DELETE EVERYTHING') {
      showMessage('Action cancelled - confirmation text did not match', 'error')
      return
    }

    setSaving(true)
    try {
      const response = await fetch(`${API_BASE}/danger/clear-everything`, {
        method: 'DELETE',
        headers: {
          'user-id': user.id
        }
      })

      if (response.ok) {
        const data = await response.json()
        showMessage(`Everything cleared: ${data.expenses_deleted} expenses, ${data.income_deleted} income records, settings reset`)
        // Refresh settings after nuclear clear
        fetchSettings()
      } else {
        throw new Error('Failed to clear everything')
      }
    } catch (error) {
      console.error('Error clearing everything:', error)
      showMessage('Failed to clear everything', 'error')
    } finally {
      setSaving(false)
    }
  }

  const exportAllData = async () => {
    try {
      setSaving(true)
      const response = await fetch(`${API_BASE}/danger/export-all`, {
        headers: {
          'user-id': user.id
        }
      })

      if (response.ok) {
        const data = await response.json()
        
        // Create and download JSON file
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `expense-tracker-backup-${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
        
        showMessage('Data backup downloaded successfully')
      } else {
        throw new Error('Failed to export data')
      }
    } catch (error) {
      console.error('Error exporting data:', error)
      showMessage('Failed to export data', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="settings loading">Loading settings...</div>
  }

  return (
    <div className="settings">
      {/* Header */}
      <div className="settings-header">
        <div className="header-title">
          <SettingsIcon size={24} />
          <h1>Settings & Preferences</h1>
        </div>
        <div className="header-actions">
          <button 
            className="refresh-btn" 
            onClick={fetchSettings} 
            disabled={loading}
            title="Refresh Settings"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Message Display */}
      {message && (
        <div className={`message ${messageType}`}>
          {message}
        </div>
      )}

      {/* User Profile Section */}
      <div className="settings-section">
        <div className="section-header">
          <User size={20} />
          <h2>User Profile</h2>
        </div>
        <div className="user-profile-card">
          <div className="profile-avatar">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="profile-info">
            <h3>{user?.name || 'Demo User'}</h3>
            <p>{user?.email || 'demo@example.com'}</p>
            <div className="profile-stats">
              <span>Account Type: Free</span>
              <span>Member Since: Oct 2025</span>
            </div>
          </div>
          <div className="profile-actions">
            <button className="logout-btn" onClick={onLogout}>
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Category Settings */}
      <div className="settings-section">
        <div className="section-header">
          <SettingsIcon size={20} />
          <h2>Category Management</h2>
        </div>
        
        <div className="category-manager">
          <p className="section-description">
            Manage your expense categories. These will appear in the dropdown when adding expenses.
          </p>
          
          <div className="category-tags">
            {settings.categories.map((category, index) => (
              <div key={index} className="category-tag">
                <span>{category}</span>
                <button 
                  className="remove-category"
                  onClick={() => removeCategory(category)}
                  disabled={saving}
                  title={`Remove ${category}`}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          
          <div className="add-category">
            <input
              type="text"
              placeholder="Enter new category name"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addCategory()}
              className="category-input"
              disabled={saving}
            />
            <button 
              onClick={addCategory} 
              className="add-btn"
              disabled={saving || !newCategory.trim()}
            >
              <Plus size={16} />
              Add
            </button>
          </div>
        </div>
      </div>

      {/* Settings Grid */}
      <div className="settings-grid">
        {/* Currency Settings */}
        <div className="settings-card">
          <div className="card-header">
            <DollarSign size={20} />
            <h3>Currency Settings</h3>
          </div>
          <p className="card-description">Choose your preferred currency for displaying amounts</p>
          <div className="currency-container">
            <select 
              value={`${settings.currency} (${settings.currency_symbol})`}
              onChange={(e) => {
                const [currency, symbol] = e.target.value.match(/(\w+) \((.+)\)/)?.slice(1) || ['USD', '$']
                handleCurrencyUpdate(currency, symbol)
              }}
              className="currency-select"
              disabled={saving}
            >
              <option value="USD ($)">USD ($)</option>
              <option value="EUR (€)">EUR (€)</option>
              <option value="GBP (£)">GBP (£)</option>
              <option value="CAD (C$)">CAD (C$)</option>
              <option value="INR (₹)">INR (₹)</option>
            </select>
          </div>
        </div>

        {/* Start Date Settings */}
        <div className="settings-card">
          <div className="card-header">
            <Calendar size={20} />
            <h3>Month Start Date</h3>
          </div>
          <p className="card-description">Set which day of the month your budget cycle begins</p>
          <div className="start-date-container">
            <input
              type="number"
              min="1"
              max="31"
              value={settings.start_date}
              onChange={(e) => handleStartDateUpdate(e.target.value)}
              className="start-date-input"
              disabled={saving}
            />
            <span className="input-suffix">Day of month</span>
          </div>
        </div>

        {/* Theme Settings */}
        <div className="settings-card">
          <div className="card-header">
            <Palette size={20} />
            <h3>Theme Settings</h3>
          </div>
          <p className="card-description">Choose your preferred color theme</p>
          <div className="theme-container">
            <select 
              value={settings.theme}
              onChange={(e) => handleThemeUpdate(e.target.value)}
              className="theme-select"
              disabled={saving}
            >
              <option value="System Default">System Default</option>
              <option value="Light">Light Theme</option>
              <option value="Dark">Dark Theme</option>
            </select>
          </div>
        </div>

        {/* Import/Export Data */}
        <div className="settings-card">
          <div className="card-header">
            <Upload size={20} />
            <h3>Data Management</h3>
          </div>
          <p className="card-description">Import or export your expense data</p>
          <div className="import-export-buttons">
            <button 
              onClick={exportToCSV} 
              className="export-btn"
              disabled={saving}
            >
              <Download size={16} />
              Export to CSV
            </button>
            <div className="import-notice">
              <Upload size={16} />
              <span>For CSV import and data analysis, use the dedicated "Import & Analysis" tab in the main navigation.</span>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="settings-card danger">
          <div className="card-header">
            <Trash2 size={20} />
            <h3>Danger Zone</h3>
          </div>
          <p className="card-description">⚠️ These actions cannot be undone</p>
          
          <div className="danger-actions">
            <div className="danger-section">
              <h4>Data Management</h4>
              <div className="danger-buttons">
                <button 
                  onClick={exportAllData} 
                  className="danger-btn secondary"
                  disabled={saving}
                  title="Download a backup of all your data"
                >
                  <Download size={16} />
                  Export All Data
                </button>
                <button 
                  onClick={clearAllData} 
                  className="danger-btn"
                  disabled={saving}
                  title="Delete all expenses and income data"
                >
                  <Trash2 size={16} />
                  Clear All Data
                </button>
              </div>
            </div>

            <div className="danger-section">
              <h4>Settings & Configuration</h4>
              <div className="danger-buttons">
                <button 
                  onClick={resetSettings} 
                  className="danger-btn warning"
                  disabled={saving}
                  title="Reset categories, currency, and theme to defaults"
                >
                  <RotateCcw size={16} />
                  Reset Settings
                </button>
              </div>
            </div>

            <div className="danger-section nuclear">
              <h4>🚨 Nuclear Option</h4>
              <p>This will delete EVERYTHING and reset all settings</p>
              <div className="danger-buttons">
                <button 
                  onClick={clearEverything} 
                  className="danger-btn nuclear"
                  disabled={saving}
                  title="Delete ALL data and reset ALL settings - NUCLEAR OPTION"
                >
                  <Zap size={16} />
                  Clear Everything
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* App Information */}
        <div className="settings-card info">
          <div className="card-header">
            <SettingsIcon size={20} />
            <h3>App Information</h3>
          </div>
          <div className="app-info">
            <div className="info-item">
              <span>Version:</span>
              <span>1.0.0 (Development)</span>
            </div>
            <div className="info-item">
              <span>Build:</span>
              <span>Oct 2025</span>
            </div>
            <div className="info-item">
              <span>Database:</span>
              <span>SQLite</span>
            </div>
            <div className="app-links">
              <a href="#" className="app-link">📚 Documentation</a>
              <a href="#" className="app-link">🐙 GitHub</a>
              <a href="#" className="app-link">📧 Support</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Settings