const API_BASE = 'http://localhost:8000'

export const api = {
  // Dashboard endpoints
  async getDashboardSummary(month, year) {
    const response = await fetch(`${API_BASE}/dashboard/summary?month=${month}&year=${year}`)
    return response.json()
  },

  async getChartData(month, year) {
    const response = await fetch(`${API_BASE}/dashboard/chart-data?month=${month}&year=${year}`)
    return response.json()
  },

  // Expense endpoints
  async getExpenses(filters = {}) {
    const params = new URLSearchParams()
    if (filters.category) params.append('category', filters.category)
    if (filters.month) params.append('month', filters.month)
    if (filters.year) params.append('year', filters.year)
    
    const response = await fetch(`${API_BASE}/expenses?${params}`)
    return response.json()
  },

  async addExpense(expenseData) {
    const response = await fetch(`${API_BASE}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expenseData)
    })
    return response.json()
  },

  async deleteExpense(expenseId) {
    const response = await fetch(`${API_BASE}/expenses/${expenseId}`, {
      method: 'DELETE'
    })
    return response.json()
  },

  // Transactions endpoints
  async getTransactions(filters = {}) {
    const params = new URLSearchParams()
    if (filters.month) params.append('month', filters.month)
    if (filters.year) params.append('year', filters.year)
    if (filters.category) params.append('category', filters.category)
    if (filters.show_all) params.append('show_all', 'true')
    
    const response = await fetch(`${API_BASE}/transactions?${params}`)
    return response.json()
  },

  // Settings endpoints
  async getSettings() {
    const response = await fetch(`${API_BASE}/settings`)
    return response.json()
  },

  async addCategory(categoryName) {
    const response = await fetch(`${API_BASE}/settings/categories/add?category_name=${encodeURIComponent(categoryName)}`, {
      method: 'POST'
    })
    return response.json()
  },

  async removeCategory(categoryName) {
    const response = await fetch(`${API_BASE}/settings/categories/${encodeURIComponent(categoryName)}`, {
      method: 'DELETE'
    })
    return response.json()
  },

  async updateCurrency(currency, symbol) {
    const response = await fetch(`${API_BASE}/settings/currency`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currency, symbol })
    })
    return response.json()
  },

  // Sample data endpoints
  async createSampleData() {
    const response = await fetch(`${API_BASE}/sample-data`, { method: 'POST' })
    return response.json()
  },

  async createSampleTransactions() {
    const response = await fetch(`${API_BASE}/sample-transactions`, { method: 'POST' })
    return response.json()
  },

  // Export endpoints
  async exportToCSV() {
    const response = await fetch(`${API_BASE}/export/csv`)
    return response.blob()
  },

  async importFromCSV(file) {
    const formData = new FormData()
    formData.append('file', file)
    
    const response = await fetch(`${API_BASE}/import/csv`, {
      method: 'POST',
      body: formData
    })
    return response.json()
  }
}