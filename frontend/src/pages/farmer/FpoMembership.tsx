import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import i18n from '../../i18n';

interface FPO { id: number; org_name: string; district?: string; state?: string; is_verified?: boolean; }
interface Membership { id: number; fpo_id: number; fpo_name?: string; is_active?: boolean; joined_at: string; role?: string; }

const FpoMembership: React.FC = () => {
  const [fpos, setFpos] = useState<FPO[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState<number | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [fpoList, myMemberships] = await Promise.all([
        api.get<FPO[]>('/fpo/fpos'),
        api.get<Membership[]>('/fpo/memberships/my'),
      ]);
      setFpos(fpoList);
      setMemberships(myMemberships);
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Failed to load FPO data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const isMember = (fpoId: number) => memberships.some(m => m.fpo_id === fpoId);

  const handleJoin = async (fpoId: number) => {
    setJoining(fpoId);
    try {
      await api.post(`/fpo/memberships/join/${fpoId}`);
      await fetchData();
    } catch (e: any) {
      alert(e?.message || 'Failed to join FPO');
    } finally {
      setJoining(null);
    }
  };

  const handleLeave = async (membershipId: number) => {
    if (!window.confirm('Are you sure you want to leave this FPO?')) return;
    try {
      await api.delete(`/fpo/memberships/${membershipId}`);
      await fetchData();
    } catch (e: any) {
      alert(e?.message || 'Failed to leave FPO');
    }
  };

  if (loading) return <p className="p-4">{i18n.t('Loading...')}</p>;
  if (error) return <p className="p-4 text-red-600">{error}</p>;

  const getMembership = (fpoId: number) => memberships.find(m => m.fpo_id === fpoId);

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">FPO Membership</h2>

      {memberships.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-2">My Memberships</h3>
          <div className="space-y-2">
            {memberships.map(m => (
              <div key={m.id} className="border rounded p-3 bg-green-50 flex justify-between items-center">
                <div>
                  <p className="font-medium">{m.fpo_name}</p>
                  <p className="text-sm text-gray-500">Joined: {new Date(m.joined_at).toLocaleDateString()}</p>
                  {m.role && <p className="text-sm text-gray-500">Role: {m.role}</p>}
                </div>
                <button
                  onClick={() => handleLeave(m.id)}
                  className="bg-red-500 text-white px-3 py-1 rounded text-sm"
                >
                  Leave
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <h3 className="text-lg font-semibold mb-2">Available FPOs</h3>
      {fpos.length === 0 ? (
        <p>No FPOs available to join.</p>
      ) : (
        <div className="space-y-3">
          {fpos.map(fpo => {
            const membership = getMembership(fpo.id);
            return (
              <div key={fpo.id} className="border rounded p-3 bg-white flex justify-between items-center">
                <div>
                  <p className="font-semibold">{fpo.org_name}</p>
                  <p className="text-sm text-gray-500">{fpo.district}, {fpo.state}</p>
                  {fpo.is_verified && <span className="text-xs text-green-600">✓ Verified</span>}
                </div>
                {membership ? (
                  <span className="text-sm text-green-600 font-medium">Member</span>
                ) : (
                  <button
                    onClick={() => handleJoin(fpo.id)}
                    disabled={joining === fpo.id}
                    className="bg-green-600 text-white px-3 py-1 rounded text-sm"
                  >
                    {joining === fpo.id ? 'Joining...' : 'Join'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FpoMembership;

