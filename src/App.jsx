import { useEffect, useMemo, useState } from "react";
import { formatNumber } from "./utils/formatNumber";

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const responses = await Promise.all([
          fetch("api/branch1.json"),
          fetch("api/branch2.json"),
          fetch("api/branch3.json"),
        ]);

        const branches = await Promise.all(
          responses.map((res) => {
            if (!res.ok) throw new Error(`Failed to load branch data`);
            return res.json();
          })
        );

        const merged = new Map();
        for (const branch of branches) {
          for (const product of branch.products) {
            const revenue = product.unitPrice * product.sold;
            merged.set(
              product.name,
              (merged.get(product.name) ?? 0) + revenue
            );
          }
        }

        const aggregated = Array.from(merged.entries()).map(
          ([name, totalRevenue]) => ({ name, totalRevenue })
        );

        aggregated.sort((a, b) => a.name.localeCompare(b.name));

        if (!cancelled) {
          setProducts(aggregated);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unknown error");
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, query]);

  const totalRevenue = useMemo(
    () => filtered.reduce((sum, p) => sum + p.totalRevenue, 0),
    [filtered]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-600">Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-red-600">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">
          Revenue Aggregator
        </h1>

        <div className="mb-4 flex items-center gap-2">
          <label htmlFor="search" className="text-gray-700 font-medium">
            Search:
          </label>
          <input
            id="search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by product name…"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <table className="w-full bg-white rounded-lg shadow-sm overflow-hidden">
          <thead>
            <tr className="bg-gray-200 text-left">
              <th className="px-4 py-3 font-semibold text-gray-700">
                Product Name
              </th>
              <th className="px-4 py-3 font-semibold text-gray-700 text-right">
                Total Revenue
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => (
              <tr
                key={product.name}
                className="border-t border-gray-200 hover:bg-gray-50"
              >
                <td className="px-4 py-3 text-gray-800">{product.name}</td>
                <td className="px-4 py-3 text-gray-800 text-right tabular-nums">
                  {formatNumber(product.totalRevenue)}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={2}
                  className="px-4 py-6 text-center text-gray-500"
                >
                  No products found.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="bg-gray-100 border-t-2 border-gray-300">
              <td className="px-4 py-3 font-bold text-gray-800">
                Total Revenue
              </td>
              <td className="px-4 py-3 font-bold text-gray-800 text-right tabular-nums">
                {formatNumber(totalRevenue)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export default App;
