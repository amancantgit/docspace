import { LogOut } from 'lucide-react';
import { Avatar, Button, formatDate } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Profile() {
  const { user, logout } = useAuth();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Account</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-6 flex items-center gap-4">
          <Avatar name={user.name} size={56} />
          <div>
            <p className="text-lg font-semibold text-slate-900">{user.name}</p>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
        </div>
        <dl className="divide-y divide-slate-100 text-sm">
          <div className="flex justify-between py-3"><dt className="text-slate-500">Name</dt><dd>{user.name}</dd></div>
          <div className="flex justify-between py-3"><dt className="text-slate-500">Email</dt><dd>{user.email}</dd></div>
          <div className="flex justify-between py-3"><dt className="text-slate-500">Member since</dt><dd>{formatDate(user.createdAt)}</dd></div>
        </dl>
        <Button variant="secondary" onClick={logout} className="mt-6"><LogOut size={16} /> Log out</Button>
      </div>
    </div>
  );
}
