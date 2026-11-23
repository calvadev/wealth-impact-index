import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useGetImpactLeaderboard, useGetImpactSummary, type ImpactLeader } from '@workspace/api-client-react';
import { ArrowDown, ArrowUpRight, BarChart3, ChevronDown, CircleHelp, ExternalLink, Landmark, LoaderCircle, Search, ShieldCheck, UsersRound, X } from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function Home() {
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('');
  const [sort, setSort] = useState<'score' | 'market-value' | 'workforce' | 'taxes' | 'philanthropy' | 'productivity' | 'downstream-business'>('score');
  const [selectedLeader, setSelectedLeader] = useState<ImpactLeader | null>(null);
  const leaderboardQuery = useGetImpactLeaderboard({
    search: search.trim() || undefined,
    sector: sector || undefined,
    sort,
  }, { query: { refetchInterval: 60000 } });
  const summaryQuery = useGetImpactSummary({ query: { refetchInterval: 60000 } });
  const leaderboard = leaderboardQuery.data;
  const summary = summaryQuery.data;
  const leaders = leaderboard?.leaders ?? [];
  const sectors = leaderboard?.sectors ?? [];
  const lastUpdated = summary?.updatedAt ?? leaderboard?.updatedAt;
  const marketStatus = leaderboard?.marketStatus ?? summary?.marketStatus ?? 'Market status unavailable';

  const money = (value: number, digits = 1) =>
    `$${value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}B`;
  const compact = (value: number) => value.toLocaleString('en-US');
  const timeLabel = (value?: string) => {
    if (!value) return 'Awaiting first update';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return `${new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(date)} UTC`;
  };
  const closeDetails = () => setSelectedLeader(null);

  return (
    <div className="impact-shell">
      <header className="relative z-20 border-b border-foreground/10">
        <div className="mx-auto flex h-[68px] max-w-[1380px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <a href="/" className="flex items-center gap-3 no-underline" data-testid="link-home">
            <span className="flex h-8 w-8 items-center justify-center bg-primary text-primary-foreground"><BarChart3 size={17} strokeWidth={1.8} /></span>
            <span className="font-display whitespace-nowrap text-[23px] font-semibold tracking-[-.04em] text-foreground">Impact Index</span>
          </a>
          <nav className="hidden items-center gap-8 text-[12px] font-semibold uppercase tracking-[.12em] text-muted-foreground sm:flex" aria-label="Main navigation">
            <a className="transition-colors hover:text-foreground" href="#rankings">Leaderboard</a>
            <a className="transition-colors hover:text-foreground" href="#methodology">Methodology</a>
          </nav>
          <div className="flex max-w-[116px] items-center gap-2 whitespace-nowrap text-[9px] font-medium uppercase tracking-[.08em] text-muted-foreground sm:max-w-none sm:text-[11px] sm:tracking-[.1em]">
            <span className={`h-[7px] w-[7px] rounded-full ${leaderboard?.marketStatus?.toLowerCase().includes('open') ? 'bg-[#b85f42]' : 'bg-primary'}`} />
            <span className="hidden sm:inline" data-testid="status-market">{marketStatus}</span>
            <span className="sm:hidden" aria-label={marketStatus}>{marketStatus.startsWith('Recent') ? 'Recent quote' : 'Last quote'}</span>
          </div>
        </div>
      </header>

      <main className="relative z-0 mx-auto max-w-[1380px] px-5 pb-20 sm:px-8 lg:px-12">
        <section className="grid gap-9 border-b border-foreground/15 pb-10 pt-9 md:grid-cols-[1fr_300px] md:items-end md:pb-12 md:pt-14 lg:grid-cols-[1fr_350px]">
          <div className="rise">
            <div className="mb-5 flex items-center gap-2 font-data text-[10px] uppercase tracking-[.16em] text-primary"><span className="h-px w-7 bg-accent" /> A measure of economic contribution</div>
            <h1 className="font-display max-w-[800px] text-[clamp(44px,7vw,88px)] leading-[.94] tracking-[-.055em] text-foreground">
              Value made.<br /><span className="text-primary">Value shared.</span>
            </h1>
            <p className="mt-6 max-w-[620px] text-[15px] leading-7 text-muted-foreground sm:text-[17px]">
              A public-interest ranking of people behind economic value — including wages, taxes, philanthropy, productivity gains, and the businesses their products help enable.
            </p>
          </div>
          <aside className="rise rise-delay-1 border-l-2 border-accent pl-5 md:mb-1">
            <div className="mb-3 flex items-center gap-2 font-data text-[10px] uppercase tracking-[.15em] text-muted-foreground"><ShieldCheck size={14} className="text-primary" /> Not a net-worth list</div>
            <p className="font-display text-[22px] leading-[1.2] tracking-[-.02em]">The score tracks attributed value creation, not what any one person owns.</p>
          </aside>
        </section>

        <section aria-label="Cohort totals" className="grid grid-cols-2 border-b border-foreground/15 sm:grid-cols-3 lg:grid-cols-5">
          <Metric label="People tracked" value={summary ? compact(summary.peopleTracked) : '—'} note="Across included sectors" icon={<UsersRound size={15} />} loading={summaryQuery.isLoading} />
          <Metric label="Value created" value={summary ? money(summary.totalMarketValueCreatedUsdBn) : '—'} note="Attributed market value" loading={summaryQuery.isLoading} />
          <Metric label="Annual payroll" value={summary ? money(summary.annualPayrollUsdBn) : '—'} note="Illustrative company estimates" loading={summaryQuery.isLoading} />
          <Metric label="Annual taxes" value={summary ? money(summary.annualTaxesUsdBn) : '—'} note="Illustrative company estimates" loading={summaryQuery.isLoading} />
          <Metric label="Company employees" value={summary ? compact(summary.companyEmployees) : '—'} note="Reported company headcount" loading={summaryQuery.isLoading} last />
        </section>
        <section aria-label="Additional modeled impact totals" className="grid grid-cols-2 border-b border-foreground/15 sm:grid-cols-3">
          <Metric label="Philanthropy / yr" value={summary ? money(summary.annualPhilanthropyUsdBn) : '—'} note="0.5% of payroll proxy" loading={summaryQuery.isLoading} />
          <Metric label="Productivity value / yr" value={summary ? money(summary.annualProductivityValueUsdBn) : '—'} note="Sector-based customer value proxy" loading={summaryQuery.isLoading} />
          <Metric label="New business value" value={summary ? money(summary.downstreamBusinessValueUsdBn) : '—'} note="0.3–2.5× ecosystem proxy" loading={summaryQuery.isLoading} last />
        </section>
        {summaryQuery.isError && (
          <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground" role="status">
            <span>Summary totals could not be loaded.</span>
            <button onClick={() => summaryQuery.refetch()} className="font-semibold text-primary underline underline-offset-4" data-testid="button-retry-summary">Retry</button>
          </div>
        )}

        <section id="rankings" className="scroll-mt-6 pt-10 md:pt-14">
          <div className="mb-6 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <div className="font-data text-[10px] uppercase tracking-[.16em] text-accent">The index / 01</div>
              <h2 className="font-display mt-2 text-[42px] leading-none tracking-[-.04em] sm:text-[50px]">Economic leaders</h2>
              <p className="mt-3 text-sm text-muted-foreground">Ranked by measured contribution across company and community.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <span className="font-data uppercase tracking-[.08em]">Fetched</span>
              <span className="font-data text-foreground" data-testid="text-last-updated">{timeLabel(lastUpdated)}</span>
              <span className="mx-1 h-1 w-1 rounded-full bg-accent" />
              <span>{marketStatus}</span>
            </div>
          </div>

          <div className="mb-4 flex flex-col gap-3 border-y border-foreground/15 py-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative block w-full sm:max-w-[340px]">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search a person or company" aria-label="Search names and companies" data-testid="input-search" className="h-10 w-full border border-border bg-card pl-9 pr-3 text-[13px] outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10" />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative">
                <span className="sr-only">Filter by sector</span>
                <select value={sector} onChange={(event) => setSector(event.target.value)} data-testid="select-sector" className="h-10 min-w-[150px] appearance-none border border-border bg-card pl-3 pr-9 text-[12px] font-medium outline-none focus:border-primary">
                  <option value="">All sectors</option>{sectors.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              </label>
              <label className="relative">
                <span className="sr-only">Sort ranking</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} data-testid="select-sort" className="h-10 min-w-[165px] appearance-none border border-border bg-card pl-3 pr-9 text-[12px] font-medium outline-none focus:border-primary">
                  <option value="score">Sort: Impact score</option><option value="market-value">Sort: Value created</option><option value="workforce">Sort: Workforce</option><option value="taxes">Sort: Annual taxes</option><option value="philanthropy">Sort: Philanthropy</option><option value="productivity">Sort: Productivity value</option><option value="downstream-business">Sort: New business value</option>
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              </label>
            </div>
          </div>

          <div className="overflow-hidden border border-border bg-card">
            <div className="hidden grid-cols-[54px_minmax(230px,1.6fr)_100px_minmax(120px,1fr)_110px_110px_115px] items-center gap-3 border-b border-border bg-secondary/65 px-5 py-3 font-data text-[9px] uppercase tracking-[.12em] text-muted-foreground lg:grid">
              <span>Rank</span><span>Person / company</span><span>Impact score</span><span>Value created</span><span>Payroll / yr</span><span>Taxes / yr</span><span>Employees</span>
            </div>
            {leaderboardQuery.isLoading ? (
              <div className="divide-y divide-border" aria-label="Loading rankings" data-testid="loading-leaderboard">
                {[0, 1, 2, 3, 4].map((item) => <div key={item} className="grid grid-cols-[42px_1fr_90px] gap-4 px-5 py-5 lg:grid-cols-[54px_minmax(230px,1.6fr)_100px_minmax(120px,1fr)_110px_110px_115px]">
                  <div className="h-4 w-6 animate-pulse bg-secondary" />
                  <div className="space-y-2"><div className="h-4 w-40 max-w-full animate-pulse bg-secondary" /><div className="h-3 w-28 animate-pulse bg-secondary" /></div>
                  <div className="h-5 w-12 animate-pulse bg-secondary" /><div className="hidden h-4 w-20 animate-pulse bg-secondary lg:block" /><div className="hidden h-4 w-16 animate-pulse bg-secondary lg:block" /><div className="hidden h-4 w-16 animate-pulse bg-secondary lg:block" /><div className="hidden h-4 w-14 animate-pulse bg-secondary lg:block" />
                </div>)}
              </div>
            ) : leaderboardQuery.isError ? (
              <div className="px-6 py-16 text-center" data-testid="error-leaderboard">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-primary"><CircleHelp size={20} /></div>
                <h3 className="font-display mt-4 text-2xl">Rankings unavailable</h3>
                <p className="mt-2 text-sm text-muted-foreground">We couldn&apos;t retrieve the index just now.</p>
                <button onClick={() => leaderboardQuery.refetch()} className="mt-5 inline-flex items-center gap-2 border border-primary px-4 py-2 text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground" data-testid="button-retry-leaderboard">Retry request <ArrowUpRight size={14} /></button>
              </div>
            ) : leaders.length === 0 ? (
              <div className="px-6 py-16 text-center" data-testid="empty-leaderboard">
                <Search size={20} className="mx-auto text-muted-foreground" />
                <h3 className="font-display mt-4 text-2xl">No matching leaders</h3>
                <p className="mt-2 text-sm text-muted-foreground">{search || sector ? 'Try another name, company, or sector.' : 'No ranking data is available yet.'}</p>
                {(search || sector) && <button onClick={() => { setSearch(''); setSector(''); }} className="mt-4 text-xs font-semibold text-primary underline underline-offset-4" data-testid="button-clear-filters">Clear filters</button>}
              </div>
            ) : (
              <div className="divide-y divide-border">
                {leaders.map((leader) => (
                  <article key={leader.id} className="leader-row grid grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-4 sm:grid-cols-[45px_minmax(0,1fr)_100px_130px] sm:px-5 lg:grid-cols-[54px_minmax(230px,1.6fr)_100px_minmax(120px,1fr)_110px_110px_115px]">
                    <div className="font-data text-[12px] text-muted-foreground" data-testid={`text-rank-${leader.id}`}>{String(leader.rank).padStart(2, '0')}</div>
                    <button onClick={() => setSelectedLeader(leader)} className="min-w-0 text-left" data-testid={`button-open-leader-${leader.id}`}>
                      <span className="flex min-w-0 items-center gap-3">
                        <LeaderAvatar name={leader.name} portraitUrl={leader.portraitUrl} />
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-semibold tracking-[-.01em] text-foreground">{leader.name}</span>
                          <span className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-muted-foreground">
                            <span className="truncate">{leader.role}</span><span className="text-border">/</span><span className="truncate font-medium text-primary">{leader.company}</span>
                            {leader.ticker && <span className="font-data text-[9px] uppercase tracking-wide">{leader.ticker}</span>}
                          </span>
                        </span>
                      </span>
                    </button>
                    <div className="justify-self-end text-right sm:justify-self-start sm:text-left"><span className="font-data text-[16px] font-medium text-primary">{leader.impactScore.toFixed(1)}</span><span className="ml-1 hidden font-data text-[9px] uppercase tracking-wide text-muted-foreground sm:inline">/ 100</span></div>
                    <div className="hidden sm:block"><div className="font-data text-[13px]">{money(leader.marketValueCreatedUsdBn)}</div><div className="mt-1 text-[9px] uppercase tracking-[.08em] text-muted-foreground">Market value</div></div>
                    <div className="hidden font-data text-[12px] lg:block">{money(leader.annualPayrollUsdBn)}</div>
                    <div className="hidden font-data text-[12px] lg:block">{money(leader.annualTaxesUsdBn)}</div>
                    <div className="hidden font-data text-[12px] lg:block">{compact(leader.companyEmployees)}</div>
                    <button onClick={() => setSelectedLeader(leader)} aria-label={`Inspect ${leader.name}`} className="col-start-2 inline-flex w-fit items-center gap-1 text-[10px] font-semibold uppercase tracking-[.1em] text-primary sm:hidden" data-testid={`button-inspect-mobile-${leader.id}`}>Inspect <ArrowUpRight size={12} /></button>
                    <div className="col-start-3 row-start-1 text-right sm:hidden"><div className="font-data text-[12px]">{money(leader.marketValueCreatedUsdBn)}</div><div className="mt-1 text-[9px] uppercase tracking-[.07em] text-muted-foreground">Value created</div></div>
                  </article>
                ))}
              </div>
            )}
          </div>
          {leaderboard?.dataNote && <p className="mt-3 max-w-4xl text-[11px] leading-5 text-muted-foreground" data-testid="text-data-note"><span className="font-semibold text-foreground">Data note.</span> {leaderboard.dataNote}</p>}
        </section>

        <section id="methodology" className="mt-16 scroll-mt-8 border-t border-foreground/15 pt-8 md:mt-20 md:pt-11">
            <div className="grid gap-8 md:grid-cols-[.8fr_1.2fr] md:gap-16">
            <div><div className="font-data text-[10px] uppercase tracking-[.16em] text-accent">How to read it / 02</div><h2 className="font-display mt-3 text-[38px] leading-[1.02] tracking-[-.04em] sm:text-[48px]">A score with its workings in view.</h2></div>
              <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              <MethodItem number="01" title="Value creation" body="Market value created is current market capitalization minus an illustrative company-specific baseline. Baseline periods vary, so this is a comparison proxy, not audited economic output or personal wealth." />
                <MethodItem number="02" title="Economic footprint" body="Annual payroll, taxes, and ecosystem investment remain illustrative estimates. Company employees are shown separately." />
                <MethodItem number="03" title="Enabled value" body="The model adds a philanthropy proxy, annual customer productivity value, and downstream business value enabled by products and services. These are sector-based estimates, not measured donations, hours saved, or verified company creation." />
                <MethodItem number="04" title="A composite index" body="The cohort-relative score uses log-scaled components: 25% market value, 20% downstream business value, 15% productivity value, and 10% each for payroll, taxes, philanthropy, and ecosystem investment." />
                <MethodItem number="05" title="Evidence and attribution" body="Open a profile for its company source and portrait credit. Company outcomes are attributed for comparison only; they do not prove individual causation or ownership." />
            </div>
          </div>
          {summary?.dataNote && <div className="mt-9 border-l-2 border-accent bg-secondary/55 px-5 py-4 text-[12px] leading-6 text-muted-foreground" data-testid="text-methodology-note"><span className="font-semibold text-foreground">Coverage &amp; limitations</span><br />{summary.dataNote}</div>}
        </section>

        <footer className="mt-16 flex flex-col gap-3 border-t border-foreground/15 pt-5 text-[10px] uppercase tracking-[.12em] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Impact Index <span className="mx-2 text-border">/</span> Public-interest economic data</span><span>Automatically refreshed every 60 seconds</span>
        </footer>
      </main>

      {selectedLeader && (
        <div className="detail-overlay fixed inset-0 z-50 flex items-end justify-center bg-foreground/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDetails(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="leader-detail-title" className="relative max-h-[92dvh] w-full max-w-[720px] overflow-y-auto border border-border bg-background p-5 shadow-2xl sm:p-8">
            <button onClick={closeDetails} aria-label="Close leader details" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center border border-border text-muted-foreground transition hover:bg-secondary hover:text-foreground" data-testid="button-close-details"><X size={17} /></button>
            <div className="font-data text-[10px] uppercase tracking-[.14em] text-accent">Impact profile / rank {String(selectedLeader.rank).padStart(2, '0')}</div>
            <div className="mt-4 flex items-center gap-4 pr-10">
              <LeaderAvatar name={selectedLeader.name} portraitUrl={selectedLeader.portraitUrl} large />
              <div className="min-w-0">
                <h2 id="leader-detail-title" className="font-display text-[34px] leading-[1] tracking-[-.04em] sm:text-[48px]">{selectedLeader.name}</h2>
                <div className="mt-2 text-[12px] leading-5 text-muted-foreground sm:text-sm">{selectedLeader.role} <span className="mx-1.5 text-border">/</span> <span className="font-semibold text-primary">{selectedLeader.company}</span>{selectedLeader.ticker ? <span className="ml-2 font-data text-[11px] uppercase">{selectedLeader.ticker}</span> : null}</div>
                {selectedLeader.portraitSourceUrl && <a href={selectedLeader.portraitSourceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex max-w-full items-center gap-1 text-[10px] leading-4 text-muted-foreground underline underline-offset-2 hover:text-primary" data-testid={`link-portrait-${selectedLeader.id}`}>Photo: {selectedLeader.portraitAttribution || 'Wikimedia Commons'} <ExternalLink size={11} className="shrink-0" /></a>}
              </div>
            </div>
            <div className="mt-7 flex flex-wrap items-end justify-between gap-5 border-y border-foreground/15 py-5">
              <div><div className="font-data text-[10px] uppercase tracking-[.12em] text-muted-foreground">Impact score</div><div className="font-display mt-1 text-[54px] leading-none tracking-[-.04em] text-primary">{selectedLeader.impactScore.toFixed(1)}<span className="ml-2 text-base text-muted-foreground">/ 100</span></div></div>
              <div className="text-right"><div className="font-data text-[10px] uppercase tracking-[.12em] text-muted-foreground">Daily market change</div><div className={`mt-2 flex items-center justify-end gap-1 font-data text-[16px] ${selectedLeader.dailyChangePct >= 0 ? 'text-primary' : 'text-accent'}`}>{selectedLeader.dailyChangePct >= 0 ? <ArrowUpRight size={15} /> : <ArrowDown size={14} />}{Math.abs(selectedLeader.dailyChangePct).toFixed(2)}%</div></div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-x-5 sm:grid-cols-3">
              <DetailMetric label="Market value created" value={money(selectedLeader.marketValueCreatedUsdBn)} />
              <DetailMetric label="Market capitalization" value={money(selectedLeader.marketCapUsdBn)} />
              <DetailMetric label="Annual payroll" value={money(selectedLeader.annualPayrollUsdBn)} />
              <DetailMetric label="Annual taxes" value={money(selectedLeader.annualTaxesUsdBn)} />
              <DetailMetric label="Company employees" value={compact(selectedLeader.companyEmployees)} />
              <DetailMetric label="Ecosystem investment" value={money(selectedLeader.ecosystemInvestmentUsdBn)} />
              <DetailMetric label="Philanthropy / yr · modeled" value={money(selectedLeader.annualPhilanthropyUsdBn)} />
              <DetailMetric label="Productivity value / yr · modeled" value={money(selectedLeader.annualProductivityValueUsdBn)} />
              <DetailMetric label="New business value · modeled" value={money(selectedLeader.downstreamBusinessValueUsdBn)} />
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4 text-[11px] text-muted-foreground"><span><span className="font-semibold text-foreground">Sector</span> · {selectedLeader.sector}</span><span><span className="font-semibold text-foreground">Country</span> · {selectedLeader.country}</span></div>
            <div className="mt-6 flex flex-col gap-3 border-l-2 border-primary bg-secondary/55 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3"><Landmark size={17} className="mt-0.5 shrink-0 text-primary" /><div><div className="text-[10px] font-semibold uppercase tracking-[.11em]">Evidence &amp; source</div><div className="mt-1 text-[12px] leading-5 text-muted-foreground">{selectedLeader.evidenceLabel}</div></div></div>
              {selectedLeader.sourceUrl && <a href={selectedLeader.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-primary underline underline-offset-4" data-testid={`link-evidence-${selectedLeader.id}`}>View source <ExternalLink size={13} /></a>}
            </div>
            <p className="mt-4 text-[10px] leading-5 text-muted-foreground">The Impact Index is not a personal-net-worth ranking. Company metrics are displayed as attributed economic contribution and should not be read as individual ownership.</p>
          </section>
        </div>
      )}
      {leaderboardQuery.isFetching && !leaderboardQuery.isLoading && <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2 border border-border bg-card px-3 py-2 text-[10px] text-muted-foreground shadow-sm" role="status"><LoaderCircle size={12} className="animate-spin" /> Updating index</div>}
    </div>
  );
}

function LeaderAvatar({ name, portraitUrl, large = false }: { name: string; portraitUrl: string | null; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary font-data text-[10px] font-medium text-primary ${large ? 'h-16 w-16 text-sm sm:h-20 sm:w-20' : 'h-9 w-9 sm:h-10 sm:w-10'}`} aria-label={`${name} portrait`}>
      {portraitUrl && !failed
        ? <img src={portraitUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-full w-full object-cover" />
        : <span aria-hidden="true">{initials}</span>}
    </span>
  );
}

function Metric({ label, value, note, icon, loading, last }: { label: string; value: string; note: string; icon?: ReactNode; loading: boolean; last?: boolean }) {
  return <div className={`min-w-0 border-foreground/15 py-5 pr-3 sm:py-6 lg:pr-5 ${last ? '' : 'border-r'} ${icon ? 'col-span-2 sm:col-span-1' : ''}`}>
    <div className="flex items-center gap-2 font-data text-[9px] uppercase tracking-[.12em] text-muted-foreground">{icon && <span className="text-primary">{icon}</span>}{label}</div>
    {loading ? <div className="mt-3 h-7 w-24 animate-pulse bg-secondary" /> : <div className="font-display mt-2 whitespace-nowrap text-[clamp(21px,2vw,31px)] leading-none tracking-[-.035em]" data-testid={`metric-${label.toLowerCase().replaceAll(' ', '-')}`}>{value}</div>}
    <div className="mt-2 text-[10px] text-muted-foreground">{note}</div>
  </div>;
}

function MethodItem({ number, title, body }: { number: string; title: string; body: string }) {
  return <div className="border-t border-border pt-3">
    <div className="flex items-center gap-2 font-data text-[9px] tracking-[.12em] text-accent"><span>{number}</span><span className="h-px w-5 bg-border" /></div>
    <h3 className="mt-3 text-[14px] font-semibold">{title}</h3>
    <p className="mt-2 text-[12px] leading-[1.7] text-muted-foreground">{body}</p>
  </div>;
}

function DetailMetric({ label, value }: { label: string; value: string }) {
  return <div className="border-b border-border py-3">
    <div className="font-data text-[9px] uppercase tracking-[.08em] text-muted-foreground">{label}</div>
    <div className="mt-1 font-data text-[14px]">{value}</div>
  </div>;
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
