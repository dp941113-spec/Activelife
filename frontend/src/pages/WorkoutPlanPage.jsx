import React, { useState } from 'react';
import api from '../services/api';
import { useProgress } from '../context/ProgressContext';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from "react-markdown";
import bgImage from '../assets/aiBG.webp';
import '../styles/WorkoutPlan.css';

const GENDER_OPTIONS = [
  { value: 'male',   label: 'Male',   icon: '♂️' },
  { value: 'female', label: 'Female', icon: '♀️' },
];

const GOAL_OPTIONS = [
  "Weight Loss (Fat Burn)",
  "Muscle Gain (Bulking)",
  "Strength Training",
  "General Fitness (Stay Active)",
  "Endurance Improvement",
  "Core Strength & Abs",
  "Full Body Toning",
  "Flexibility & Mobility",
  "Home Beginner Fitness",
  "Athletic Performance"
];

const WorkoutPlanPage = () => {
  const [goal, setGoal]                   = useState('');
  const [medicalConditions, setMedical]   = useState('');
  const [age, setAge]                     = useState('');
  const [gender, setGender]               = useState('male');
  const [activityLevel, setActivityLevel] = useState('Moderately Active');
  const [plan, setPlan]                   = useState('');
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState('');
  const [saved, setSaved]                 = useState(false);

  const { resetProgress } = useProgress();
  const navigate = useNavigate();

  const selectStyle = {
    background: 'rgba(255,255,255,0.05)',
    color: 'white',
    border: '1px solid rgba(255,255,255,0.2)',
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!goal) {
      setError("Please select a fitness goal.");
      return;
    }
    setLoading(true);
    setError('');
    setPlan('');
    setSaved(false);

    try {
      const workoutRes = await api.post('/ai/generate-workout-plan', {
        goal,
        medical_conditions: medicalConditions || 'None',
        age,
        gender,
        activity_level: activityLevel,
      });

      const { plan: markdownPlan, structured_plan } = workoutRes.data;
      setPlan(markdownPlan);

      // Save structured plan to localStorage for instant MyWorkout sync
      if (structured_plan && structured_plan.plan && structured_plan.plan.length > 0) {
        localStorage.setItem('workoutPlan', JSON.stringify(structured_plan));
        // Reset all exercise completion — new plan means fresh start
        resetProgress();
        setSaved(true);
      }

    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate your personalized plans.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-bg-image" style={{ backgroundImage: `url(${bgImage})` }} />

      <div className="mt-2" style={{ paddingBottom: '120px', padding: '0 20px' }}>
        <div className="glass-card mb-2 animate-fade-in">
          <h2 className="text-orange mb-1">AI Workout Plan Generator</h2>
          <p className="mb-2">Personalized home workouts powered by AI.</p>

          <form onSubmit={handleGenerate}>
            {/* Gender Selection */}
            <div className="form-group mb-2">
              <label>Gender</label>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                {GENDER_OPTIONS.map(opt => (
                  <div
                    key={opt.value}
                    id={`gender-${opt.value}`}
                    onClick={() => setGender(opt.value)}
                    style={{
                      flex: 1, padding: '0.75rem', borderRadius: '10px',
                      cursor: 'pointer', textAlign: 'center',
                      border: `2px solid ${gender === opt.value ? 'var(--accent-orange)' : 'rgba(255,255,255,0.15)'}`,
                      background: gender === opt.value ? 'rgba(244,122,32,0.12)' : 'rgba(255,255,255,0.05)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ fontSize: '1.4rem' }}>{opt.icon}</div>
                    <div style={{
                      fontSize: '0.88rem', marginTop: '0.25rem',
                      fontWeight: gender === opt.value ? 700 : 400,
                      color: gender === opt.value ? 'var(--accent-orange)' : 'rgba(255,255,255,0.7)',
                    }}>{opt.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Fitness Goal Dropdown */}
            <div className="form-group mb-2">
              <label className="form-label">Primary Fitness Goal</label>
              <select
                id="fitness-goal-dropdown"
                className="form-input"
                style={selectStyle}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                required
              >
                <option value="" disabled>Select your fitness goal</option>
                {GOAL_OPTIONS.map((g, idx) => (
                  <option key={idx} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {/* Age + Activity Level */}
            <div className="grid-2 gap-1 mb-2">
              <div className="form-group">
                <label>Age</label>
                <input
                  type="number"
                  className="form-input"
                  placeholder="25"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  required
                  min="1" max="100"
                />
              </div>
              <div className="form-group">
                <label>Activity Level</label>
                <select
                  className="form-input"
                  style={selectStyle}
                  value={activityLevel}
                  onChange={(e) => setActivityLevel(e.target.value)}
                >
                  <option value="Sedentary">Sedentary</option>
                  <option value="Lightly Active">Lightly Active</option>
                  <option value="Moderately Active">Moderately Active</option>
                  <option value="Very Active">Very Active</option>
                  <option value="Extra Active">Extra Active</option>
                </select>
              </div>
            </div>

            {/* Medical Conditions */}
            <div className="form-group mb-2">
              <label>Medical Conditions / Injuries</label>
              <textarea
                className="form-input"
                placeholder="e.g., Back pain, bad knees, or None"
                rows="2"
                value={medicalConditions}
                onChange={(e) => setMedical(e.target.value)}
              />
            </div>

            <div className="form-group">
              <button
                type="submit"
                id="btn-generate-plan"
                className="btn-orange w-100"
                disabled={loading}
              >
                {loading ? 'Generating Your Plan...' : 'Generate Workout Plan'}
              </button>
              {error && <p className="error-text mt-1">{error}</p>}
            </div>
          </form>
        </div>

        {/* Success Banner */}
        {saved && (
          <div
            className="glass-card mb-2 animate-fade-in"
            style={{
              border: '1px solid rgba(72, 199, 116, 0.5)',
              background: 'rgba(72, 199, 116, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
            }}
          >
            <p style={{ margin: 0, color: '#48c774', fontWeight: 600 }}>
              ✅ Plan saved! Your My Workout page has been updated.
            </p>
            <button
              onClick={() => navigate('/my-workout')}
              className="btn-orange"
              style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
            >
              View Plan →
            </button>
          </div>
        )}

        {/* Results Section */}
        {plan && (
          <div className="results-container animate-slide-up mt-2">
            <div className="glass-card single-result">
              <h3 className="text-orange mb-2">🏠 Your Custom Workout Plan</h3>
              <div className="markdown-content ai-plan-output">
                <ReactMarkdown>{plan}</ReactMarkdown>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default WorkoutPlanPage;
