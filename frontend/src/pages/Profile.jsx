import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import * as orgService from '../services/orgService';
import { getErrorMessage } from '../services/api';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Field from '../components/ui/Field';
import Spinner from '../components/ui/Spinner';
import { TextAreaField } from '../components/ui/Controls';
import ImageUpload from '../components/ImageUpload';

const phoneRegex = /^\+?[0-9]{10,13}$/;

export default function Profile() {
  const { setOrg } = useAuth();
  const [values, setValues] = useState(null);
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    orgService
      .getProfile()
      .then((d) => {
        if (!active) return;
        const o = d.organization;
        setEmail(o.email);
        setValues({ name: o.name, phone: o.phone, description: o.description || '', logo: o.logo || '' });
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: '' }));
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const found = {};
    if (!values.name.trim()) found.name = 'Organization name is required';
    if (!phoneRegex.test(values.phone.replace(/[\s-]/g, ''))) {
      found.phone = 'Enter a valid phone number (10 to 13 digits)';
    }
    if (values.description.length > 1000) found.description = 'Maximum 1000 characters';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const data = await orgService.updateProfile({
        name: values.name.trim(),
        phone: values.phone.replace(/[\s-]/g, ''),
        description: values.description,
        logo: values.logo,
      });
      setOrg(data.organization);
      setSuccess('Profile updated');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;
  }
  if (!values) return <Alert type="error">{error || 'Could not load profile'}</Alert>;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Organization profile</h1>
        <p className="text-sm text-gray-500">This information belongs to your organization only.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5" noValidate>
        <Alert type="error">{error}</Alert>
        <Alert type="success">{success}</Alert>
        <Field label="Email" name="email" value={email} disabled hint="Email cannot be changed" />
        <Field label="Organization name" name="name" value={values.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <Field label="Phone number" name="phone" type="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} />
        <TextAreaField label="Description" rows={4} value={values.description} onChange={(e) => set('description', e.target.value)} error={errors.description} />
        <ImageUpload label="Logo" value={values.logo} onChange={(v) => set('logo', v)} folder="logos" />
        <Button type="submit" loading={saving}>Save changes</Button>
      </form>
    </div>
  );
}