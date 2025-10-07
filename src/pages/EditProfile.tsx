import React, { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { profileAPI } from '@/services/api';
import { toast } from 'sonner';
import { ArrowLeft, Save } from 'lucide-react';

const EditProfile: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFirstName((user as any)?.firstName || (user as any)?.first_name || '');
    setLastName((user as any)?.lastName || (user as any)?.last_name || '');
    setPhone((user as any)?.phone || '');
  }, [user]);

  const onSave = async () => {
    try {
      setSaving(true);
      const payload = { first_name: firstName, last_name: lastName, phone } as any;
      await profileAPI.updateProfile(payload);
      await refreshUser();
      toast.success('Profile updated');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={() => window.history.back()} className="text-gray-700 hover:text-gray-900 p-2 h-auto font-medium hover:bg-gray-100 rounded-lg border border-gray-200 hover:border-gray-300">
            <ArrowLeft className="h-4 w-4 mr-2 text-gray-600" /> Back
          </Button>
        </div>

        <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h1 className="text-xl font-semibold text-gray-900 mb-4">Edit Profile</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-700">First name</label>
              <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" />
            </div>
            <div>
              <label className="text-sm text-gray-700">Last name</label>
              <Input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm text-gray-700">Phone</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+23480xxxxxxx" />
            </div>
          </div>
          <div className="mt-6">
            <Button onClick={onSave} disabled={saving} className="bg-green-600 hover:bg-green-700 text-white">
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default EditProfile;






