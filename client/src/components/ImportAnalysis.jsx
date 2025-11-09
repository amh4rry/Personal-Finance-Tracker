import { useState, useEffect } from 'react'
import { Upload, FileText, BarChart3, TrendingUp, Calendar, DollarSign, AlertCircle, CheckCircle, X } from 'lucide-react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts'
import { useSettings } from '../contexts/SettingsContext'

const ImportAnalysis = ({ user }) => {
  const { currencySymbol = '$' } = useSettings()
  const [importData, setImportData] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  const API_BASE = 'http://localhost:8000'

  const categoryColors = {
    'Food': '#22d3ee',
    'Groceries': '#a855f7',
    'Transport': '#ef4444',
    'Entertainment': '#f97316',
    'Healthcare': '#10b981',
    'Utilities': '#3b82f6',
    'Shopping': '#ec4899',
    'Travel': '#8b5cf6',
    'Subscriptions': '#f59e0b',
    'Other': '#6b7280'
  }

  const getColorForCategory = (category) => {
    return categoryColors[category] || categoryColors['Other']
  }

  useEffect(() => {
    if (user) {
      fetchAnalytics()
    }
  }, [user])

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`${API_BASE}/import/analytics`, {
        headers: {
          'user-id': user.id
        }
      })

      if (response.ok) {
        const data = await response.json()
        setAnalytics(data)
      } else {
        console.error('Failed to fetch analytics')
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    if (!file.name.endsWith('.csv')) {
      setUploadResult({
        success: false,
        message: 'Please select a CSV file'
      })
      return
    }

    setUploading(true)
    setUploadResult(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch(`${API_BASE}/import`, {
        method: 'POST',
        headers: {
          'user-id': user.id
        },
        body: formData
      })

      const data = await response.json()

      if (response.ok) {
        setUploadResult({
          success: true,
          message: data.message,
          details: {
            imported: data.imported_count,
            skipped: data.skipped_count,
            errors: data.errors || []
          }
        })
        // Refresh analytics after successful import
        await fetchAnalytics()
      } else {
        setUploadResult({
          success: false,
          message: data.detail || 'Import failed'
        })
      }
    } catch (error) {
      setUploadResult({
        success: false,
        message: 'Failed to upload file. Please try again.'
      })
    } finally {
      setUploading(false)
      // Clear the file input
      event.target.value = ''
    }
  }

  const dismissResult = () => {
    setUploadResult(null)
  }

  if (loading) {
    return (
      <div className="import-analysis">
        <div className="loading">Loading import analytics...</div>
      </div>
    )
  }

  return (
    <div className="import-analysis">
      {/* Header */}
      <div className="import-header">
        <h1>Import & Analysis</h1>
        <p>Import your financial data from CSV files and analyze your spending patterns</p>
      </div>

      {/* Upload Section */}
      <div className="upload-section">
        <div className="upload-card">
          <div className="upload-icon">
            <Upload size={48} />
          </div>
          <h3>Import CSV File</h3>
          <p>Upload your expense data in CSV format. Expected columns: date, category, amount, description</p>
          
          <div className="file-upload">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              disabled={uploading}
              id="csv-upload"
              className="file-input"
            />
            <label htmlFor="csv-upload" className={`upload-button ${uploading ? 'uploading' : ''}`}>
              {uploading ? (
                <>
                  <div className="spinner-small"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <FileText size={20} />
                  Choose CSV File
                </>
              )}
            </label>
          </div>

          {/* CSV Format Help */}
          <div className="format-help">
            <h4>Expected CSV Format:</h4>
            <code>
              date,category,amount,description<br/>
              2024-10-01,Food,25.50,Lunch at restaurant<br/>
              2024-10-02,Transport,15.00,Bus fare
            </code>
          </div>
        </div>

        {/* Upload Result */}
        {uploadResult && (
          <div className={`upload-result ${uploadResult.success ? 'success' : 'error'}`}>
            <div className="result-header">
              {uploadResult.success ? <CheckCircle size={24} /> : <AlertCircle size={24} />}
              <span>{uploadResult.message}</span>
              <button onClick={dismissResult} className="dismiss-btn">
                <X size={16} />
              </button>
            </div>
            
            {uploadResult.success && uploadResult.details && (
              <div className="result-details">
                <p>✅ Imported: {uploadResult.details.imported} records</p>
                {uploadResult.details.skipped > 0 && (
                  <p>⚠️ Skipped: {uploadResult.details.skipped} records</p>
                )}
                {uploadResult.details.errors.length > 0 && (
                  <div className="errors">
                    <p>Errors encountered:</p>
                    <ul>
                      {uploadResult.details.errors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Analytics Section */}
      {analytics && analytics.total_records > 0 ? (
        <div className="analytics-section">
          {/* Summary Cards */}
          <div className="summary-cards">
            <div className="summary-card">
              <div className="card-icon">
                <FileText size={24} />
              </div>
              <div className="card-content">
                <h3>Total Records</h3>
                <div className="card-value">{analytics.total_records}</div>
              </div>
            </div>

            <div className="summary-card">
              <div className="card-icon">
                <DollarSign size={24} />
              </div>
              <div className="card-content">
                <h3>Total Amount</h3>
                <div className="card-value">{currencySymbol}{analytics.total_amount?.toFixed(2)}</div>
              </div>
            </div>

            <div className="summary-card">
              <div className="card-icon">
                <Calendar size={24} />
              </div>
              <div className="card-content">
                <h3>Date Range</h3>
                <div className="card-value small">
                  {analytics.date_range?.start} to {analytics.date_range?.end}
                </div>
              </div>
            </div>

            <div className="summary-card">
              <div className="card-icon">
                <BarChart3 size={24} />
              </div>
              <div className="card-content">
                <h3>Categories</h3>
                <div className="card-value">{analytics.categories?.length || 0}</div>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="charts-section">
            {/* Category Breakdown */}
            <div className="chart-card">
              <h3>Category Breakdown</h3>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={analytics.categories}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={({category, percent}) => `${category} ${(percent * 100).toFixed(0)}%`}
                    >
                      {analytics.categories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getColorForCategory(entry.category)} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${currencySymbol}${value.toFixed(2)}`, 'Amount']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Trend */}
            <div className="chart-card">
              <h3>Monthly Spending Trend</h3>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics.monthly_breakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="month" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip formatter={(value) => [`${currencySymbol}${value.toFixed(2)}`, 'Amount']} />
                    <Line type="monotone" dataKey="amount" stroke="#22d3ee" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Top Categories */}
          <div className="top-categories">
            <h3>Top Categories</h3>
            <div className="categories-list">
              {analytics.top_categories.map((category, index) => (
                <div key={category.category} className="category-item">
                  <div className="category-info">
                    <div 
                      className="category-color" 
                      style={{ backgroundColor: getColorForCategory(category.category) }}
                    ></div>
                    <span className="category-name">{category.category}</span>
                  </div>
                  <div className="category-stats">
                    <span className="category-amount">{currencySymbol}{category.amount.toFixed(2)}</span>
                    <span className="category-count">({category.count} transactions)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Imports */}
          <div className="recent-imports">
            <h3>Recent Transactions</h3>
            <div className="transactions-list">
              {analytics.recent_imports.map((transaction, index) => (
                <div key={index} className="transaction-item">
                  <div className="transaction-date">{transaction.date}</div>
                  <div className="transaction-category">{transaction.category}</div>
                  <div className="transaction-description">{transaction.description}</div>
                  <div className="transaction-amount">{currencySymbol}{transaction.amount.toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="no-data">
          <div className="no-data-icon">
            <BarChart3 size={64} />
          </div>
          <h3>No Data Available</h3>
          <p>Import your first CSV file to see analytics and insights about your spending patterns.</p>
        </div>
      )}
    </div>
  )
}

export default ImportAnalysis