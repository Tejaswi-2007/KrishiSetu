
import { useCallback, useEffect, useState } from 'react';

interface NewsItem {
    id: number;
    title: string;
    summary: string;
    source_name: string;
    source_url: string;
    published_at?: string | null;
    category?: string;
}

interface ResponseData {
    items: NewsItem[];
    total: number;
    note?: string;
    categories?: string[];
    sync_status?: {
        synced?: number;
        cached?: boolean;
        warning?: string;
    } | null;
}

const DEMO_NEWS = [
    {
        id: 'demo-1',
        category: 'Agriculture',
        title: 'Modern Farming Practices for Better Crop Productivity',
        summary:
            'Explore how soil testing, crop rotation, quality seeds and efficient farm management practices can support better agricultural productivity.',
        source: 'KrishiSetu Demo',
    },
    {
        id: 'demo-2',
        category: 'Government Schemes',
        title: 'Understanding Government Support for Farmers',
        summary:
            'A demonstration article explaining how farmers can stay informed about agricultural assistance programmes, eligibility and official application processes.',
        source: 'KrishiSetu Demo',
    },
    {
        id: 'demo-3',
        category: 'Market Updates',
        title: 'Why Mandi Price Comparison Matters Before Selling Crops',
        summary:
            'Compare prices across nearby mandis, check the reporting date and understand market demand before making a crop-selling decision.',
        source: 'KrishiSetu Demo',
    },
];

