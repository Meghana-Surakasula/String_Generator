import React, { useState, useCallback, useEffect, useRef } from 'react';

function App() {
  // --- USER DATA & AUTHENTICATION STATES ---
  const [registeredUsers, setRegisteredUsers] = useState(() => {
    const saved = localStorage.getItem('registeredUsers');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error parsing saved users:", e);
      }
    }
    return [{ email: 'admin@aurastring.com', password: 'password123' }];
  });
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('isLoggedIn') === 'true' || sessionStorage.getItem('isLoggedIn') === 'true';
  });
  const [activeUser, setActiveUser] = useState(() => {
    return localStorage.getItem('activeUser') || sessionStorage.getItem('activeUser') || '';
  });

  // --- EFFECT: SYNC REGISTERED USERS TO LOCAL STORAGE ---
  useEffect(() => {
    localStorage.setItem('registeredUsers', JSON.stringify(registeredUsers));
  }, [registeredUsers]);

  // --- LOGIN & SIGN UP STATES ---
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [loginLoading, setLoginLoading] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);
  
  const [loginError, setLoginError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // --- GENERATOR STATES ---
  const [length, setLength] = useState(16);
  const [quantity, setQuantity] = useState(1);
  const [includeUppercase, setIncludeUppercase] = useState(true);
  const [includeLowercase, setIncludeLowercase] = useState(true);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(false);
  const [excludeSimilar, setExcludeSimilar] = useState(false);
  const [autoGenerate, setAutoGenerate] = useState(true);
  const [generatedStrings, setGeneratedStrings] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [strength, setStrength] = useState({ rating: 'weak', label: 'Weak' });

  // Refs for UI focus autofocus
  const emailRef = useRef(null);

  // --- EFFECT: FOCUS EMAIL FIELD ---
  useEffect(() => {
    if (!isLoggedIn && emailRef.current) {
      emailRef.current.focus();
    }
  }, [isLoggedIn, isSignUp]);

  // --- EFFECT: SIMULATE LOGIN VERIFICATION TIMER ---
  useEffect(() => {
    if (!loginLoading) return;

    const timer = setTimeout(() => {
      setLoginLoading(false);
      setIsLoggedIn(true);
      setActiveUser(email);
      
      // Persist user session based on Remember Me check
      if (rememberMe) {
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('activeUser', email);
      } else {
        sessionStorage.setItem('isLoggedIn', 'true');
        sessionStorage.setItem('activeUser', email);
      }

      // Clean up passwords, but keep email if rememberMe was checked
      if (!rememberMe) {
        setEmail('');
      }
      setPassword('');
      setLoginError('');
      setSuccessMessage('');
    }, 1200);

    return () => clearTimeout(timer);
  }, [loginLoading, rememberMe, email]);

  // --- EFFECT: SIMULATE SIGN UP VERIFICATION TIMER ---
  useEffect(() => {
    if (!signupLoading) return;

    const timer = setTimeout(() => {
      // Save new user credentials
      setRegisteredUsers(prev => [...prev, { email: email.trim(), password }]);
      setSignupLoading(false);
      setIsSignUp(false); // Route back to login
      setEmail(email.trim()); // Autofill the newly registered email
      setPassword('');
      setConfirmPassword('');
      setLoginError('');
      setSuccessMessage('Account created successfully! Please sign in.');
    }, 1200);

    return () => clearTimeout(timer);
  }, [signupLoading, email, password]);

  // --- MEMOIZED GENERATOR FUNCTION ---
  const generateStrings = useCallback(() => {
    let charset = '';
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const nums = '0123456789';
    const syms = '!@#$%^&*()_+-=[]{}|;:\',.<>?/';

    const selectedPools = [];

    if (includeUppercase) {
      charset += upper;
      selectedPools.push(upper);
    }
    if (includeLowercase) {
      charset += lower;
      selectedPools.push(lower);
    }
    if (includeNumbers) {
      charset += nums;
      selectedPools.push(nums);
    }
    if (includeSymbols) {
      charset += syms;
      selectedPools.push(syms);
    }

    if (charset === '') {
      setGeneratedStrings([]);
      return;
    }

    if (excludeSimilar) {
      const similarChars = /[iI1lL|oO0]/g;
      charset = charset.replace(similarChars, '');
      for (let i = 0; i < selectedPools.length; i++) {
        selectedPools[i] = selectedPools[i].replace(similarChars, '');
      }
    }

    if (charset.length === 0) {
      setGeneratedStrings([]);
      return;
    }

    const results = [];
    for (let q = 0; q < quantity; q++) {
      let result = '';
      const validPools = selectedPools.filter(p => p.length > 0);
      let guaranteedPositions = [];
      
      if (length >= validPools.length) {
        validPools.forEach(pool => {
          const randIndex = Math.floor(Math.random() * pool.length);
          guaranteedPositions.push(pool[randIndex]);
        });
      }

      for (let i = 0; i < length; i++) {
        const remainingLength = length - i;
        if (guaranteedPositions.length > 0 && remainingLength <= guaranteedPositions.length) {
          const nextChar = guaranteedPositions.pop();
          result += nextChar;
        } else if (guaranteedPositions.length > 0 && Math.random() < 0.3) {
          const popIndex = Math.floor(Math.random() * guaranteedPositions.length);
          const nextChar = guaranteedPositions.splice(popIndex, 1)[0];
          result += nextChar;
        } else {
          const randomIndex = Math.floor(Math.random() * charset.length);
          result += charset[randomIndex];
        }
      }
      results.push(result);
    }

    setGeneratedStrings(results);
  }, [length, quantity, includeUppercase, includeLowercase, includeNumbers, includeSymbols, excludeSimilar]);

  // --- EFFECT: AUTOMATIC REGENERATION ---
  useEffect(() => {
    if (isLoggedIn && (autoGenerate || generatedStrings.length === 0)) {
      generateStrings();
    }
  }, [generateStrings, autoGenerate, isLoggedIn]);

  // --- EFFECT: EVALUATE STRENGTH ---
  useEffect(() => {
    if (generatedStrings.length === 0) {
      setStrength({ rating: 'weak', label: 'Empty' });
      return;
    }

    const sample = generatedStrings[0];
    let score = 0;
    
    if (sample.length >= 8) score += 1;
    if (sample.length >= 14) score += 1;
    if (sample.length >= 20) score += 1;

    let poolsUsed = 0;
    if (/[a-z]/.test(sample)) poolsUsed++;
    if (/[A-Z]/.test(sample)) poolsUsed++;
    if (/[0-9]/.test(sample)) poolsUsed++;
    if (/[^A-Za-z0-9]/.test(sample)) poolsUsed++;

    score += poolsUsed;

    if (score <= 3) {
      setStrength({ rating: 'weak', label: 'Weak' });
    } else if (score === 4) {
      setStrength({ rating: 'fair', label: 'Fair' });
    } else if (score === 5) {
      setStrength({ rating: 'good', label: 'Good' });
    } else {
      setStrength({ rating: 'strong', label: 'Strong' });
    }
  }, [generatedStrings]);

  // --- MEMOIZED HANDLERS ---
  const handleLoginSubmit = useCallback((e) => {
    e.preventDefault();
    setLoginError('');
    setSuccessMessage('');

    if (!email.trim() || !password.trim()) {
      setLoginError('Please enter both email and password.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setLoginError('Please enter a valid email address.');
      return;
    }

    // Verify user database credentials
    const matchedUser = registeredUsers.find(
      u => u.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (!matchedUser || matchedUser.password !== password) {
      setLoginError('Invalid email or password.');
      return;
    }

    setLoginLoading(true);
  }, [email, password, registeredUsers]);

  const handleSignUpSubmit = useCallback((e) => {
    e.preventDefault();
    setLoginError('');
    setSuccessMessage('');

    if (!email.trim() || !password.trim() || !confirmPassword.trim()) {
      setLoginError('Please fill out all fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setLoginError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setLoginError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setLoginError('Passwords do not match.');
      return;
    }

    // Check if email already registered
    const exists = registeredUsers.some(
      u => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (exists) {
      setLoginError('This email is already registered.');
      return;
    }

    setSignupLoading(true);
  }, [email, password, confirmPassword, registeredUsers]);

  const handleLogout = useCallback(() => {
    setIsLoggedIn(false);
    setActiveUser('');
    setGeneratedStrings([]);
    // Clear persisted sessions on log out
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('activeUser');
    sessionStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('activeUser');
  }, []);

  const copyToClipboard = useCallback((text, index) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  }, []);

  const copyAllToClipboard = useCallback(() => {
    const textToCopy = generatedStrings.join('\n');
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    });
  }, [generatedStrings]);

  const downloadAsTxt = useCallback(() => {
    const element = document.createElement('a');
    const file = new Blob([generatedStrings.join('\r\n')], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `aurastring_${Date.now()}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  }, [generatedStrings]);

  // Toggle view logic helper
  const toggleView = useCallback(() => {
    setIsSignUp(prev => !prev);
    setLoginError('');
    setSuccessMessage('');
    setPassword('');
    setConfirmPassword('');
  }, []);

  return (
    <div className={`app-container ${isLoggedIn ? 'dashboard' : ''}`}>
      {!isLoggedIn ? (
        // --- AUTH PORTALS (Sign In or Sign Up) ---
        <div className="card">
          
          {/* Custom String & Key Security Logo */}
          <div className="logo-container">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="logo-icon">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M8 9H7a1 1 0 0 0-1 1v1a2 2 0 0 1-2 2 2 2 0 0 1 2 2v1a1 1 0 0 0 1 1h1" />
              <path d="M16 9h1a1 1 0 0 1 1 1v1a2 2 0 0 0 2 2 2 2 0 0 0-2 2v1a1 1 0 0 1-1 1h-1" />
              <circle cx="12" cy="12" r="1.5" fill="currentColor" />
            </svg>
            <span className="logo-text">AURASTRING</span>
          </div>

          {/* Render Sign Up or Login Form based on state */}
          {!isSignUp ? (
            // --- SIGN IN CARD ---
            <>
              <header className="header">
                <h1 className="welcome-title">Welcome Back</h1>
                <p className="welcome-subtitle">Enter your email and password to access your account</p>
              </header>

              <form onSubmit={handleLoginSubmit} className="login-form" noValidate>
                {loginError && (
                  <div className="error-alert">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    <span>{loginError}</span>
                  </div>
                )}

                {successMessage && (
                  <div className="success-alert">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    <span>{successMessage}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="email-input">Email</label>
                  <input
                    ref={emailRef}
                    id="email-input"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input"
                    disabled={loginLoading}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="password-input">Password</label>
                  <div className="input-wrapper">
                    <input
                      id="password-input"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="form-input"
                      style={{ paddingRight: '2.75rem' }}
                      disabled={loginLoading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="toggle-password"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      disabled={loginLoading}
                    >
                      {showPassword ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                          <line x1="1" y1="1" x2="23" y2="23"></line>
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="form-options-row">
                  <label className="remember-me-container">
                    <input 
                      type="checkbox" 
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="remember-checkbox"
                      disabled={loginLoading}
                    />
                    <span>Remember me</span>
                  </label>
                  <a href="#forgot" className="forgot-password-link" onClick={(e) => { e.preventDefault(); alert("Mock Forgot Password triggered!"); }}>
                    Forgot Password
                  </a>
                </div>

                <button type="submit" className="btn-submit" disabled={loginLoading}>
                  {loginLoading ? <div className="spinner"></div> : "Sign In"}
                </button>
              </form>

              <div className="footer-row">
                <span>Don't have an account? </span>
                <button type="button" onClick={toggleView} className="footer-link-bold" style={{ background: 'none', border: 'none', font: 'inherit', padding: 0 }}>
                  Sign up
                </button>
              </div>
            </>
          ) : (
            // --- SIGN UP CARD ---
            <>
              <header className="header">
                <h1 className="welcome-title">Create Account</h1>
                <p className="welcome-subtitle">Register a new profile to access the dashboard</p>
              </header>

              <form onSubmit={handleSignUpSubmit} className="login-form" noValidate>
                {loginError && (
                  <div className="error-alert">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    <span>{loginError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="signup-email-input">Email Address</label>
                  <input
                    ref={emailRef}
                    id="signup-email-input"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input"
                    disabled={signupLoading}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="signup-password-input">Password</label>
                  <div className="input-wrapper">
                    <input
                      id="signup-password-input"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter a secure password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="form-input"
                      style={{ paddingRight: '2.75rem' }}
                      disabled={signupLoading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="toggle-password"
                      disabled={signupLoading}
                    >
                      {showPassword ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                          <line x1="1" y1="1" x2="23" y2="23"></line>
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="signup-confirm-password-input">Confirm Password</label>
                  <input
                    id="signup-confirm-password-input"
                    type={showPassword ? "text" : "password"}
                    placeholder="Repeat your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="form-input"
                    disabled={signupLoading}
                  />
                </div>

                <button type="submit" className="btn-submit" style={{ marginTop: '1.25rem' }} disabled={signupLoading}>
                  {signupLoading ? <div className="spinner"></div> : "Sign Up"}
                </button>
              </form>

              <div className="footer-row">
                <span>Already have an account? </span>
                <button type="button" onClick={toggleView} className="footer-link-bold" style={{ background: 'none', border: 'none', font: 'inherit', padding: 0 }}>
                  Sign in
                </button>
              </div>
            </>
          )}

        </div>
      ) : (
        // --- SECURED GENERATOR DASHBOARD ---
        <div className="card">
          
          {/* User Session Bar */}
          <div className="top-bar">
            <div className="user-badge">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <span>Session: {activeUser}</span>
            </div>
            <button onClick={handleLogout} className="btn-logout">
              Log Out
            </button>
          </div>

          {/* Generator Header */}
          <header className="header">
            <h1 className="welcome-title" style={{ fontSize: '1.6rem' }}>AuraString Dashboard</h1>
            <p className="welcome-subtitle">Configure parameters and generate highly secure random strings.</p>
          </header>

          <div className="generator-section">
            {/* Results Section */}
            <section className="result-section">
              {generatedStrings.length > 0 ? (
                <div className="result-list">
                  {generatedStrings.map((str, idx) => (
                    <div key={idx} className="result-item">
                      <span className="result-text">{str}</span>
                      <div className="action-buttons">
                        <button 
                          onClick={() => copyToClipboard(str, idx)}
                          className={`btn-icon tooltip-container ${copiedIndex === idx ? 'success' : ''}`}
                          aria-label="Copy string"
                        >
                          {copiedIndex === idx ? (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                          ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                          )}
                          <span className="tooltip">{copiedIndex === idx ? 'Copied!' : 'Copy String'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-result">
                  No character pools selected. Tick at least one pool below.
                </div>
              )}

              {/* Security indicator */}
              {generatedStrings.length > 0 && (
                <div className="strength-indicator">
                  <span className="control-label" style={{ fontSize: '0.75rem' }}>Complexity:</span>
                  <div className="strength-bar">
                    <div className={`strength-fill ${strength.rating}`}></div>
                  </div>
                  <span className={`strength-text ${strength.rating}`}>{strength.label}</span>
                </div>
              )}
            </section>

            {/* Config Panels */}
            <div className="control-grid">
              
              {/* Length and Quantity */}
              <div className="control-group">
                <div className="control-group">
                  <label className="control-label" htmlFor="length-slider">String Length</label>
                  <div className="slider-container">
                    <input 
                      id="length-slider"
                      type="range" 
                      min="4" 
                      max="64" 
                      value={length} 
                      onChange={(e) => setLength(parseInt(e.target.value))} 
                      className="range-slider"
                    />
                    <span className="slider-val">{length}</span>
                  </div>
                </div>

                <div className="control-group">
                  <label className="control-label" htmlFor="quantity-input">Batch Quantity</label>
                  <input 
                    id="quantity-input"
                    type="number" 
                    min="1" 
                    max="30" 
                    value={quantity} 
                    onChange={(e) => setQuantity(Math.max(1, Math.min(30, parseInt(e.target.value) || 1)))} 
                    className="text-input"
                  />
                </div>
              </div>

              {/* Character Pools */}
              <div className="control-group">
                <span className="control-label">Character Pools</span>
                <div className="checkbox-list">
                  <label className="checkbox-item">
                    <input 
                      type="checkbox" 
                      checked={includeUppercase} 
                      onChange={(e) => setIncludeUppercase(e.target.checked)} 
                    />
                    <span className="custom-checkbox"></span>
                    <span className="checkbox-label">Uppercase letters (A-Z)</span>
                  </label>

                  <label className="checkbox-item">
                    <input 
                      type="checkbox" 
                      checked={includeLowercase} 
                      onChange={(e) => setIncludeLowercase(e.target.checked)} 
                    />
                    <span className="custom-checkbox"></span>
                    <span className="checkbox-label">Lowercase letters (a-z)</span>
                  </label>

                  <label className="checkbox-item">
                    <input 
                      type="checkbox" 
                      checked={includeNumbers} 
                      onChange={(e) => setIncludeNumbers(e.target.checked)} 
                    />
                    <span className="custom-checkbox"></span>
                    <span className="checkbox-label">Numbers (0-9)</span>
                  </label>

                  <label className="checkbox-item">
                    <input 
                      type="checkbox" 
                      checked={includeSymbols} 
                      onChange={(e) => setIncludeSymbols(e.target.checked)} 
                    />
                    <span className="custom-checkbox"></span>
                    <span className="checkbox-label">Special symbols (!@#$...)</span>
                  </label>
                </div>
              </div>

            </div>

            {/* Advanced Options */}
            <div className="control-grid" style={{ marginBottom: '1.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '1.5rem' }}>
              <div className="toggle-item">
                <span className="checkbox-label" style={{ fontWeight: 600 }}>Exclude Similar (i, l, 1, o, 0)</span>
                <label className="toggle-switch">
                  <input 
                    type="checkbox" 
                    checked={excludeSimilar} 
                    onChange={(e) => setExcludeSimilar(e.target.checked)} 
                  />
                  <span className="toggle-slider"></span>
                </label>
              </div>

              <div className="toggle-item">
                <span className="checkbox-label" style={{ fontWeight: 600 }}>Auto-Generate on Change</span>
                <label className="toggle-switch">
                  <input 
                    type="checkbox" 
                    checked={autoGenerate} 
                    onChange={(e) => setAutoGenerate(e.target.checked)} 
                  />
                  <span className="toggle-slider"></span>
                </label>
              </div>
            </div>

            {/* Trigger Button */}
            <button 
              onClick={generateStrings} 
              disabled={!includeUppercase && !includeLowercase && !includeNumbers && !includeSymbols}
              className="btn-generate"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path>
              </svg>
              Generate Strings
            </button>

            {/* Download/Copy Bulk Options */}
            {generatedStrings.length > 0 && (
              <div className="bulk-actions">
                <span className="bulk-count">
                  {generatedStrings.length} string{generatedStrings.length > 1 ? 's' : ''} generated
                </span>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button onClick={copyAllToClipboard} className="btn-link">
                    {copiedAll ? 'Copied all!' : 'Copy All'}
                  </button>
                  <button onClick={downloadAsTxt} className="btn-link">
                    Download (.txt)
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>
      )}
    </div>
  );
}

export default App;
