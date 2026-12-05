import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import type { WorkspaceOverview } from './Dashboard';
import { downloadReportCsv, useReport, type ReportSummary, type ReportWindow } from '@/hooks/useReports';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { Bars, Btn, Chip, Icon, LineChart, type IconName } from '@/components/ember/kit';
import { formatCurrency } from '@/lib/utils';
import { StateCard } from '@/components/ember/State';
import '@/styles/ember/reports.css';

const WINDOWS: ReportWindow[] = [30, 60, 90];
const BAR_DAYS = 15;

const dayLabel = (iso: string): string =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).toUpperCase();
/** Whole-percent change, or null when there is nothing to compare against. */
export const change = (now: number, before: number): number | null =>
  before > 0 ? Math.round(((now - before) / before) * 100) : null;
const signed = (pct: number): string => (pct > 0 ? '+' : '') + pct + '%';
/** `count` labels spread evenly across the dates, first and last included. */
export const axis = (dates: string[], count: number): string[] =>
  dates.length < 2 ? dates.map(dayLabel)
    : Array.from({ length: count }, (_, k) => dayLabel(dates[Math.round((k * (dates.length - 1)) / (count - 1))]!));

/**
 * How the shop is doing.
 *
 * Distinct from the dashboard, which answers "what is happening now". This
 * answers the question an owner gets asked by a landlord, a supplier offering
 * terms, or a bank, and until now the only honest answer available in Flowdesk
 * was "open the orders page and count".
 *
 * Every figure is settled money. A report that flatters by counting unverified
 * screenshots is worse than no report at all, because this is the page that
 * gets shown to somebody who will act on it.
 */
export default function ReportsPage(): React.JSX.Element {
  const [days, setDays] = useState<ReportWindow>(30);
  const [downloading, setDownloading] = useState(false);
  const [exportError, setExportError] = useState(false);
  const { data: report, isLoading, isError, refetch } = useReport(days);
  const work = useQuery({ queryKey: ['dashboard', 'overview', days], queryFn: () => apiFetch<WorkspaceOverview>('/dashboard/overview?days=' + days) });

  async function handleDownload(): Promise<void> {
    if (!report) return;
    setDownloading(true);
    setExportError(false);
    try {
      await downloadReportCsv(days, `flowdesk-${report.from}-to-${report.to}.csv`);
    } catch {
      setExportError(true);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="em-page em-rep">
      <div className="em-top">
        <h1>Reports</h1>
        {report && <span className="cnt mono">{dayLabel(report.from)} – {dayLabel(report.to)}</span>}
        <div className="acts">
          <div className="em-seg" role="group" aria-label="Period">
            {WINDOWS.map((option) => (
              <button key={option} type="button" aria-pressed={days === option} onClick={() => setDays(option)}>{option} days</button>
            ))}
          </div>
          <Btn kind="line" sm icon={null} disabled={!report || downloading} onClick={() => void handleDownload()}>
            {downloading ? 'Exporting…' : 'Export'}
          </Btn>
        </div>
      </div>
      {exportError && <p className="err" role="alert">Could not export the report. Try again.</p>}
      {isError && (
        <StateCard error art="chart" code="REPORTS" title="The report could not load"
          actions={<Btn kind="sig" sm icon="right" onClick={() => void refetch()}>Try again</Btn>}>
          Your data is safe. This usually clears up in a minute.
        </StateCard>
      )}
      {isLoading && <div className="card"><SkeletonRows count={4} /></div>}
      {report && <Report report={report} visits={work.data?.visits ?? null} />}
    </div>
  );
}

function Report({ report, visits }: { report: ReportSummary; visits: WorkspaceOverview['visits'] }): React.JSX.Element {
  const [whole, pesewas] = report.revenue.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split('.');
  const revenueChange = change(report.revenue, report.previous.revenue);
  const ordersChange = change(report.orders, report.previous.orders);
  const recent = report.series.slice(-BAR_DAYS);
  const sold = [...report.topProducts].sort((a, b) => b.value - a.value);
  const topValue = sold[0]?.value || 1;

  const tiles: { icon: IconName; value: string; label: string; pct?: number | null }[] = [
    { icon: 'receipt', value: String(report.orders), label: 'Orders received', pct: ordersChange },
    visits
      ? { icon: 'check', value: String(visits.completed), label: 'Completed services' }
      : { icon: 'check', value: String(report.ordersCompleted), label: 'Orders completed' },
    visits
      ? { icon: 'calendar', value: String(visits.missed), label: 'Missed appointments' }
      : { icon: 'chart', value: formatCurrency(report.averageOrderValue), label: report.ordersCancelled > 0 ? `Average order, ${report.ordersCancelled} cancelled left out` : 'Average order' },
  ];

  return (
    <div className="rg">
      <section className="card mi">
        <div className="hd">Money in <span className="rt mono">SETTLED RECEIPTS</span></div>
        <div className="fig">
          <div className="big num"><sup>GHS</sup>{whole}<span>.{pesewas}</span></div>
          {revenueChange !== null && <Chip tone={revenueChange >= 0 ? 'done' : 'sig'}>{signed(revenueChange)} on the {report.days} days before</Chip>}
        </div>
        <div className="chart" role="img" aria-label={`Money received per day over ${report.days} days`}>
          <LineChart values={report.series.map((point) => point.revenue)} width={846} height={170} id="rep-mi" />
        </div>
        <div className="ax mono" aria-hidden="true">{axis(report.series.map((p) => p.date), 5).map((label, i) => <span key={i}>{label}</span>)}</div>
      </section>

      <div className="ba">
        {tiles.map((tile) => (
          <div key={tile.label} className="st">
            <span className="i"><Icon name={tile.icon} size={18} /></span>
            <div><b className="num">{tile.value}</b><small>{tile.label}</small></div>
            {typeof tile.pct === 'number' && <Chip tone={tile.pct >= 0 ? 'done' : 'sig'}>{signed(tile.pct)}</Chip>}
          </div>
        ))}
        <div className="st dk">
          <span className="i"><Icon name="card" size={18} /></span>
          <div><b className="num">{formatCurrency(report.outstanding)}</b><small>still owed on payment links</small></div>
        </div>
      </div>

      <section className="card ws">
        <div className="hd h3">What sold <span className="rt mono">BY TAKINGS</span></div>
        {sold.length === 0 ? <p className="msg">Nothing sold in this period.</p> : (
          <div style={{ marginTop: 12 }}>
            {sold.map((product, i) => (
              <div key={product.name} className="sold">
                <span className="mono mu">{String(i + 1).padStart(2, '0')}</span>
                <div><b className="n">{product.name}</b><div className="bar"><i style={{ width: `${(product.value / topValue) * 100}%` }} /></div></div>
                <span className="mu num r q">{product.quantity} sold</span>
                <b className="num r">{formatCurrency(product.value)}</b>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card od">
        <div className="hd">Orders per day <span className="rt mono">AVG {Math.round(report.orders / report.days)}</span></div>
        <div style={{ marginTop: 22 }} role="img" aria-label={`Orders per day over the last ${recent.length} days`}>
          <Bars values={recent.map((point) => point.orders)} width={470} height={190} gap={8} r={6} />
        </div>
        <div className="ax mono" aria-hidden="true">{axis(recent.map((p) => p.date), 3).map((label, i) => <span key={i}>{label}</span>)}</div>
      </section>
    </div>
  );
}
