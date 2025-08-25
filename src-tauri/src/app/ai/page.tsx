
import AIEquityChart from "@/components/AIEquityChart";
import AIInsights from "@/components/AIInsights";

async function fetchReports() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/api/ai/reports`, { cache: "no-store" });
  return res.json();
}

export default async function AIPage() {
  const data = await fetchReports();
  const t: number[] = data?.t || [];
  const curves = data?.curves || {};
  const metrics = data?.metrics;

  const series = Object.keys(curves).map((k) => ({ name: k, values: curves[k] }));

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-semibold">AI Walk-Forward Diagnostics</h1>

      {data?.error && (
        <div className="p-3 rounded-lg bg-red-900/40 border border-red-700 text-red-200">
          {data.error}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <AIEquityChart t={t} series={series} />
        </div>
        <div className="space-y-4">
          {metrics && (
            <div className="p-4 rounded-xl bg-neutral-900 text-neutral-100 border border-neutral-700">
              <h3 className="font-semibold mb-2">Model Metrics</h3>
              <div className="text-sm space-y-1">
                {"n_rows" in metrics && <div>Rows: <b>{metrics.n_rows}</b></div>}
                {"n_features" in metrics && <div>Features: <b>{metrics.n_features}</b></div>}
                {metrics.classifier?.auc != null && <div>AUC: <b>{metrics.classifier.auc.toFixed(3)}</b></div>}
                {metrics.regressor?.rmse != null && <div>RMSE: <b>{metrics.regressor.rmse.toFixed(2)}</b></div>}
              </div>
            </div>
          )}
          <div className="p-4 rounded-xl bg-neutral-900 text-neutral-100 border border-neutral-700">
            <AIInsights curves={curves} />
          </div>
        </div>
      </div>
    </div>
  );
}
