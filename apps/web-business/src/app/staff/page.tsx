'use client';

import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Edit2, Mail, Phone, Plus, Save, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import { businessApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface StaffMember {
  id: string;
  userId: string;
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    phone: string | null;
    isVerified: boolean;
  };
}

interface StaffForm {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
}

const EMPTY_FORM: StaffForm = {
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
};

function memberName(member: StaffMember) {
  return (
    [member.user.firstName, member.user.lastName].filter(Boolean).join(' ') ||
    'Membre du personnel'
  );
}

export default function StaffPage() {
  const ready = useRequireRole('BUSINESS');
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState<StaffForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchStaff = async () => {
    try {
      const response = await businessApi.getStaff();
      setStaff(response.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger le personnel.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!ready) return;
    fetchStaff();
  }, [ready]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const startEdit = (member: StaffMember) => {
    setEditingId(member.id);
    setError(null);
    setSuccess(null);
    setForm({
      email: member.user.email,
      firstName: member.user.firstName ?? '',
      lastName: member.user.lastName ?? '',
      phone: member.user.phone ?? '',
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        email: form.email.trim(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim() || null,
      };

      if (editingId) {
        await businessApi.updateStaff(editingId, payload);
        setSuccess('Membre du personnel modifié.');
      } else {
        await businessApi.addStaff(payload);
        setSuccess('Membre du personnel ajouté.');
      }

      resetForm();
      await fetchStaff();
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          editingId
            ? 'Impossible de modifier ce membre.'
            : 'Impossible d’ajouter ce membre.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member: StaffMember) => {
    if (!window.confirm(`Retirer ${memberName(member)} du personnel ?`)) return;

    setBusyId(member.id);
    setError(null);
    setSuccess(null);

    try {
      await businessApi.deleteStaff(member.id);
      if (editingId === member.id) resetForm();
      setSuccess('Membre du personnel retiré.');
      await fetchStaff();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de retirer ce membre.'));
    } finally {
      setBusyId(null);
    }
  };

  if (!ready || loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 p-8 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 p-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Personnel</h1>
          <p className="text-gray-500">
            Gérez les personnes de votre établissement. Un membre ajouté doit
            avoir un compte Baraka existant (identifié par email).
          </p>
        </header>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-2xl text-sm font-medium">
            {success}
          </div>
        )}

        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">
              {editingId ? 'Modifier le membre' : 'Ajouter un membre'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-sm font-semibold text-gray-500 hover:text-gray-700 flex items-center gap-1"
              >
                <X size={16} /> Annuler
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="membre@example.com"
                className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Téléphone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+2126XXXXXXXX"
                className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Prénom</label>
              <input
                type="text"
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Nom</label>
              <input
                type="text"
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 bg-green-600 text-white font-bold px-6 py-3 rounded-2xl hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {editingId ? <Save size={18} /> : <Plus size={18} />}
                {saving ? 'Enregistrement...' : editingId ? 'Enregistrer' : 'Ajouter'}
              </button>
            </div>
          </form>
        </section>

        {staff.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl text-center border border-gray-100 shadow-sm">
            <Users className="mx-auto text-gray-200 mb-4" size={64} />
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              Aucun membre du personnel
            </h2>
            <p className="text-gray-500 max-w-md mx-auto">
              Ajoutez un membre ci-dessus en indiquant son email Baraka.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {staff.map((member) => {
              const name = memberName(member);

              return (
                <div
                  key={member.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6"
                >
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-green-50 text-green-600 font-bold flex items-center justify-center text-lg uppercase">
                      {name.slice(0, 1)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-bold text-gray-900 truncate">{name}</h2>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
                          member.user.isVerified ? 'text-green-600' : 'text-orange-600'
                        }`}
                      >
                        <ShieldCheck size={12} />
                        {member.user.isVerified ? 'Vérifié' : 'En attente'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-gray-600 mb-4">
                    <p className="flex items-center gap-2 truncate">
                      <Mail size={16} className="text-gray-400 shrink-0" />
                      {member.user.email}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone size={16} className="text-gray-400 shrink-0" />
                      {member.user.phone ?? 'Téléphone non renseigné'}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(member)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200"
                    >
                      <Edit2 size={16} /> Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(member)}
                      disabled={busyId === member.id}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-red-50 text-red-600 font-semibold hover:bg-red-100 disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
