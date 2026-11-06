
import React, { useCallback, useEffect, useMemo, useState } from 'react';

interface Listing {
  id: number;
  crop_name?: string;
  crop?: string;
  title?: string;
  quantity?: number | string;
  unit?: string;
  price?: number | string;
  price_per_unit?: number | string;
  district?: string;
  state?: string;
  location?: string;
  status?: string;
}

interface ListingResponse {
  items?: Listing[];
  total?: number;
}

export default function TraderDashboard() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        '/api/v1/listings?page=1&page_size=20'
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof result.detail === 'string'
            ? result.detail
            : `Unable to load listings (${response.status})`
        );
      }

      const records: Listing[] = Array.isArray(result)
        ? result
        : (result.items ?? []);

      setListings(records);
      setTotal(result.total ?? records.length);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load marketplace'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const filteredListings = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return listings;

    return listings.filter((item) =>
      [
        item.crop_name,
        item.crop,
        item.title,
        item.district,
        item.state,
        item.location,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [listings, search]);

  const getCrop = (item: Listing) =>
    item.crop_name || item.crop || item.title || 'Crop listing';

  const getLocation = (item: Listing) =>
    item.location ||
    [item.district, item.state].filter(Boolean).join(', ') ||
    'Location unavailable';

  const getPrice = (item: Listing) => {
    const value = item.price_per_unit ?? item.price;
    if (value == null) return 'Not specified';

    const amount = Number(value);
    return Number.isFinite(amount)
      ? `₹${amount.toLocaleString('en-IN')}`
      : String(value);
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">

      <header className="rounded-2xl bg-gradient-to-r from-green-950 to-emerald-700 p-6 text-white">
        <p className="text-sm font-semibold uppercase tracking-widest text-green-200">
          KrishiSetu • Business Portal
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Trader Dashboard
        </h1>

        <p className="mt-2 text-green-50">
          Discover agricultural produce, explore farmer listings
          and participate in the marketplace.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Available listings</p>
          <p className="mt-2 text-3xl font-bold text-green-800">
            {loading ? '...' : total}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Listings loaded</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {loading ? '...' : listings.length}
          </p>
        </div>
      </section>

      <section className="rounded-xl border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Farmer Crop Listings</h2>
            <p className="text-sm text-gray-500">
              Browse available produce from the marketplace.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadListings()}
            disabled={loading}
            className="rounded-lg border border-green-800 px-4 py-2 font-semibold text-green-800 disabled:opacity-50"
          >
            {loading ? 'Loading...' : '↻ Refresh'}
          </button>
        </div>

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search crop, district or location..."
          className="mt-5 w-full rounded-lg border p-3 outline-none focus:border-green-700"
        />
      </section>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadListings()}
            className="mt-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border bg-white p-10 text-center text-gray-600">
          Loading marketplace listings...
        </div>
      ) : filteredListings.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredListings.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold text-gray-900">
                  {getCrop(item)}
                </h3>

                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                  {item.status || 'Listed'}
                </span>
              </div>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-gray-500">Quantity</span>
                  <span className="font-semibold">
                    {item.quantity ?? 'Not specified'} {item.unit || ''}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-gray-500">Asking price</span>
                  <span className="font-semibold text-green-800">
                    {getPrice(item)}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-gray-500">Location</span>
                  <span className="text-right font-medium">
                    {getLocation(item)}
                  </span>
                </div>
              </div>

              <div className="mt-5 border-t pt-4">
                <p className="text-xs text-gray-500">
                  Listing ID: #{item.id}
                </p>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="rounded-xl border border-dashed bg-white p-10 text-center">
          <h3 className="text-xl font-bold">No listings found</h3>
          <p className="mt-2 text-sm text-gray-500">
            {search
              ? 'Try another crop or location.'
              : 'No farmer crop listings are currently available.'}
          </p>
        </section>
      )}
    </main>
  );
}
