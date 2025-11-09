import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Edit, Trash2, Plus, RefreshCw, Filter, Download, Search, Check, X, Calendar } from 'lucide-react'
import { useSettings } from '../contexts/SettingsContext'

// Editable Transaction Row Component
const EditableTransactionRow = ({ transaction, isEditing, onEdit, onSave, onCancel, onDelete, categories, currencySymbol }) => {
  const [editData, setEditData] = useState({
    name: transaction.name,
    category: transaction.category,
    amount: Math.abs(transaction.amount).toString(),
    date: transaction.date
  })

  const handleSave = () => {
    if (editData.name && editData.amount && parseFloat(editData.amount) > 0) {
      onSave(editData)
    }
  }

  const handleCancel = () => {
    setEditData({
      name: transaction.name,
      category: transaction.category,
      amount: Math.abs(transaction.amount).toString(),
      date: transaction.date
    })
    onCancel()
  }

  if (isEditing) {
    return (
      <div className="table-row editing">
        <div className="cell">
          <input
            type="text"
            value={editData.name}
            onChange={(e) => setEditData(prev => ({ ...prev, name: e.target.value }))}
            className="edit-input"
          />
        </div>
        <div className="cell">
          <select
            value={editData.category}
            onChange={(e) => setEditData(prev => ({ ...prev, category: e.target.value }))}
            className="edit-select"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <div className="cell">
          <input
            type="number"
            step="0.01"
            value={editData.amount}
            onChange={(e) => setEditData(prev => ({ ...prev, amount: e.target.value }))}
            className="edit-input amount"
          />
        </div>
        <div className="cell">
          <input
            type="date"
            value={editData.date}
            onChange={(e) => setEditData(prev => ({ ...prev, date: e.target.value }))}
            className="edit-input date"
          />
        </div>
        <div className="cell actions">
          <button className="action-btn save" onClick={handleSave} title="Save">
            <Check size={14} />
          </button>
          <button className="action-btn cancel" onClick={handleCancel} title="Cancel">
            <X size={14} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="table-row">
      <div className="cell">{transaction.name}</div>
      <div className="cell">{transaction.category}</div>
      <div className="cell amount">{currencySymbol}{Math.abs(transaction.amount).toFixed(2)}</div>
      <div className="cell">{transaction.formatted_date}</div>
      <div className="cell actions">
        <button className="action-btn edit" onClick={onEdit} title="Edit">
          <Edit size={14} />
        </button>
        <button className="action-btn delete" onClick={onDelete} title="Delete">
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  )
}

const Transactions = () => {
  const { categories, currencySymbol } = useSettings()
  const [currentDate, setCurrentDate] = useState(new Date(2025, 9)) // October 2025 (current month)
  const [transactions, setTransactions] = useState([])
  const [showAll, setShowAll] = useState(false)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState('All')
  const [editingId, setEditingId] = useState(null)
  const [newTransaction, setNewTransaction] = useState({
    name: '',
    category: categories[0] || 'Food',
    tags: '',
    amount: '',
    date: new Date().toISOString().split('T')[0] // Today's date
  })
  const [showDatePicker, setShowDatePicker] = useState(false)

  const API_BASE = 'http://localhost:8000'

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const allCategories = ['All', ...categories]

  useEffect(() => {
    fetchTransactions()
  }, [currentDate, showAll])

  // Add keyboard support for date picker
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && showDatePicker) {
        setShowDatePicker(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [showDatePicker])

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      const month = currentDate.getMonth() + 1
      const year = currentDate.getFullYear()
      
      const url = showAll 
        ? `${API_BASE}/transactions?show_all=true`
        : `${API_BASE}/transactions?month=${month}&year=${year}`
      
      const response = await fetch(url)
      if (response.ok) {
        const data = await response.json()
        setTransactions(data)
      } else {
        // Set empty data if API is not available
        setTransactions([])
      }
    } catch (error) {
      console.error('Error fetching transactions:', error)
      setTransactions([])
    } finally {
      setLoading(false)
    }
  }

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate)
    newDate.setMonth(newDate.getMonth() + direction)
    setCurrentDate(newDate)
  }

  const generateCalendarYears = () => {
    const currentYear = new Date().getFullYear()
    const years = []
    for (let year = currentYear - 5; year <= currentYear + 1; year++) {
      years.push(year)
    }
    return years
  }

  const handleDateSelect = (year, month) => {
    setCurrentDate(new Date(year, month))
    setShowDatePicker(false)
    setShowAll(false) // Disable show all when selecting specific date
  }

  const addTransaction = async () => {
    try {
      const response = await fetch(`${API_BASE}/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: Math.abs(parseFloat(newTransaction.amount)),
          category: newTransaction.category,
          description: newTransaction.name || 'unnamed',
          date: newTransaction.date
        })
      })

      if (response.ok) {
        setNewTransaction({
          name: '',
          category: 'Food',
          tags: '',
          amount: '',
          date: '2025-07-20'
        })
        fetchTransactions() // Refresh the list
      }
    } catch (error) {
      console.error('Error adding transaction:', error)
    }
  }

  const deleteTransaction = async (transactionId) => {
    if (!confirm('Are you sure you want to delete this transaction?')) {
      return
    }

    try {
      const response = await fetch(`${API_BASE}/expenses/${transactionId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        fetchTransactions() // Refresh the list
      }
    } catch (error) {
      console.error('Error deleting transaction:', error)
      // Fallback: remove locally
      setTransactions(prev => prev.filter(t => t.id !== transactionId))
    }
  }

  const editTransaction = async (transactionId, updatedData) => {
    try {
      const response = await fetch(`${API_BASE}/expenses/${transactionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: parseFloat(updatedData.amount),
          category: updatedData.category,
          description: updatedData.name,
          date: updatedData.date
        })
      })

      if (response.ok) {
        setEditingId(null)
        fetchTransactions() // Refresh the list
      }
    } catch (error) {
      console.error('Error updating transaction:', error)
    }
  }

  const exportTransactions = () => {
    const csvContent = [
      ['Name', 'Category', 'Amount', 'Date'],
      ...transactions.map(t => [t.name, t.category, t.amount, t.date])
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `transactions_${currentDate.getFullYear()}_${currentDate.getMonth() + 1}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = transaction.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.category.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = filterCategory === 'All' || transaction.category === filterCategory
    return matchesSearch && matchesCategory
  })

  // Removed createSampleTransactions function - no longer needed

  if (loading) {
    return <div className="transactions loading">Loading transactions...</div>
  }

  return (
    <div className="transactions">
      {/* Header with Month Navigation */}
      <div className="transactions-header">
        <div className="month-navigation">
          <button className="month-nav-btn" onClick={() => navigateMonth(-1)} title="Previous Month">
            <ChevronLeft size={20} />
          </button>
          <div className="month-title-container">
            <h1 className="month-title">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h1>
            <button 
              className="calendar-picker-btn" 
              onClick={() => setShowDatePicker(!showDatePicker)}
              title="Select Month & Year"
            >
              <Calendar size={16} />
            </button>
          </div>
          <button className="month-nav-btn" onClick={() => navigateMonth(1)} title="Next Month">
            <ChevronRight size={20} />
          </button>
          
          {/* Date Picker Modal */}
          {showDatePicker && (
            <div 
              className="date-picker-modal"
              onClick={(e) => {
                if (e.target.className === 'date-picker-modal') {
                  setShowDatePicker(false)
                }
              }}
            >
              <div className="date-picker-content">
                <div className="date-picker-header">
                  <h3>Select Month & Year</h3>
                  <div className="header-buttons">
                    <button 
                      className="today-btn"
                      onClick={() => {
                        const today = new Date()
                        handleDateSelect(today.getFullYear(), today.getMonth())
                      }}
                    >
                      Today
                    </button>
                    <button 
                      className="close-picker-btn" 
                      onClick={() => setShowDatePicker(false)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
                
                <div className="date-picker-grid">
                  {generateCalendarYears().map(year => (
                    <div key={year} className="year-section">
                      <h4 className="year-header">{year}</h4>
                      <div className="months-grid">
                        {monthNames.map((monthName, monthIndex) => (
                          <button
                            key={`${year}-${monthIndex}`}
                            className={`month-btn ${
                              currentDate.getFullYear() === year && 
                              currentDate.getMonth() === monthIndex 
                                ? 'active' : ''
                            }`}
                            onClick={() => handleDateSelect(year, monthIndex)}
                          >
                            {monthName.slice(0, 3)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        
        <div className="header-controls">
          <div className="show-all-toggle">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={showAll}
                onChange={(e) => setShowAll(e.target.checked)}
              />
              <span className="toggle-text">Show All</span>
            </label>
          </div>
          
          <button 
            className="control-btn" 
            onClick={fetchTransactions} 
            title="Refresh Transactions"
          >
            <RefreshCw size={16} />
          </button>
          
          <button 
            className="control-btn" 
            onClick={exportTransactions} 
            title="Export to CSV"
          >
            <Download size={16} />
          </button>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="search-filter-controls">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        
        <div className="filter-box">
          <Filter size={16} />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="filter-select"
          >
            {allCategories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="transactions-summary">
        <div className="summary-card">
          <div className="summary-label">Total Transactions</div>
          <div className="summary-value">{filteredTransactions.length}</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Total Amount</div>
          <div className="summary-value">
            {currencySymbol}{filteredTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0).toFixed(2)}
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Average</div>
          <div className="summary-value">
            {currencySymbol}{filteredTransactions.length > 0 
              ? (filteredTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0) / filteredTransactions.length).toFixed(2)
              : '0.00'
            }
          </div>
        </div>
      </div>

      {/* Add Transaction Form */}
      <div className="add-transaction-form">
        <div className="form-row">
          <input
            type="text"
            placeholder="-"
            value={newTransaction.name}
            onChange={(e) => setNewTransaction(prev => ({ ...prev, name: e.target.value }))}
            className="name-input"
          />
          <select
            value={newTransaction.category}
            onChange={(e) => setNewTransaction(prev => ({ ...prev, category: e.target.value }))}
            className="category-select"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="(optional)"
            value={newTransaction.tags}
            onChange={(e) => setNewTransaction(prev => ({ ...prev, tags: e.target.value }))}
            className="tags-input"
          />
          <input
            type="number"
            step="0.01"
            value={newTransaction.amount}
            onChange={(e) => setNewTransaction(prev => ({ ...prev, amount: e.target.value }))}
            className="amount-input"
          />
          <input
            type="date"
            value={newTransaction.date}
            onChange={(e) => setNewTransaction(prev => ({ ...prev, date: e.target.value }))}
            className="date-input"
          />
          <label className="report-gain-label">
            <input type="checkbox" />
            <span>Report Gain</span>
          </label>
          <button onClick={addTransaction} className="add-expense-btn">
            Add Expense
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="transactions-table">
        <div className="table-header">
          <div className="header-cell">Name</div>
          <div className="header-cell">Category</div>
          <div className="header-cell">Amount</div>
          <div className="header-cell">Date</div>
          <div className="header-cell">Actions</div>
        </div>

        <div className="table-body">
          {filteredTransactions.length === 0 ? (
            <div className="no-transactions">
              {transactions.length === 0 ? (
                <p>No transactions found. Start by adding your first expense using the form above.</p>
              ) : (
                <p>No transactions match your search criteria. Try adjusting your search or filter.</p>
              )}
            </div>
          ) : (
            filteredTransactions.map((transaction) => (
              <EditableTransactionRow
                key={transaction.id}
                transaction={transaction}
                isEditing={editingId === transaction.id}
                onEdit={() => setEditingId(transaction.id)}
                onSave={(updatedData) => editTransaction(transaction.id, updatedData)}
                onCancel={() => setEditingId(null)}
                onDelete={() => deleteTransaction(transaction.id)}
                categories={categories}
                currencySymbol={currencySymbol}
              />
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default Transactions