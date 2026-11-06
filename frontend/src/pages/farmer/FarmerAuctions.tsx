
import React, { useCallback, useEffect, useState } from 'react';
import {
  auctionsApi,
  type Auction,
  type AuctionCreate,
} from '../../api/client';
import { useAuth } from '../../stores/auth';
import i18n from '../../i18n';

const emptyForm: AuctionCreate = {
  crop_name: '',
  quantity: 0,
  unit: 'kg',
  starting_price: 0,
  start_time: '',
  end_time: '',
};

const getErrorMessage = (error: unknown, fallback: string): string => {
  const err = error as {
    detail?: unknown;
    message?: string;
  };

  if (typeof err?.detail === 'string') return err.detail;

  if (Array.isArray(err?.detail)) {
    return err.detail
      .map((item: any) =>
        typeof item?.msg === 'string' ? item.msg : String(item)
      )
      .join(', ');
  }

  return err?.message || fallback;
};

const FarmerAuctions: React.FC = () => {
  const { user } = useAuth();

  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<AuctionCreate>({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  // Fetch farmer's auctions
  const fetchAuctions = useCallback(async () => {
    setLoading(true);

    try {
      const data = await auctionsApi.list();

      const allAuctions = data?.items ?? [];

      // Display only auctions belonging to the logged-in farmer
      const mine = allAuctions.filter(
        auction => auction.seller_id === user?.id
      );

      setAuctions(mine);
      setError(null);
    } catch (err) {
      setError(
        getErrorMessage(err, 'Failed to load auctions.')
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id !== undefined) {
      void fetchAuctions();
    } else {
      setLoading(false);
    }
  }, [fetchAuctions, user?.id]);

  // Handle form inputs
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;

    setForm(prev => ({
      ...prev,
      [name]:
        name === 'quantity' || name === 'starting_price'
          ? value === ''
            ? 0
            : Number(value)
          : value,
    }));
  };

  // Close form
  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setForm({ ...emptyForm });
  };

  // Create auction
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!form.crop_name.trim()) {
      alert('Please enter a crop name.');
      return;
    }

    if (Number(form.quantity) <= 0) {
      alert('Please enter a valid quantity.');
      return;
    }

    if (Number(form.starting_price) < 0) {
      alert('Please enter a valid starting price.');
      return;
    }

    const startDate = new Date(form.start_time);
    const endDate = new Date(form.end_time);

    if (
      !form.start_time ||
      !form.end_time ||
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      alert('Please select valid auction dates.');
      return;
    }

    if (endDate <= startDate) {
      alert('Auction end time must be after start time.');
      return;
    }

    setSaving(true);

    try {
      await auctionsApi.create({
        ...form,
        crop_name: form.crop_name.trim(),
        quantity: Number(form.quantity),
        starting_price: Number(form.starting_price),
        expected_price: form.expected_price
          ? Number(form.expected_price)
          : undefined,
      });

      setShowForm(false);
      setForm({ ...emptyForm });

      await fetchAuctions();
    } catch (err) {
      alert(
        getErrorMessage(err, 'Failed to create auction.')
      );
    } finally {
      setSaving(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="p-6 text-center">
        {i18n.t('Loading...')}
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-6">
        <p className="text-red-600 mb-3">{error}</p>

        <button
          onClick={() => void fetchAuctions()}
          className="bg-green-600 text-white px-4 py-2 rounded-lg"
        >
          {i18n.t('Retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">

      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold">
            {i18n.t('My Auctions')}
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            {auctions.length} {i18n.t('auctions found')}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => void fetchAuctions()}
            className="border px-3 py-2 rounded-lg hover:bg-gray-50"
          >
            {i18n.t('Refresh')}
          </button>

          <button
            onClick={() => {
              setForm({ ...emptyForm });
              setShowForm(true);
            }}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            + {i18n.t('Create Auction')}
          </button>
        </div>
      </div>

      {/* Empty state */}
      {auctions.length === 0 ? (
        <div className="bg-white border rounded-xl p-8 text-center">
          <h3 className="text-lg font-semibold mb-2">
            {i18n.t('No auctions yet.')}
          </h3>

          <p className="text-gray-500 mb-4">
            {i18n.t('Create your first crop auction.')}
          </p>

          <button
            onClick={() => setShowForm(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg"
          >
            {i18n.t('Create Auction')}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white border rounded-xl">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border px-3 py-3 text-left">
                  {i18n.t('Crop')}
                </th>

                <th className="border px-3 py-3 text-left">
                  {i18n.t('Quantity')}
                </th>

                <th className="border px-3 py-3 text-left">
                  {i18n.t('Starting Price')}
                </th>

                <th className="border px-3 py-3 text-left">
                  {i18n.t('Highest Bid')}
                </th>

                <th className="border px-3 py-3 text-left">
                  {i18n.t('Bids')}
                </th>

                <th className="border px-3 py-3 text-left">
                  {i18n.t('Status')}
                </th>

                <th className="border px-3 py-3 text-left">
                  {i18n.t('Ends')}
                </th>
              </tr>
            </thead>

            <tbody>
              {auctions.map(auction => (
                <tr
                  key={auction.id}
                  className="hover:bg-gray-50"
                >
                  <td className="border px-3 py-3 font-medium">
                    {auction.crop_name}
                  </td>

                  <td className="border px-3 py-3">
                    {auction.quantity} {auction.unit}
                  </td>

                  <td className="border px-3 py-3">
                    ₹{Number(auction.starting_price).toLocaleString('en-IN')}
                  </td>

                  <td className="border px-3 py-3">
                    {auction.highest_bid != null
                      ? `₹${Number(auction.highest_bid).toLocaleString('en-IN')}`
                      : '—'}
                  </td>

                  <td className="border px-3 py-3">
                    {auction.bid_count ?? 0}
                  </td>

                  <td className="border px-3 py-3">
                    <span className="px-2 py-1 rounded bg-gray-100 text-gray-700">
                      {auction.status}
                    </span>
                  </td>

                  <td className="border px-3 py-3">
                    {auction.end_time
                      ? new Date(auction.end_time).toLocaleString()
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Auction Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">

            <h3 className="text-xl font-semibold mb-5">
              {i18n.t('Create Auction')}
            </h3>

            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Crop name')}
                </label>

                <input
                  required
                  name="crop_name"
                  value={form.crop_name}
                  onChange={handleChange}
                  placeholder={i18n.t('Crop name')}
                  className="border rounded-lg w-full p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Quantity')}
                </label>

                <input
                  required
                  type="number"
                  min="0.01"
                  step="any"
                  name="quantity"
                  value={form.quantity}
                  onChange={handleChange}
                  placeholder={i18n.t('Quantity')}
                  className="border rounded-lg w-full p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Unit')}
                </label>

                <input
                  required
                  name="unit"
                  value={form.unit}
                  onChange={handleChange}
                  placeholder="kg / quintal"
                  className="border rounded-lg w-full p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Starting price')}
                </label>

                <input
                  required
                  type="number"
                  min="0"
                  step="any"
                  name="starting_price"
                  value={form.starting_price}
                  onChange={handleChange}
                  placeholder="₹"
                  className="border rounded-lg w-full p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Location')}
                </label>

                <input
                  name="location"
                  value={form.location ?? ''}
                  onChange={handleChange}
                  placeholder={i18n.t('Location')}
                  className="border rounded-lg w-full p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Start Time')}
                </label>

                <input
                  required
                  type="datetime-local"
                  name="start_time"
                  value={form.start_time}
                  onChange={handleChange}
                  className="border rounded-lg w-full p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('End Time')}
                </label>

                <input
                  required
                  type="datetime-local"
                  name="end_time"
                  value={form.end_time}
                  onChange={handleChange}
                  className="border rounded-lg w-full p-2"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="border px-4 py-2 rounded-lg"
                >
                  {i18n.t('Cancel')}
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg"
                >
                  {saving
                    ? i18n.t('Saving...')
                    : i18n.t('Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FarmerAuctions;
