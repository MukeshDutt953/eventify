import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Field from '../components/ui/Field';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import * as authService from '../services/authService';
import { getErrorMessage } from '../services/api';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[0-9]{10,13}$/;

const validate = (v) => {
  const e = {};
  if (!v.name.trim()) e.name = 'Organization name is required';
  if (!emailRegex.test(v.email.trim())) e.email = 'Enter a valid email address';
  if (!phoneRegex.test(v.phone.replace(/[\s-]/g, ''))) {
    e.phone = 'Enter a valid phone number (10 to 13 digits)';
  }
  if (v.password.length < 8) e.password = 'Password must be at least 8 characters';
  if (v.confirmPassword !== v.password) e.confirmPassword = 'Passwords do not match';
  return e;
};

export default function Signup() {
  const navigate = useNavigate();
  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const data = await authService.register({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.replace(/[\s-]/g, ''),
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      navigate('/login', { replace: true, state: { message: data.message } });
    } catch (err) {
      const list = err.response?.data?.errors;
      if (Array.isArray(list)) {
        const mapped = {};
        list.forEach((x) => {
          if (!mapped[x.field]) mapped[x.field] = x.message;
        });
        setErrors(mapped);
      }
      setServerError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your organization"
      subtitle="Sign up to start creating events"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Alert type="error">{serverError}</Alert>
        <Field
          label="Organization name"
          name="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          placeholder="ABC College"
        />
        <Field
          label="Email"
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="admin@college.com"
        />
        <Field
          label="Phone number"
          name="phone"
          type="tel"
          value={values.phone}
          onChange={handleChange}
          error={errors.phone}
          placeholder="9876543210"
        />
        <Field
          label="Password"
          name="password"
          type="password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          hint="At least 8 characters"
        />
        <Field
          label="Confirm password"
          name="confirmPassword"
          type="password"
          value={values.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />
        <Button type="submit" loading={loading} className="w-full">
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}