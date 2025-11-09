import { useState, useEffect } from 'react'
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  AreaChart,
  Area,
  RadialBarChart,
  RadialBar
} from 'recharts'
import { ChevronLeft, ChevronRight, Plus, TrendingUp, BarChart3, PieChart as PieChartIcon, Activity } from 'lucide-react'
import { useSettings } from '../contexts/SettingsContext'

const Dashboard = ({ onAddExpense, user }) => {
  const { currencySymbol = '$' } = useSettings()
  const [currentDate, setCurrentDate] = useState(new Date(2025, 9)) // October 2025
  // Initialize dashboardData with proper structure to prevent undefined access
  const [dashboardData, setDashboardData] = useState({
    totalExpenses: 0,
    thisMonth: 0,
    thisWeek: 0,
    todayExpenses: 0,
    total_expenses: 0,
    total_income: 0,
    balance: 0,
    expenses_by_category: []
  })
  const [chartData, setChartData] = useState([])
  const [trendData, setTrendData] = useState([])
  const [dailySpending, setDailySpending] = useState([])
  const [monthlyComparison, setMonthlyComparison] = useState([])
  const [topCategories, setTopCategories] = useState([])
  const [activeChartType, setActiveChartType] = useState('pie')
  const [loading, setLoading] = useState(true)

  const API_BASE = 'http://localhost:8000'

  // Category colors matching the interface
  const categoryColors = {
    'Groceries': '#22d3ee',
    'Food': '#f87171',
    'Utilities': '#95989cff',
    'Shopping': '#facc15',
    'Travel': '#f97316',
    'Healthcare': '#22c55e',
    'Subscriptions': '#a855f7'
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  useEffect(() => {
    fetchDashboardData()
  }, [currentDate])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const month = currentDate.getMonth() + 1
      const year = currentDate.getFullYear()
      
      console.log('Fetching dashboard data for:', { month, year })
      
      // Fetch dashboard summary
      const summaryResponse = await fetch(`${API_BASE}/dashboard/summary?month=${month}&year=${year}`)
      console.log('Summary response status:', summaryResponse.status)
      
      if (!summaryResponse.ok) {
        throw new Error(`Summary API error: ${summaryResponse.status}`)
      }
      
      const summaryData = await summaryResponse.json()
      console.log('Summary data received:', summaryData)
      
      // Fetch chart data
      const chartResponse = await fetch(`${API_BASE}/dashboard/chart-data?month=${month}&year=${year}`)
      console.log('Chart response status:', chartResponse.status)
      
      if (!chartResponse.ok) {
        throw new Error(`Chart API error: ${chartResponse.status}`)
      }
      
      const chartDataResponse = await chartResponse.json()
      console.log('Chart data received:', chartDataResponse)
      
      // Safely set all state with proper fallbacks
      setDashboardData(summaryData)
      setChartData(Array.isArray(chartDataResponse.pie_chart) ? chartDataResponse.pie_chart : [])
      setTrendData(Array.isArray(chartDataResponse.trend_data) ? chartDataResponse.trend_data : [])
      setDailySpending(Array.isArray(chartDataResponse.trend_data) ? chartDataResponse.trend_data : [])
      setMonthlyComparison(Array.isArray(chartDataResponse.monthly_comparison) ? chartDataResponse.monthly_comparison : [])
      setTopCategories(Array.isArray(chartDataResponse.top_categories) ? chartDataResponse.top_categories : [])
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      console.log('Falling back to sample data')
      // Create sample data if API is not available
      setSampleData()
    } finally {
      setLoading(false)
    }
  }

  const setSampleData = () => {
    // Set empty data when API is not available
    const emptySummary = {
      total_income: 0.00,
      total_expenses: 0.00,
      balance: 0.00,
      month: monthNames[currentDate.getMonth()],
      year: currentDate.getFullYear(),
      expenses_by_category: []
    }
    
    // Empty chart data
    const emptyChart = []
    
    // Empty trend data (last 6 months with zeros)
    const emptyTrend = [
      { month: 'Sep', expenses: 0, income: 0, savings: 0 },
      { month: 'Oct', expenses: 0, income: 0, savings: 0 },
      { month: 'Nov', expenses: 0, income: 0, savings: 0 },
      { month: 'Dec', expenses: 0, income: 0, savings: 0 },
      { month: 'Jan', expenses: 0, income: 0, savings: 0 },
      { month: 'Feb', expenses: 0, income: 0, savings: 0 }
    ]
    
    // Empty daily spending data
    const emptyDaily = []
    
    // Empty monthly comparison data
    const emptyMonthly = []
    
    // Empty top categories
    const emptyTopCategories = []
    
    setDashboardData(emptySummary)
    setChartData(emptyChart)
    setTrendData(emptyTrend)
    setDailySpending(emptyDaily)
    setMonthlyComparison(emptyMonthly)
    setTopCategories(emptyTopCategories)
  }

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate)
    newDate.setMonth(newDate.getMonth() + direction)
    setCurrentDate(newDate)
  }

  const handleAddExpense = () => {
    // Navigate to expense form
    if (onAddExpense) {
      onAddExpense()
    }
  }

  if (loading) {
    return (
      <div className="dashboard">
        <div className="loading">Loading...</div>
      </div>
    )
  }

  if (!dashboardData) {
    return (
      <div className="dashboard">
        <div className="error">Failed to load dashboard data</div>
      </div>
    )
  }

  return (
    <div className="dashboard">
      {/* Header with Month Navigation */}
      <div className="dashboard-header">
        <div className="month-navigation">
          <button className="month-nav-btn" onClick={() => navigateMonth(-1)}>
            <ChevronLeft size={20} />
          </button>
          <h1 className="month-title">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h1>
          <button className="month-nav-btn" onClick={() => navigateMonth(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
        <button className="add-expense-btn" onClick={handleAddExpense}>
          <Plus size={16} style={{ marginRight: '0.5rem' }} />
          Add Expense
        </button>
      </div>

      {/* Main Dashboard Content */}
      <div className="dashboard-content">
        {/* Current Balance Section */}
        <div className="current-balance-section">
          <div className="balance-hero">
            <div className="balance-info">
              <h2>Current Balance</h2>
              <div className={`balance-amount-large ${(dashboardData?.balance || 0) < 0 ? 'negative' : 'positive'}`}>
                {(dashboardData?.balance || 0) < 0 ? '-' : ''}{currencySymbol}{Math.abs(dashboardData?.balance || 0).toFixed(2)}
              </div>
              <div className="balance-breakdown">
                <div className="breakdown-item income">
                  <span className="label">Income</span>
                  <span className="value">{currencySymbol}{(dashboardData?.total_income || 0).toFixed(2)}</span>
                </div>
                <div className="breakdown-item expenses">
                  <span className="label">Expenses</span>
                  <span className="value">{currencySymbol}{(dashboardData?.total_expenses || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>
            <div className="balance-status">
              {(dashboardData?.balance || 0) >= 0 ? (
                <div className="status-good">
                  <div className="status-icon">✓</div>
                  <div className="status-text">In the green</div>
                </div>
              ) : (
                <div className="status-warning">
                  <div className="status-icon">⚠</div>
                  <div className="status-text">Over budget</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Chart Controls */}
        <div className="chart-controls">
          <button 
            className={`chart-btn ${activeChartType === 'pie' ? 'active' : ''}`}
            onClick={() => setActiveChartType('pie')}
          >
            <PieChartIcon size={16} />
            Pie Chart
          </button>
          <button 
            className={`chart-btn ${activeChartType === 'bar' ? 'active' : ''}`}
            onClick={() => setActiveChartType('bar')}
          >
            <BarChart3 size={16} />
            Bar Chart
          </button>
          <button 
            className={`chart-btn ${activeChartType === 'line' ? 'active' : ''}`}
            onClick={() => setActiveChartType('line')}
          >
            <TrendingUp size={16} />
            Trend
          </button>
          <button 
            className={`chart-btn ${activeChartType === 'area' ? 'active' : ''}`}
            onClick={() => setActiveChartType('area')}
          >
            <Activity size={16} />
            Area
          </button>
        </div>

        {/* Dynamic Chart Section */}
        <div className="chart-section">
          <div className="chart-container">
            {activeChartType === 'pie' && chartData && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={160}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.color || categoryColors[entry.name] || '#64748b'} 
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${currencySymbol}${value.toFixed(2)}`, 'Amount']} />
                </PieChart>
              </ResponsiveContainer>
            ) : activeChartType === 'pie' && (
              <div className="no-data-message">No expense data available for this period</div>
            )}

            {activeChartType === 'bar' && chartData && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="name" stroke="#cbd5e1" />
                  <YAxis stroke="#cbd5e1" />
                  <Tooltip 
                    formatter={(value) => [`${currencySymbol}${value.toFixed(2)}`, 'Amount']}
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #475569',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.color || categoryColors[entry.name] || '#64748b'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : activeChartType === 'bar' && (
              <div className="no-data-message">No expense data available for this period</div>
            )}

            {activeChartType === 'line' && (
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={trendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="month" stroke="#cbd5e1" />
                  <YAxis stroke="#cbd5e1" />
                  <Tooltip 
                    formatter={(value, name) => [`${currencySymbol}${value.toFixed(2)}`, name]}
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #475569',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="expenses" 
                    stroke="#f87171" 
                    strokeWidth={3}
                    dot={{ fill: '#f87171', r: 6 }}
                    name="Expenses"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="income" 
                    stroke="#22c55e" 
                    strokeWidth={3}
                    dot={{ fill: '#22c55e', r: 6 }}
                    name="Income"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="savings" 
                    stroke="#60a5fa" 
                    strokeWidth={3}
                    dot={{ fill: '#60a5fa', r: 6 }}
                    name="Savings"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}

            {activeChartType === 'area' && (
              <ResponsiveContainer width="100%" height={400}>
                <AreaChart data={dailySpending} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="day" stroke="#cbd5e1" />
                  <YAxis stroke="#cbd5e1" />
                  <Tooltip 
                    formatter={(value, name) => [`${currencySymbol}${value.toFixed(2)}`, name]}
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #475569',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="amount" 
                    stackId="1"
                    stroke="#22d3ee" 
                    fill="#22d3ee"
                    fillOpacity={0.6}
                    name="Daily Spending"
                  />
                  <Area 
                    type="monotone" 
                    dataKey="cumulative" 
                    stackId="2"
                    stroke="#a855f7" 
                    fill="#a855f7"
                    fillOpacity={0.3}
                    name="Cumulative"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Additional Visualizations Row */}
        <div className="additional-charts">
          {/* Monthly Comparison Chart */}
          <div className="small-chart-container">
            <h3>Monthly Comparison</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={monthlyComparison} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="category" stroke="#cbd5e1" fontSize={12} />
                <YAxis stroke="#cbd5e1" fontSize={12} />
                <Tooltip 
                  formatter={(value, name) => [`${currencySymbol}${value.toFixed(2)}`, name]}
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
                <Legend />
                <Bar dataKey="thisMonth" fill="#22d3ee" name="This Month" radius={[2, 2, 0, 0]} />
                <Bar dataKey="lastMonth" fill="#64748b" name="Last Month" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Top Categories Radial Chart */}
          <div className="small-chart-container">
            <h3>Top 5 Categories</h3>
            <ResponsiveContainer width="100%" height={250}>
              <RadialBarChart 
                cx="50%" 
                cy="50%" 
                innerRadius="20%" 
                outerRadius="80%" 
                data={topCategories}
              >
                <RadialBar 
                  dataKey="value" 
                  cornerRadius={4}
                  fill={(entry) => entry.fill}
                />
                <Tooltip 
                  formatter={(value) => [`${value.toFixed(1)}%`, 'Percentage']}
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Summary */}
        <div className="expense-summary">
          <div className="summary-list">
            {dashboardData?.expenses_by_category && Array.isArray(dashboardData.expenses_by_category) ? 
              dashboardData.expenses_by_category.map((item, index) => (
                <div key={index} className="summary-item">
                  <div className="category-info">
                    <div 
                      className="category-color" 
                      style={{ backgroundColor: categoryColors[item.category] || '#64748b' }}
                    ></div>
                    <span className="category-name">{item.category}</span>
                    <span className="category-percentage">({item.percentage || 0}%)</span>
                  </div>
                  <span className="category-amount">{currencySymbol}{(item.amount || 0).toFixed(2)}</span>
                </div>
              )) : (
                <div className="no-data">No expense categories available</div>
              )
            }
          </div>
          
          <div className="total-section">
            <span>Total:</span>
            <span>{currencySymbol}{(dashboardData?.total_expenses || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Insights Section */}
      {/* <div className="insights-section">
        <h2>Quick Insights</h2>
        <div className="insights-grid">
          <div className="insight-card">
            <div className="insight-icon spending">💸</div>
            <div className="insight-content">
              <h4>Highest Spending</h4>
              <p>{dashboardData?.expenses_by_category?.[0]?.category || 'N/A'}</p>
              <span className="insight-value">{currencySymbol}{(dashboardData?.expenses_by_category?.[0]?.amount || 0).toFixed(2)}</span>
            </div>
          </div>
          
          <div className="insight-card">
            <div className="insight-icon trend">📈</div>
            <div className="insight-content">
              <h4>Spending Trend</h4>
              <p>Compared to last month</p>
              <span className="insight-value positive">+5.2%</span>
            </div>
          </div>
          
          <div className="insight-card">
            <div className="insight-icon average">📊</div>
            <div className="insight-content">
              <h4>Daily Average</h4>
              <p>This month</p>
              <span className="insight-value">{currencySymbol}{((dashboardData?.total_expenses || 0) / 28).toFixed(2)}</span>
            </div>
          </div>
          
          <div className="insight-card">
            <div className="insight-icon budget">🎯</div>
            <div className="insight-content">
              <h4>Budget Status</h4>
              <p>Set up your monthly budget</p>
              <span className="insight-value">Not configured</span>
            </div>
          </div>
        </div>
      </div> */}

      {/* Financial Summary Cards */}
      {/* <div className="financial-summary">
        <div className="summary-card income">
          <h3>Income</h3>
          <div className="amount">{currencySymbol}{(dashboardData?.total_income || 0).toFixed(2)}</div>
        </div>
        <div className="summary-card expenses">
          <h3>Expenses</h3>
          <div className="amount">{currencySymbol}{(dashboardData?.total_expenses || 0).toFixed(2)}</div>
        </div>
        <div className="summary-card balance">
          <h3>Balance</h3>
          <div className={`amount ${(dashboardData?.balance || 0) < 0 ? 'negative' : 'positive'}`}>
            {(dashboardData?.balance || 0) < 0 ? '-' : ''}{currencySymbol}{Math.abs(dashboardData?.balance || 0).toFixed(2)}
          </div>
        </div>
      </div> */}
    </div>
  )
}

export default Dashboard