import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { registerUser } from '../services/authService'

function Register() {
  const navigate = useNavigate()
  const { saveAuth } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (isSubmitting) return
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError('Name, email, and password (min 6 chars) are required')
      return
    }
    setError('')
    setIsSubmitting(true)
    try {
      const res = await registerUser({
        name: name.trim(),
        email: email.trim(),
        password,
      })
      saveAuth(res.data.token, res.data.user)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Registration failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="form-card" style={{ margin: '24px auto' }}>
      <div className="card">
        <div className="card-header">
          <h1 className="page-title">Register</h1>
        </div>
        {error && <div className="alert alert-danger">{error}</div>}
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label htmlFor="name" className="form-label">Full Name</label>
            <input
              id="name"
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label htmlFor="email" className="form-label">Email</label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label htmlFor="password" className="form-label">Password (min 6 chars)</label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-actions">
            <Link to="/login" className="btn btn-secondary">
              Sign In Instead
            </Link>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Register'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

export default Register
