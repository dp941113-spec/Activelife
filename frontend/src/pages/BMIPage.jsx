import React, { useState } from 'react';
import api from '../services/api';
import '../styles/BMIPage.css';

const GENDER_OPTIONS = [
  { value: 'male',   label: 'Male',   icon: '♂️' },
  { value: 'female', label: 'Female', icon: '♀️' },
];

const BMIPage = () => {
  const [height, setHeight]   = useState('');  // format: 5.10 = 5 ft 10 in
  const [weight, setWeight]   = useState('');
  const [age, setAge]         = useState('');
  const [gender, setGender]   = useState('male');
  const [result, setResult]   = useState(null);
  const [error, setError]     = useState('');

  const handleCalculate = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    // Parse "5.10" → 5 ft 10 in → cm
    const parts      = String(height).split('.');
    const ft         = parseFloat(parts[0]) || 0;
    const inch       = parseFloat(parts[1]) || 0;
    const heightInCm = ft * 30.48 + inch * 2.54;

    try {
      const response = await api.post('/bmi/calculate', {
        height_cm: heightInCm,
        weight_kg: parseFloat(weight),
        age: parseInt(age),
        gender,
      });
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to calculate BMI.');
    }
  };

  return (
    <div className="bmi-container">
      <div className="glass-card bmi-card">
        <h2 className="text-orange text-center mb-2">BMI Calculator</h2>
        <form onSubmit={handleCalculate} className="flex-col gap-1">

          {/* Gender Toggle */}
          <div className="form-group">
            <label>Gender</label>
            <div className="selector-row">
              {GENDER_OPTIONS.map(opt => (
                <div
                  key={opt.value}
                  onClick={() => setGender(opt.value)}
                  className={`option-card ${gender === opt.value ? 'active' : ''}`}
                >
                  <div className="option-card-icon">{opt.icon}</div>
                  <div className="option-card-label">{opt.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Age */}
          <div className="form-group">
            <label>Age</label>
            <input
              type="number"
              className="form-input"
              placeholder="e.g., 25"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              required
              min="1" max="120"
            />
          </div>

          {/* Height - single input */}
          <div className="form-group">
            <label>Height (e.g. 5.10 for 5 ft 10 in)</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. 5.10"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              required
            />
          </div>

          {/* Weight */}
          <div className="form-group">
            <label>Weight (kg)</label>
            <input
              type="number"
              className="form-input"
              placeholder="e.g., 70"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              required
              step="0.1"
            />
          </div>

          {error && <p className="error-text mb-1">{error}</p>}
          <button type="submit" className="btn-orange mt-1">Calculate &amp; Save</button>
        </form>

        {result && (
          <div className="bmi-result-area">
            <hr className="bmi-divider" />
            <h3>Your BMI: <span className="text-orange">{result.bmi}</span></h3>
            <p>Category: <strong>{result.category}</strong></p>
            <p className="text-orange">
              Your stats have been securely updated for your AI Coach!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BMIPage;