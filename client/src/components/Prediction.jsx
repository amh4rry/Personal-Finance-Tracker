import { useState, useEffect } from 'react'
import { TrendingUp, Calendar, DollarSign, AlertCircle } from 'lucide-react'

function Prediction() {
  const [predictions, setPredictions] = useState({
    nextMonth: 0,
    nextQuarter: 0,
    yearEnd: 0,
    categories: []
  })
  const [loading, setLoading] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState('month')

  useEffect(() => {
    fetchPredictions()
  }, [selectedPeriod])

  const fetchPredictions = async () => {
    try {
      setLoading(true)
      // Try to fetch from backend API
      const response = await fetch(`http://localhost:8000/api/predictions?period=${selectedPeriod}`)
      
      if (response.ok) {
        const data = await response.json()
        setPredictions(data)
      } else {
        // Set empty predictions if backend is not available
        setEmptyPredictions()
      }
    } catch (error) {
      console.error('Error fetching predictions:', error)
      // Set empty predictions on error
      setEmptyPredictions()
    } finally {
      setLoading(false)
    }
  }

  const setEmptyPredictions = () => {
    // Set empty predictions when no real data is available
    const emptyPredictions = {
      month: "No Data",
      totalAmount: 0.00,
      monthStart: 0.00,
      monthEnd: 0.00,
      yearEnd: 0.00,
      categories: []
    }
    
    setPredictions(emptyPredictions)
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const getConfidenceColor = (confidence) => {
    if (confidence >= 80) return '#10b981' // Green
    if (confidence >= 60) return '#f59e0b' // Yellow
    return '#ef4444' // Red
  }

  if (loading) {
    return (
      <div className="prediction-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Analyzing your spending patterns...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="prediction-container">
      <div className="prediction-header">
        <div className="header-title">
          <TrendingUp size={24} />
          <h2>Expense Predictions</h2>
        </div>
        <div className="period-selector">
          <button
            className={selectedPeriod === 'month' ? 'active' : ''}
            onClick={() => setSelectedPeriod('month')}
          >
            Monthly
          </button>
          <button
            className={selectedPeriod === 'quarter' ? 'active' : ''}
            onClick={() => setSelectedPeriod('quarter')}
          >
            Quarterly
          </button>
          <button
            className={selectedPeriod === 'year' ? 'active' : ''}
            onClick={() => setSelectedPeriod('year')}
          >
            Yearly
          </button>
        </div>
      </div>

      <div className="prediction-cards">
        <div className="prediction-card primary">
          <div className="card-header">
            <Calendar size={20} />
            <h3>Next Month</h3>
          </div>
          <div className="card-value">
            {formatCurrency(predictions.nextMonth)}
          </div>
          <div className="card-info">
            Based on your recent spending patterns
          </div>
        </div>

        <div className="prediction-card">
          <div className="card-header">
            <TrendingUp size={20} />
            <h3>Next Quarter</h3>
          </div>
          <div className="card-value">
            {formatCurrency(predictions.nextQuarter)}
          </div>
          <div className="card-info">
            3-month projection
          </div>
        </div>

        <div className="prediction-card">
          <div className="card-header">
            <DollarSign size={20} />
            <h3>Year End</h3>
          </div>
          <div className="card-value">
            {formatCurrency(predictions.yearEnd)}
          </div>
          <div className="card-info">
            Annual spending estimate
          </div>
        </div>
      </div>

      <div className="category-predictions">
        <h3>Category Breakdown</h3>
        <div className="category-list">
          {predictions.categories.map((category, index) => (
            <div key={index} className="category-item">
              <div className="category-info">
                <span className="category-name">{category.name}</span>
                <span className="category-amount">{formatCurrency(category.predicted)}</span>
              </div>
              <div className="confidence-meter">
                <div className="confidence-label">
                  Confidence: {category.confidence}%
                </div>
                <div className="confidence-bar">
                  <div
                    className="confidence-fill"
                    style={{
                      width: `${category.confidence}%`,
                      backgroundColor: getConfidenceColor(category.confidence)
                    }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="prediction-disclaimer">
        <AlertCircle size={16} />
        <p>
          Predictions are based on historical data and may not reflect future changes in spending habits or external factors.
        </p>
      </div>
    </div>
  )
}

export default Prediction