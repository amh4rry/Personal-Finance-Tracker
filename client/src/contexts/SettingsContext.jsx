import { createContext, useContext, useState, useEffect } from 'react'

const SettingsContext = createContext()

export const useSettings = () => {
  const context = useContext(SettingsContext)
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider')
  }
  return context
}

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState({
    categories: ['Food', 'Groceries', 'Utilities', 'Shopping', 'Travel', 'Healthcare', 'Subscriptions'],
    currency: 'USD',
    currency_symbol: '$',
    theme: 'System Default',
    start_date: 1
  })
  const [loading, setLoading] = useState(true)

  const API_BASE = 'http://localhost:8000'

  const fetchSettings = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_BASE}/settings`)
      if (response.ok) {
        const data = await response.json()
        setSettings(data)
      }
    } catch (error) {
      console.error('Error fetching settings:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateCategories = async (newCategories) => {
    setSettings(prev => ({ ...prev, categories: newCategories }))
  }

  const updateCurrency = async (currency, symbol) => {
    try {
      const response = await fetch(`${API_BASE}/settings/currency`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ currency, symbol })
      })
      
      if (response.ok) {
        setSettings(prev => ({ ...prev, currency, currency_symbol: symbol }))
        return true
      }
    } catch (error) {
      console.error('Error updating currency:', error)
    }
    return false
  }

  const updateTheme = async (theme) => {
    try {
      const response = await fetch(`${API_BASE}/settings/theme`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ theme })
      })
      
      if (response.ok) {
        setSettings(prev => ({ ...prev, theme }))
        return true
      }
    } catch (error) {
      console.error('Error updating theme:', error)
    }
    return false
  }

  const updateStartDate = async (startDate) => {
    try {
      const response = await fetch(`${API_BASE}/settings/start-date`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(parseInt(startDate))
      })
      
      if (response.ok) {
        setSettings(prev => ({ ...prev, start_date: parseInt(startDate) }))
        return true
      }
    } catch (error) {
      console.error('Error updating start date:', error)
    }
    return false
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const value = {
    settings,
    loading,
    fetchSettings,
    updateCategories,
    updateCurrency,
    updateTheme,
    updateStartDate,
    // Convenience getters
    categories: settings.categories,
    currency: settings.currency,
    currencySymbol: settings.currency_symbol,
    theme: settings.theme,
    startDate: settings.start_date
  }

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  )
}