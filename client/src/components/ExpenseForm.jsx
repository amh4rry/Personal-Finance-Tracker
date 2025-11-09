import { useState } from 'react'
import { ArrowLeft, Calendar, DollarSign } from 'lucide-react'
import { useSettings } from '../contexts/SettingsContext'

const ExpenseForm = ({ onBack, onSubmit }) => {
  const { categories, currencySymbol } = useSettings()
  const [formData, setFormData] = useState({
    amount: '',
    category: categories[0] || 'Food',
    description: '',
    date: new Date().toISOString().split('T')[0],
    tags: ''
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const API_BASE = 'http://localhost:8000'

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      setError('Please enter a valid amount')
      return
    }
    
    if (!formData.description.trim()) {
      setError('Please enter a description')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`${API_BASE}/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: parseFloat(formData.amount),
          category: formData.category,
          description: formData.description.trim(),
          date: formData.date
        })
      })

      if (response.ok) {
        const result = await response.json()
        console.log('Expense created:', result)
        
        // Call onSubmit callback if provided
        if (onSubmit) {
          onSubmit(result)
        }
        
        // Reset form
        setFormData({
          amount: '',
          category: 'Food',
          description: '',
          date: new Date().toISOString().split('T')[0],
          tags: ''
        })
        
        // Navigate back
        onBack()
      } else {
        const errorData = await response.json()
        setError(errorData.detail || 'Failed to create expense')
      }
    } catch (error) {
      console.error('Error creating expense:', error)
      setError('Network error. Please check if the server is running.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    // Reset form data
    setFormData({
      amount: '',
      category: 'Food',
      description: '',
      date: new Date().toISOString().split('T')[0],
      tags: ''
    })
    setError(null)
    onBack()
  }

  return (
    <div className="expense-form">
      {/* Header */}
      <div className="form-header">
        <button className="back-btn" onClick={handleCancel}>
          <ArrowLeft size={20} />
          <span>Back to Dashboard</span>
        </button>
        <h1 className="form-title">Add New Expense</h1>
      </div>

      {/* Form */}
      <div className="form-container">
        <form onSubmit={handleSubmit} className="expense-form-content">
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {/* Amount Field */}
          <div className="form-group">
            <label htmlFor="amount" className="form-label">
              Amount *
            </label>
            <div className="amount-input">
              <span className="currency-symbol">{currencySymbol}</span>
              <input
                type="number"
                id="amount"
                name="amount"
                value={formData.amount}
                onChange={handleInputChange}
                placeholder="0.00"
                step="0.01"
                min="0"
                className="form-input"
                required
              />
            </div>
          </div>

          {/* Category Field */}
          <div className="form-group">
            <label htmlFor="category" className="form-label">
              Category *
            </label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleInputChange}
              className="form-select"
              required
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {/* Description Field */}
          <div className="form-group">
            <label htmlFor="description" className="form-label">
              Description *
            </label>
            <input
              type="text"
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Enter expense description"
              className="form-input"
              required
            />
          </div>

          {/* Date Field */}
          <div className="form-group">
            <label htmlFor="date" className="form-label">
              <Calendar size={16} />
              Date *
            </label>
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              className="form-input"
              required
            />
          </div>

          {/* Tags Field (Optional) */}
          <div className="form-group">
            <label htmlFor="tags" className="form-label">
              Tags (Optional)
            </label>
            <input
              type="text"
              id="tags"
              name="tags"
              value={formData.tags}
              onChange={handleInputChange}
              placeholder="Add tags separated by commas"
              className="form-input"
            />
          </div>

          {/* Form Actions */}
          <div className="form-actions">
            <button
              type="button"
              onClick={handleCancel}
              className="btn btn-secondary"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Adding...' : 'Add Expense'}
            </button>
          </div>
        </form>

        {/* Quick Amount Buttons */}
        <div className="quick-amounts">
          <h3>Quick Amounts</h3>
          <div className="quick-amount-buttons">
            {[5, 10, 20, 50, 100].map(amount => (
              <button
                key={amount}
                type="button"
                className="quick-amount-btn"
                onClick={() => setFormData(prev => ({ ...prev, amount: amount.toString() }))}
              >
                {currencySymbol}{amount}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ExpenseForm