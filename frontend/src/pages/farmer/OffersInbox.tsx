import React, { useEffect, useState } from 'react';
import { offersApi, type Offer } from '../../api/client';
import i18n from '../../i18n';

const OffersInbox: React.FC = () => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [counterForm, setCounterForm] = useState<{ id: number; price: string; notes: string } | null>(null);
  const [acting, setActing] = useState(false);

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const data = await offersApi.received();
      setOffers(data.items ?? []);
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOffers(); }, []);

  const handleAction = async (id: number, action: 'accept' | 'reject') => {
    setActing(true);
    try {
      await offersApi.action(id, action);
      await fetchOffers();
    } catch (e: any) {
      alert(e?.message || 'Action failed');
    } finally {
      setActing(false);
    }
  };

  const handleCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterForm) return;
    setActing(true);
    try {
      await offersApi.counter(counterForm.id, {
        offered_price: parseFloat(counterForm.price),
        notes: counterForm.notes,
      });
      setCounterForm(null);
      await fetchOffers();
    } catch (e: any) {
      alert(e?.message || 'Counter offer failed');
    } finally {
      setActing(false);
    }
  };

  if (loading) return <p className="p-4">{i18n.t('Loading...')}</p>;
  if (error) return <p className="p-4 text-red-600">{error}</p>;

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">{i18n.t('Offers Inbox')}</h2>
      {offers.length === 0 ? (
        <p>{i18n.t('No offers received yet.')}</p>
      ) : (
        <div className="space-y-4">
          {offers.map(offer => (
            <div key={offer.id} className="border rounded p-4 bg-white shadow-sm">
              <div className="flex justify-between">
                <div>
                  <p className="font-semibold">{offer.listing_crop_name} — {i18n.t('Offer from')} {offer.buyer_name}</p>
                  <p>{i18n.t('Price')}: {offer.offered_price} {offer.currency} / {offer.unit}</p>
                  <p>{i18n.t('Quantity')}: {offer.quantity} {offer.unit}</p>
                  {offer.notes && <p className="text-gray-500 text-sm">{offer.notes}</p>}
                  <span className={`text-xs font-medium px-2 py-0.5 rounded ${offer.status === 'ACCEPTED' ? 'bg-green-100 text-green-700' :
                      offer.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                    }`}>{offer.status}</span>
                </div>
                {offer.status === 'PENDING' && (
                  <div className="flex flex-col gap-2 ml-4">
                    <button
                      onClick={() => handleAction(offer.id, 'accept')}
                      disabled={acting}
                      className="bg-green-600 text-white px-3 py-1 rounded text-sm"
                    >
                      {i18n.t('Accept')}
                    </button>
                    <button
                      onClick={() => handleAction(offer.id, 'reject')}
                      disabled={acting}
                      className="bg-red-500 text-white px-3 py-1 rounded text-sm"
                    >
                      {i18n.t('Reject')}
                    </button>
                    <button
                      onClick={() => setCounterForm({ id: offer.id, price: String(offer.offered_price), notes: '' })}
                      className="bg-blue-500 text-white px-3 py-1 rounded text-sm"
                    >
                      {i18n.t('Counter')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Counter offer modal */}
      {counterForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded w-full max-w-sm">
            <h3 className="text-xl font-semibold mb-3">{i18n.t('Counter Offer')}</h3>
            <form onSubmit={handleCounter} className="space-y-3">
              <input
                required type="number" step="0.01"
                placeholder={i18n.t('Your counter price')}
                value={counterForm.price}
                onChange={e => setCounterForm(prev => prev ? { ...prev, price: e.target.value } : null)}
                className="border w-full p-2 rounded"
              />
              <input
                placeholder={i18n.t('Notes (optional)')}
                value={counterForm.notes}
                onChange={e => setCounterForm(prev => prev ? { ...prev, notes: e.target.value } : null)}
                className="border w-full p-2 rounded"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCounterForm(null)} className="border px-4 py-2 rounded">
                  {i18n.t('Cancel')}
                </button>
                <button type="submit" disabled={acting} className="bg-blue-600 text-white px-4 py-2 rounded">
                  {acting ? i18n.t('Sending...') : i18n.t('Send Counter')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OffersInbox;

