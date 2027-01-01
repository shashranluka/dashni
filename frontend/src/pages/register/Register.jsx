import { useState } from 'react';
import { Link } from 'react-router-dom';
import newRequest from '../../utils/newRequest';
import './Register.scss';

// იგივე რიცხვს ამოწმებს backend-ის auth.controller.js.
const MIN_PASSWORD_LENGTH = 8;

function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setLoading(true);

    try {
      await newRequest.post('auth/register', formData);

      // ბრაუზერის alert()-ის ნაცვლად ადგილზე ვაჩვენებთ დადასტურებას და შესვლის ბმულს.
      setSuccess(true);

      // ფორმის გასუფთავება
      setFormData({
        username: '',
        email: '',
        password: ''
      });
    } catch (err) {
      console.error('რეგისტრაციის შეცდომა:', err);
      setError(err.response?.data?.message || 'რეგისტრაცია ვერ მოხერხდა');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="register">
      <div className="register-container">
        <h1>რეგისტრაცია</h1>
        {success && (
          <div className="success-message" role="status">
            რეგისტრაცია წარმატებით დასრულდა!{' '}
            <Link to="/login">შედი ანგარიშში</Link>
          </div>
        )}
        {error && <div className="error-message" role="alert">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="register-username">
              მომხმარებლის სახელი <span className="required">*</span>
            </label>
            <input
              id="register-username"
              type="text"
              name="username"
              placeholder="მომხმარებლის სახელი"
              autoComplete="username"
              value={formData.username}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="register-email">
              ელ-ფოსტა <span className="required">*</span>
            </label>
            <input
              id="register-email"
              type="email"
              name="email"
              placeholder="ელ-ფოსტა"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="register-password">
              პაროლი <span className="required">*</span>
            </label>
            <input
              id="register-password"
              type="password"
              name="password"
              placeholder="პაროლი"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
              minLength={MIN_PASSWORD_LENGTH}
              aria-describedby="password-hint"
              required
            />
            <small id="password-hint" className="field-hint">მინიმუმ {MIN_PASSWORD_LENGTH} სიმბოლო</small>
          </div>
          <button type="submit" disabled={loading}>
            {loading ? 'რეგისტრაცია მიმდინარეობს...' : 'რეგისტრაცია'}
          </button>
        </form>
        <div className="login-link">
          <p>უკვე გაქვს ანგარიში? <Link to="/login">შედი</Link></p>
        </div>
      </div>
    </div>
  );
}

export default Register;