export default function NewsPage() {
    const [q, setQ] = useState('');
    const [data, setData] = useState<ResponseData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const params = new URLSearchParams();

            if (q.trim()) {
                params.set('q', q.trim());
            }

            if (selectedCategory !== 'All') {
                params.set('category', selectedCategory);
            }

            params.set('page', '1');
            params.set('page_size', '30');
            params.set('refresh', 'true');

            const response = await fetch(
                `/api/v1/content/resources/news?${params.toString()}`
            );

            if (!response.ok) {
                throw new Error(`Could not load news (${response.status})`);
            }

            setData(await response.json());
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Could not load news'
            );
        } finally {
            setLoading(false);
        }
    }, [q, selectedCategory]);

    useEffect(() => {
        void load();
    }, [load]);

    const categories = [
        'All',
        'Agriculture',
        'Government Schemes',
        'Farmers',
        'Market Updates',
    ];

    const realNews = data?.items ?? [];

    const demoNews = DEMO_NEWS.filter((item) => {
        const matchesCategory =
            selectedCategory === 'All' ||
            item.category === selectedCategory;

        const searchText =
            `${item.title} ${item.summary} ${item.category}`.toLowerCase();

        const matchesSearch =
            !q.trim() || searchText.includes(q.trim().toLowerCase());

        return matchesCategory && matchesSearch;
    });

    return (
        <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">

            {/* Header */}
            <header className="rounded-2xl bg-gradient-to-r from-green-950 to-emerald-700 p-6 text-white">
                <p className="text-sm uppercase tracking-widest text-green-200">
                    Agriculture Updates
                </p>

                <h1 className="mt-2 text-3xl font-bold">
                    Agricultural News
                </h1>

                <p className="mt-2 max-w-3xl text-green-50">
                    Stay informed about agriculture, farmers, government schemes
                    and market developments. Read original articles directly from
                    their publishers.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                    <span className="rounded-full bg-white/15 px-4 py-2 text-sm">
                        Official source-linked news
                    </span>

                    <span className="rounded-full bg-white/15 px-4 py-2 text-sm">
                        PostgreSQL integrated
                    </span>
                </div>
            </header>

            {/* Search */}
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    void load();
                }}
                className="flex gap-2"
            >
                <input
                    value={q}
                    onChange={(event) => setQ(event.target.value)}
                    placeholder="Search agriculture news..."
                    className="min-w-0 flex-1 rounded-lg border p-3 outline-none focus:border-green-700"
                />

                <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-green-800 px-5 font-semibold text-white hover:bg-green-900 disabled:opacity-60"
                >
                    Search
                </button>
            </form>

            {/* Categories */}
            <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                    <button
                        key={category}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className={`rounded-full border px-4 py-2 text-sm font-medium transition ${selectedCategory === category
                            ? 'border-green-800 bg-green-800 text-white'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-green-700'
                            }`}
                    >
                        {category}
                    </button>
                ))}
            </div>

            {/* API status */}
            {error && (
                <div
                    role="alert"
                    className="rounded-lg bg-red-50 p-3 text-red-800"
                >
                    {error}
                </div>
            )}

            {data?.sync_status?.warning && (
                <div
                    role="status"
                    className="rounded-lg bg-amber-50 p-3 text-amber-900"
                >
                    {data.sync_status.warning}
                </div>
            )}

            {/* Actual news */}
            <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            Latest Agriculture News
                        </h2>
                        <p className="text-sm text-gray-500">
                            Articles retrieved from external publishers and saved in PostgreSQL.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => void load()}
                        disabled={loading}
                        className="rounded-lg border border-green-800 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-50 disabled:opacity-60"
                    >
                        {loading ? 'Refreshing...' : '↻ Refresh News'}
                    </button>
                </div>

                {loading ? (
                    <p className="rounded-xl border p-8 text-center text-gray-600">
                        Loading news from backend...
                    </p>
                ) : realNews.length > 0 ? (
                    <>
                        <p className="text-sm text-gray-500">
                            {data?.total ?? realNews.length} source-linked article(s) found
                        </p>

                        <div className="grid gap-4 md:grid-cols-2">
                            {realNews.map((item) => (
                                <article
                                    key={item.id}
                                    className="rounded-xl border bg-white p-5 shadow-sm transition hover:shadow-md"
                                >
                                    <div className="mb-3 flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                                            {item.category || 'Agriculture'}
                                        </span>

                                        <span className="text-xs font-medium text-green-700">
                                            Verified source link
                                        </span>
                                    </div>

                                    <h3 className="text-lg font-bold text-gray-900">
                                        {item.title}
                                    </h3>

                                    <p className="mt-2 text-sm leading-6 text-gray-700">
                                        {item.summary}
                                    </p>

                                    <div className="mt-4 border-t pt-3">
                                        <p className="text-sm text-gray-500">
                                            {item.source_name}
                                        </p>

                                        {item.published_at && (
                                            <p className="mt-1 text-xs text-gray-400">
                                                Published:{' '}
                                                {new Date(item.published_at).toLocaleDateString(
                                                    'en-IN',
                                                    {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric',
                                                    }
                                                )}
                                            </p>
                                        )}

                                        <a
                                            href={item.source_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-4 inline-flex font-semibold text-green-800 underline hover:text-green-950"
                                        >
                                            Read original article ↗
                                        </a>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </>
                ) : (
                    <div className="rounded-xl border border-dashed p-6 text-center">
                        <h3 className="text-lg font-semibold text-gray-800">
                            No live articles available right now
                        </h3>

                        <p className="mt-2 text-sm text-gray-600">
                            The live feed may be temporarily unavailable. Your demo
                            news and trusted external source links remain available.
                        </p>

                        <a
                            href="https://pib.gov.in/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-4 inline-block rounded-lg bg-green-800 px-5 py-3 font-semibold text-white hover:bg-green-900"
                        >
                            Visit Press Information Bureau ↗
                        </a>
                    </div>
                )}
            </section>

            {/* Demo news */}
            <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            Explore Agriculture Updates
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            Sample content to demonstrate the news page layout and categories.
                        </p>
                    </div>

                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                        DEMO CONTENT
                    </span>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {demoNews.map((item) => (
                        <article
                            key={item.id}
                            className="rounded-xl border border-dashed border-amber-300 bg-amber-50/40 p-5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                                    {item.category}
                                </span>

                                <span className="text-xs font-bold text-amber-700">
                                    DEMO
                                </span>
                            </div>

                            <h3 className="mt-4 text-lg font-bold text-gray-900">
                                {item.title}
                            </h3>

                            <p className="mt-3 text-sm leading-6 text-gray-700">
                                {item.summary}
                            </p>

                            <p className="mt-4 border-t border-amber-200 pt-3 text-xs text-gray-500">
                                {item.source} · Illustrative content, not a live news report
                            </p>
                        </article>
                    ))}
                </div>
            </section>

            {/* External source links */}
            <section className="rounded-xl border bg-white p-5">
                <h2 className="text-lg font-bold text-gray-900">
                    Trusted External News Sources
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                    Visit the original websites for the latest official agriculture updates.
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                    <a
                        href="https://pib.gov.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-50"
                    >
                        Press Information Bureau ↗
                    </a>

                    <a
                        href="https://agmarknet.gov.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-50"
                    >
                        Agmarknet ↗
                    </a>

                    <a
                        href="https://www.agriculture.gov.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-50"
                    >
                        Ministry of Agriculture ↗
                    </a>
                </div>
            </section>

        </main>
    );
}
