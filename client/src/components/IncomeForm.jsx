import { useState, useEffect } from 'react';
import { useSettings } from '../contexts/SettingsContext';

const IncomeForm = () => {
  const { currencySymbol } = useSettings();
  const [formData, setFormData] = useState({
    amount: '',
    source: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [incomeList, setIncomeList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Common income sources
  const commonSources = [
    'Salary',
    'Freelancing',
    'Business',
    'Investment',
    'Rental',
    'Gift',
    'Bonus',
    'Side Hustle',
    'Other'
  ];

  useEffect(() => {
    fetchIncomeList();
  }, []);

  const fetchIncomeList = async () => {
    try {
      const response = await fetch('http://localhost:8000/income');
      if (response.ok) {
        const data = await response.json();
        setIncomeList(data);
      }
    } catch (error) {
      console.error('Error fetching income:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('http://localhost:8000/income', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: parseFloat(formData.amount),
          source: formData.source,
          description: formData.description,
          date: formData.date
        })
      });

      if (response.ok) {
        setSuccess('Income added successfully!');
        setFormData({
          amount: '',
          source: '',
          description: '',
          date: new Date().toISOString().split('T')[0]
        });
        fetchIncomeList(); // Refresh the list
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Failed to add income');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return `${currencySymbol}${parseFloat(amount).toFixed(2)}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getTotalIncome = () => {
    return incomeList.reduce((total, income) => total + income.amount, 0);
  };

  return (
    <div className="income-container">
      {/* Income Summary */}
      <div className="income-summary">
        <h2>Income Management</h2>
        <div className="balance-card">
          <h3>Total Income</h3>
          <p className="balance-amount">{formatCurrency(getTotalIncome())}</p>
          <small>{incomeList.length} income entries</small>
        </div>
      </div>

      {/* Add Income Form */}
      <div className="income-form-section">
        <h3>Add New Income</h3>
        
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <form onSubmit={handleSubmit} className="income-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="amount">Amount *</label>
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
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="source">Source *</label>
              <select
                id="source"
                name="source"
                value={formData.source}
                onChange={handleInputChange}
                required
              >
                <option value="">Select source</option>
                {commonSources.map(source => (
                  <option key={source} value={source}>{source}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="date">Date *</label>
              <input
                type="date"
                id="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <input
              type="text"
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Optional description..."
              maxLength="100"
            />
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? 'Adding...' : 'Add Income'}
          </button>
        </form>
      </div>

      {/* Income List */}
      <div className="income-list-section">
        <h3>Recent Income</h3>
        {incomeList.length === 0 ? (
          <div className="no-income">
            <p>No income entries found. Add your first income above!</p>
          </div>
        ) : (
          <div className="income-list">
            {incomeList
              .sort((a, b) => new Date(b.date) - new Date(a.date))
              .slice(0, 10)
              .map(income => (
              <div key={income.id} className="income-item">
                <div className="income-info">
                  <div className="income-source">{income.source}</div>
                  <div className="income-description">{income.description}</div>
                  <div className="income-date">{formatDate(income.date)}</div>
                </div>
                <div className="income-amount">
                  {formatCurrency(income.amount)}
                </div>
              </div>
            ))}
            
            {incomeList.length > 10 && (
              <div className="show-more">
                <p>Showing 10 of {incomeList.length} income entries</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default IncomeForm;