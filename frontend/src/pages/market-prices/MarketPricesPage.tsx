
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../stores/auth';

interface Price {
  id: number;
  crop_name: string;
  variety?: string | null;
  market_name: string;
  district?: string | null;
  state?: string | null;
  min_price?: number | string | null;
  max_price?: number | string | null;
  modal_price?: number | string | null;
  price_unit: string;
  currency: string;
  reporting_date: string;
  source_name?: string | null;
  freshness?: string | null;
}

interface PriceResponse {
  items: Price[];
  total: number;
  page: number;
  page_size: number;
}

interface Filters {
  crop: string;
  district: string;
  state: string;
  market: string;
}

const EMPTY_FILTERS: Filters = {
  crop: '',
  district: '',
  state: '',
  market: '',
};

const CROPS = ['Papaya', 'Banana', 'Wheat', 'Cotton', 'Bajra', 'Jowar'];

const money = (value: number | string | null | undefined) => {
  if (value == null || value === '') return '—';
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `₹${amount.toLocaleString('en-IN')}`
    : '—';
};

const formatDate = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN');
};

export default function MarketPricesPage() {
  const { user } = useAuth();

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [prices, setPrices] = useState<PriceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [syncMessage, setSyncMessage] = useState('');
  const [searched, setSearched] = useState(false);

  const loadPrices = useCallback(async (selected: Filters) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);

    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      page: '1',
      page_size: '100',
    });

    if (selected.crop.trim()) {
      params.set('crop_name', selected.crop.trim());
    }
    if (selected.district.trim()) {
      params.set('district', selected.district.trim());
    }
    if (selected.state.trim()) {
      params.set('state', selected.state.trim());
    }
    if (selected.market.trim()) {
      params.set('market_name', selected.market.trim());
    }

    try {
      const response = await fetch(
        `/api/v1/market-prices?${params.toString()}`,
        { signal: controller.signal }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          typeof result.detail === 'string'
            ? result.detail
            : `Market API error: ${response.status}`
        );
      }

      setPrices(result);
      setSearched(true);
    } catch (err) {
      setError(
        err instanceof Error && err.name === 'AbortError'
          ? 'Market price request timed out. Check whether the backend is running and try again.'
          : err instanceof Error
            ? err.message
            : 'Unable to load market prices.'
      );
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
      setInitialLoading(false);
    }
  }, []);

  // Load all available records only once on page opening.
  useEffect(() => {
    void loadPrices(EMPTY_FILTERS);
  }, [loadPrices]);

  const updateFilter = (key: keyof Filters, value: string) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const search = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void loadPrices(filters);
  };

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    void loadPrices(EMPTY_FILTERS);
  };

  const comparisonGroups = useMemo(() => {
    const groups = new Map<string, Price[]>();

    (prices?.items ?? []).forEach((item) => {
      const key = item.crop_name.toLowerCase();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(item);
    });

    return Array.from(groups.values());
  }, [prices]);

  async function syncOfficialSource() {
    setSyncing(true);
    setSyncMessage('');
    setError('');

    try {
      const response = await fetch(
        '/api/v1/market-prices/sync?limit=500',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
          },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.detail || `Sync failed (${response.status})`);
      }

      setSyncMessage(
        `Sync complete: ${result.inserted ?? 0} inserted, ${result.updated ?? 0} updated, ${result.skipped ?? 0} skipped.`
      );

      await loadPrices(filters);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Official sync failed.');
    } finally {
      setSyncing(false);
    }
  }

  const items = prices?.items ?? [];

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">

      <header className="rounded-2xl bg-gradient-to-r from-green-950 to-emerald-700 p-6 text-white">
        <p className="text-sm font-semibold uppercase tracking-widest text-green-200">
          KrishiSetu • Verified market data
        </p>
        <h1 className="mt-2 text-3xl font-bold">Market Prices</h1>
        <p className="mt-2 max-w-3xl text-green-50">
          Find crop prices in your district, compare different mandis
          and make informed selling decisions using source-linked data.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <span className="rounded-full bg-white/15 px-4 py-2 text-sm">
            {prices?.total ?? 0} database records
          </span>
        </div>
      </header>

      {user?.role === 'admin' && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
          <div>
            <h2 className="font-semibold">Official Agmarknet sync</h2>
            <p className="text-sm text-gray-600">
              Requires DATA_GOV_IN_API_KEY in backend environment.
            </p>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={() => void syncOfficialSource()}
            className="rounded-lg bg-green-800 px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {syncing ? 'Syncing...' : 'Sync official prices'}
          </button>
        </section>
      )}

      {syncMessage && (
        <div role="status" className="rounded-lg bg-green-50 p-4 text-green-800">
          {syncMessage}
        </div>
      )}

      <section className="space-y-4 rounded-xl border bg-white p-5">
        <div>
          <h2 className="text-xl font-bold">Find prices in your region</h2>
          <p className="text-sm text-gray-500">
            Select a crop and enter your location to search matching mandi records.
          </p>
        </div>

        <form onSubmit={search} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={filters.crop}
            onChange={(e) => updateFilter('crop', e.target.value)}
            className="min-w-0 rounded-lg border p-3"
          >
            <option value="">All crops</option>
            {CROPS.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>

          <input
            value={filters.district}
            onChange={(e) => updateFilter('district', e.target.value)}
            placeholder="District (e.g. Dhule)"
            className="min-w-0 rounded-lg border p-3"
          />

          <input
            value={filters.state}
            onChange={(e) => updateFilter('state', e.target.value)}
            placeholder="State (e.g. Maharashtra)"
            className="min-w-0 rounded-lg border p-3"
          />

          <input
            value={filters.market}
            onChange={(e) => updateFilter('market', e.target.value)}
            placeholder="Specific mandi (optional)"
            className="min-w-0 rounded-lg border p-3"
          />

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-green-800 px-5 py-3 font-semibold text-white hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Searching...' : 'Search prices'}
          </button>

          <button
            type="button"
            onClick={clearFilters}
            disabled={loading}
            className="rounded-lg border px-5 py-3 font-semibold hover:bg-gray-50 disabled:opacity-50"
          >
            Clear filters
          </button>
        </form>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          {error}
          <button
            type="button"
            onClick={() => void loadPrices(filters)}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {initialLoading || loading ? (
        <div className="rounded-xl border bg-white p-10 text-center">
          Loading market prices...
        </div>
      ) : (
        <>
          {items.length > 0 ? (
            <>
              <section className="space-y-4">
                <h2 className="text-2xl font-bold">Mandi-wise comparison</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {comparisonGroups.map((group) => (
                    <article key={group[0].crop_name} className="rounded-xl border bg-white p-5">
                      <h3 className="font-bold text-lg">{group[0].crop_name}</h3>
                      <div className="mt-3 space-y-3">
                        {group.slice().sort(
                          (a, b) => Number(b.modal_price ?? 0) - Number(a.modal_price ?? 0)
                        ).slice(0, 5).map((item) => (
                          <div key={item.id} className="flex justify-between gap-3 border-t pt-3">
                            <div>
                              <p className="font-semibold">{item.market_name}</p>
                              <p className="text-xs text-gray-500">
                                {item.district || '—'}{item.state ? `, ${item.state}` : ''}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-green-800">{money(item.modal_price)}</p>
                              <p className="text-xs text-gray-500">per {item.price_unit}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section className="overflow-x-auto rounded-xl border bg-white">
                <div className="border-b p-4 font-semibold">
                  {prices?.total ?? 0} matching database records
                </div>
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Crop', 'Mandi', 'District', 'Min', 'Modal', 'Max', 'Unit', 'Reporting date', 'Freshness', 'Source'].map((heading) => (
                        <th key={heading} className="whitespace-nowrap p-3">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} className="border-t hover:bg-gray-50">
                        <td className="p-3 font-semibold">{item.crop_name}</td>
                        <td className="p-3">{item.market_name}</td>
                        <td className="p-3">{item.district || '—'}, {item.state || ''}</td>
                        <td className="p-3">{money(item.min_price)}</td>
                        <td className="p-3 font-bold text-green-800">{money(item.modal_price)}</td>
                        <td className="p-3">{money(item.max_price)}</td>
                        <td className="p-3">{item.currency || 'INR'} / {item.price_unit}</td>
                        <td className="p-3">{formatDate(item.reporting_date)}</td>
                        <td className="p-3">{item.freshness || 'Not specified'}</td>
                        <td className="p-3">{item.source_name || 'Unspecified'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </>
          ) : (
            <section className="rounded-xl border border-dashed bg-white p-8 text-center">
              <h2 className="text-xl font-bold">No matching mandi records found</h2>
              <p className="mx-auto mt-2 max-w-2xl text-gray-600">
                No saved official price record matches the selected crop and region.
                Try removing the specific mandi filter or changing the district.
                We will not substitute an invented price.
              </p>
              <div className="mt-5 flex justify-center gap-3 flex-wrap">
                <a
                  href="https://agmarknet.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-green-800 px-5 py-3 font-semibold text-white"
                >
                  Search Agmarknet ↗
                </a>
                <a
                  href="https://www.data.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border px-5 py-3 font-semibold"
                >
                  data.gov.in ↗
                </a>
              </div>
            </section>
          )}
        </>
      )}

      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-bold text-lg">Official market information</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href="https://agmarknet.gov.in/" target="_blank" rel="noopener noreferrer" className="rounded-lg border px-4 py-2 text-sm font-semibold text-green-800">
            Agmarknet ↗
          </a>
          <a href="https://www.data.gov.in/" target="_blank" rel="noopener noreferrer" className="rounded-lg border px-4 py-2 text-sm font-semibold text-green-800">
            Government Data ↗
          </a>
        </div>
      </section>
    </main>
  );
}
