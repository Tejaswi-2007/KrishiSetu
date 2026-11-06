
import React, { useCallback, useEffect, useState } from 'react';
import { listingsApi, type Listing } from '../../api/client';
import i18n from '../../i18n';

// Default listing form values
const emptyListing: Partial<Listing> = {
  crop_name: '',
  quantity: 0,
  unit: 'kg',
  asking_price: 0,
  price_currency: 'INR',
  delivery_preference: 'Pickup',
  negotiability: 'negotiable',
  status: 'ACTIVE',
};

// Safely extract API error messages
const getErrorMessage = (error: unknown, fallback: string): string => {
  const err = error as {
    detail?: unknown;
    message?: string;
  };

  if (typeof err?.detail === 'string') {
    return err.detail;
  }

  if (Array.isArray(err?.detail)) {
    return err.detail
      .map((item: any) =>
        typeof item?.msg === 'string' ? item.msg : String(item)
      )
      .join(', ');
  }

  if (err?.detail && typeof err.detail === 'object') {
    return JSON.stringify(err.detail);
  }

  return err?.message || fallback;
};

const MyListings: React.FC = () => {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [form, setForm] = useState<Partial<Listing>>(emptyListing);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Load farmer's listings
  const fetchListings = useCallback(async () => {
    setLoading(true);

    try {
      const data = await listingsApi.my();
      setListings(data?.items ?? []);
      setError(null);
    } catch (err) {
      setError(
        getErrorMessage(err, 'Failed to load your crop listings.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

  // Open create form
  const openCreate = () => {
    setForm({ ...emptyListing });
    setEditing(null);
    setShowForm(true);
  };

  // Open edit form
  const openEdit = (listing: Listing) => {
    setForm({ ...listing });
    setEditing(listing);
    setShowForm(true);
  };

  // Close form
  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditing(null);
    setForm({ ...emptyListing });
  };

  // Handle form changes
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setForm(prev => ({
      ...prev,
      [name]:
        name === 'quantity' || name === 'asking_price'
          ? value === ''
            ? ''
            : Number(value)
          : value,
    }));
  };

  // Create or update listing
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form.crop_name?.trim()) {
      alert('Please enter a crop name.');
      return;
    }

    if (!form.quantity || Number(form.quantity) <= 0) {
      alert('Please enter a valid quantity.');
      return;
    }

    if (form.asking_price === undefined || Number(form.asking_price) < 0) {
      alert('Please enter a valid asking price.');
      return;
    }

    setSaving(true);

    try {
      const payload: Partial<Listing> = {
        ...form,
        crop_name: form.crop_name.trim(),
        quantity: Number(form.quantity),
        asking_price: Number(form.asking_price),
      };

      if (editing) {
        await listingsApi.update(editing.id, payload);
      } else {
        await listingsApi.create(payload);
      }

      setShowForm(false);
      setEditing(null);
      setForm({ ...emptyListing });

      await fetchListings();
    } catch (err) {
      alert(
        getErrorMessage(err, 'Failed to save crop listing.')
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete listing
  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      i18n.t('Are you sure you want to delete this listing?')
    );

    if (!confirmed) return;

    setDeletingId(id);

    try {
      await listingsApi.delete(id);
      await fetchListings();
    } catch (err) {
      alert(getErrorMessage(err, 'Failed to delete listing.'));
    } finally {
      setDeletingId(null);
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
          onClick={() => void fetchListings()}
          className="bg-green-600 text-white px-4 py-2 rounded"
        >
          {i18n.t('Retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold">
            {i18n.t('My Crop Listings')}
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            {listings.length} {i18n.t('listings found')}
          </p>
        </div>

        <button
          onClick={openCreate}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
        >
          + {i18n.t('Create New Listing')}
        </button>
      </div>

      {/* Empty state */}
      {listings.length === 0 ? (
        <div className="bg-white border rounded-lg p-8 text-center">
          <h3 className="text-lg font-semibold mb-2">
            {i18n.t('No listings found.')}
          </h3>
          <p className="text-gray-500 mb-4">
            {i18n.t('Create your first crop listing.')}
          </p>
          <button
            onClick={openCreate}
            className="bg-green-600 text-white px-4 py-2 rounded-lg"
          >
            {i18n.t('Create New Listing')}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white border rounded-lg">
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
                  {i18n.t('Price')}
                </th>
                <th className="border px-3 py-3 text-left">
                  {i18n.t('Status')}
                </th>
                <th className="border px-3 py-3 text-center">
                  {i18n.t('Actions')}
                </th>
              </tr>
            </thead>

            <tbody>
              {listings.map(listing => (
                <tr key={listing.id} className="hover:bg-gray-50">
                  <td className="border px-3 py-3 font-medium">
                    {listing.crop_name}
                  </td>

                  <td className="border px-3 py-3">
                    {listing.quantity} {listing.unit}
                  </td>

                  <td className="border px-3 py-3">
                    ₹{Number(listing.asking_price).toLocaleString('en-IN')}
                  </td>

                  <td className="border px-3 py-3">
                    <span className="px-2 py-1 rounded bg-gray-100 text-gray-700">
                      {listing.status}
                    </span>
                  </td>

                  <td className="border px-3 py-3">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => openEdit(listing)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded"
                      >
                        {i18n.t('Edit')}
                      </button>

                      <button
                        onClick={() => void handleDelete(listing.id)}
                        disabled={deletingId === listing.id}
                        className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-3 py-1 rounded"
                      >
                        {deletingId === listing.id
                          ? i18n.t('Deleting...')
                          : i18n.t('Delete')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <h3 className="text-xl font-semibold mb-5">
              {editing
                ? i18n.t('Edit Listing')
                : i18n.t('Create Listing')}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Crop name')}
                </label>
                <input
                  required
                  name="crop_name"
                  value={form.crop_name ?? ''}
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
                  min="0.01"
                  step="any"
                  type="number"
                  name="quantity"
                  value={form.quantity ?? ''}
                  onChange={handleChange}
                  placeholder={i18n.t('Quantity')}
                  className="border rounded-lg w-full p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Unit')}
                </label>
                <select
                  name="unit"
                  value={form.unit ?? 'kg'}
                  onChange={handleChange}
                  className="border rounded-lg w-full p-2"
                >
                  <option value="kg">Kilogram (kg)</option>
                  <option value="quintal">Quintal</option>
                  <option value="ton">Ton</option>
                  <option value="piece">Piece</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Asking price')}
                </label>
                <input
                  required
                  min="0"
                  step="any"
                  type="number"
                  name="asking_price"
                  value={form.asking_price ?? ''}
                  onChange={handleChange}
                  placeholder={i18n.t('Asking price')}
                  className="border rounded-lg w-full p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Currency')}
                </label>
                <select
                  name="price_currency"
                  value={form.price_currency ?? 'INR'}
                  onChange={handleChange}
                  className="border rounded-lg w-full p-2"
                >
                  <option value="INR">INR (₹)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Delivery preference')}
                </label>
                <select
                  name="delivery_preference"
                  value={form.delivery_preference ?? 'Pickup'}
                  onChange={handleChange}
                  className="border rounded-lg w-full p-2"
                >
                  <option value="Pickup">Pickup</option>
                  <option value="Delivery">Delivery</option>
                  <option value="Both">Both</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Negotiability')}
                </label>
                <select
                  name="negotiability"
                  value={form.negotiability ?? 'negotiable'}
                  onChange={handleChange}
                  className="border rounded-lg w-full p-2"
                >
                  <option value="negotiable">Negotiable</option>
                  <option value="fixed">Fixed price</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {i18n.t('Status')}
                </label>
                <select
                  name="status"
                  value={form.status ?? 'ACTIVE'}
                  onChange={handleChange}
                  className="border rounded-lg w-full p-2"
                >
                  <option value="ACTIVE">Active (Live in Marketplace)</option>
                  <option value="DRAFT">Draft (Hidden)</option>
                  <option value="SOLD">Sold</option>
                </select>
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
                    : i18n.t('Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyListings;
