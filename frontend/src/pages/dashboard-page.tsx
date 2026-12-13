import { useQuery } from "@tanstack/react-query";
import { parseAsString, useQueryStates } from "nuqs";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useEffect, useId } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { MatchScore } from "@/components/common/match-score";
import { routePaths } from "@/app/route-paths";
import { dashboardApi, dashboardKeys } from "@/features/dashboard";
import type {
  DashboardOverview,
  DashboardWorkloadGroup,
} from "@/features/dashboard/types";
import {
  reportStatusLabels,
  reportStatusVariants,
} from "@/features/matches/utils/reports";
import { formatDate, formatUtcDateTime } from "@/lib/date-format";

const labels: Record<string, string> = {
  WIN: "Pobjeda",
  DRAW: "Neriješeno",
  LOSS: "Poraz",
  DRAFT: "Nacrt",
  READY_FOR_REVIEW: "Spremno za pregled",
  VERIFIED: "Verifikovano",
  NEEDS_CORRECTION: "Potrebna korekcija",
  ARCHIVED: "Arhivirano",
  AVAILABLE: "Dostupni",
  LIMITED: "Ograničeno dostupni",
  UNAVAILABLE: "Nedostupni",
  REHAB: "Rehabilitacija",
  UNKNOWN: "Nepoznato",
  GOALS: "Golovi",
  ASSISTS: "Asistencije",
  MINUTES: "Minute",
  TOTAL_DISTANCE_METERS: "Ukupna udaljenost",
  HIGH_SPEED_RUNNING_DISTANCE_METERS: "Udaljenost velike brzine",
  SPRINT_DISTANCE_METERS: "Sprint udaljenost",
  SPRINT_COUNT: "Broj sprinteva",
  MAX_SPEED_METERS_PER_SECOND: "Maksimalna brzina",
  ACCELERATION_COUNT: "Ubrzanja",
  DECELERATION_COUNT: "Usporavanja",
  PLAYER_LOAD_ARBITRARY_UNITS: "Player load",
  SESSION_DURATION_SECONDS: "Trajanje sesije",
};
const alertPresentation: Record<
  string,
  { title: string; description: string; destination: string }
> = {
  REPORT_DRAFT: {
    title: "Izvještaji u nacrtu",
    description: "Postoje izvještaji koji još nisu poslani na pregled.",
    destination: routePaths.matchReports,
  },
  REPORT_READY_FOR_REVIEW: {
    title: "Izvještaji čekaju pregled",
    description: "Postoje izvještaji spremni za pregled.",
    destination: routePaths.matchReports,
  },
  REPORT_NEEDS_CORRECTION: {
    title: "Izvještaji trebaju korekciju",
    description: "Postoje izvještaji kojima je potrebna korekcija.",
    destination: routePaths.matchReports,
  },
  PLAYED_MATCH_WITHOUT_REPORT: {
    title: "Odigrane utakmice bez izvještaja",
    description: "Za neke odigrane utakmice još nije kreiran izvještaj.",
    destination: routePaths.matchReports,
  },
  IMPORT_FAILED: {
    title: "Neuspješni importi",
    description: "Postoje importi koji zahtijevaju provjeru.",
    destination: routePaths.imports,
  },
  IMPORT_VALIDATION_FAILED: {
    title: "Importi s greškom validacije",
    description: "Neki importi nisu prošli validaciju podataka.",
    destination: routePaths.imports,
  },
  AVAILABILITY_UNKNOWN: {
    title: "Nepoznata dostupnost igrača",
    description: "Za dio igrača nije evidentiran trenutni status dostupnosti.",
    destination: routePaths.medical,
  },
  WORKLOAD_COMPARABILITY_SPLIT: {
    title: "Odvojeni konteksti fizičkog opterećenja",
    description:
      "Podaci imaju različite pragove ili metodologije i ne mogu se porediti zajedno.",
    destination: routePaths.trainingGps,
  },
};
const availability = [
  ["totalPlayers", "Ukupno igrača"],
  ["availableCount", "Dostupni"],
  ["limitedCount", "Ograničeno dostupni"],
  ["unavailableCount", "Nedostupni"],
  ["rehabCount", "Rehabilitacija"],
  ["unknownCount", "Nepoznato"],
] as const;

export function DashboardPage() {
  const [state, setState] = useQueryStates({
    teamId: parseAsString,
    seasonId: parseAsString,
    leaderMetric: parseAsString,
    workloadContext: parseAsString,
    workloadMetric: parseAsString,
    workloadComparison: parseAsString,
  });
  const options = useQuery({
    queryKey: dashboardKeys.contextOptions,
    queryFn: dashboardApi.contextOptions,
    retry: false,
  });
  const team =
    options.data?.teams.find((item) => item.id === state.teamId) ??
    options.data?.teams.find((item) => item.status === "ACTIVE") ??
    options.data?.teams[0];
  const season =
    options.data?.seasons.find((item) => item.id === state.seasonId) ??
    options.data?.seasons[0];
  const shouldNormalize = Boolean(
    options.data &&
    (team?.id !== state.teamId || season?.id !== state.seasonId),
  );
  useEffect(() => {
    if (!shouldNormalize) return;

    void setState(
      { teamId: team?.id ?? null, seasonId: season?.id ?? null },
      { history: "replace" },
    );
  }, [season?.id, setState, shouldNormalize, team?.id]);
  const overview = useQuery({
    queryKey: dashboardKeys.overview(team?.id ?? "", season?.id ?? ""),
    queryFn: () => dashboardApi.overview(team!.id, season!.id),
    enabled: Boolean(team && season),
    retry: false,
  });
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kontrolna ploča"
        description="Operativni pregled odabrane selekcije i sezone."
      />
      {options.isLoading ? (
        <DashboardSkeleton includeFilters />
      ) : options.isError ? (
        <Retry title="Nije moguće učitati kontekst" retry={options.refetch} />
      ) : !team ? (
        <Alert>
          <AlertTitle>Nema dostupnih selekcija</AlertTitle>
          <AlertDescription>
            Trenutno nemate pristup nijednoj selekciji.
          </AlertDescription>
        </Alert>
      ) : !season ? (
        <Alert>
          <AlertTitle>Nema dostupnih sezona</AlertTitle>
          <AlertDescription>
            Dodajte sezonu prije pregleda kontrolne ploče.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <div>
            <FieldGroup className="gap-3 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
              <Field>
                <FieldLabel htmlFor="dashboard-team">Selekcija</FieldLabel>
                <Select
                  value={team.id}
                  onValueChange={(teamId) =>
                    void setState({
                      teamId,
                      leaderMetric: null,
                      workloadContext: null,
                      workloadMetric: null,
                      workloadComparison: null,
                    })
                  }
                >
                  <SelectTrigger id="dashboard-team" className="w-full">
                    <SelectValue>{team.name}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {options.data?.teams.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name}
                          {item.status !== "ACTIVE" ? " (neaktivna)" : ""}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="dashboard-season">Sezona</FieldLabel>
                <Select
                  value={season.id}
                  onValueChange={(seasonId) =>
                    void setState({
                      seasonId,
                      leaderMetric: null,
                      workloadContext: null,
                      workloadMetric: null,
                      workloadComparison: null,
                    })
                  }
                >
                  <SelectTrigger id="dashboard-season" className="w-full">
                    <SelectValue>{season.name}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {options.data?.seasons.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name}
                          {item.isArchived ? " (arhivirana)" : ""}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
              <Field className="items-start">
                <Button
                  variant="ghost"
                  disabled={overview.isFetching}
                  aria-busy={overview.isFetching}
                  onClick={() => void overview.refetch()}
                >
                  <RefreshCw
                    data-icon="inline-start"
                    className={
                      overview.isFetching
                        ? "motion-safe:animate-spin"
                        : undefined
                    }
                  />
                  Osvježi
                </Button>
              </Field>
            </FieldGroup>
            <div className="text-muted-foreground mt-3 flex flex-wrap gap-2 text-sm">
              <Badge variant="secondary">
                {team.status === "ACTIVE"
                  ? "Aktivna selekcija"
                  : "Neaktivna selekcija"}
              </Badge>
              {season.isArchived ? (
                <Badge variant="secondary">Arhivirana sezona</Badge>
              ) : null}
              <span>
                {formatDate(season.startDate)} – {formatDate(season.endDate)}
              </span>
            </div>
          </div>
          {overview.isLoading ? (
            <DashboardSkeleton />
          ) : overview.isError ? (
            <Retry
              title="Nije moguće učitati pregled"
              retry={overview.refetch}
            />
          ) : overview.data ? (
            <DashboardContent
              data={overview.data}
              state={state}
              setState={setState}
            />
          ) : null}
        </>
      )}
    </div>
  );
}

function DashboardContent({
  data,
  state,
  setState,
}: {
  data: DashboardOverview;
  state: Record<string, string | null>;
  setState: (v: Record<string, string | null>) => Promise<URLSearchParams>;
}) {
  const leader =
    data.statisticsLeaders.groups.find(
      (x) => x.metricCode === state.leaderMetric,
    ) ?? data.statisticsLeaders.groups[0];
  const groups = data.physicalWorkload.groups;
  const context =
    groups.find((x) => x.contextType === state.workloadContext) ?? groups[0];
  const metricGroups = groups.filter(
    (x) =>
      x.contextType === context?.contextType &&
      x.metricCode === (state.workloadMetric ?? context?.metricCode),
  );
  const selectedWorkload =
    metricGroups.find((x) => x.comparabilityKey === state.workloadComparison) ??
    metricGroups[0];
  return (
    <>
      <p className="text-muted-foreground text-sm">
        Pregled je generisan: {formatUtcDateTime(data.generatedAtUtc)}
      </p>
      <section className="grid items-start gap-6 xl:grid-cols-2">
        <Recent data={data} />
        <Report data={data} />
      </section>
      <QualityAlerts data={data} />
      <section className="grid gap-6 xl:grid-cols-2">
        <Availability data={data} />
        <Leaders
          group={leader}
          emptyReason={data.statisticsLeaders.emptyReason}
          value={state.leaderMetric}
          onChange={(leaderMetric) => void setState({ leaderMetric })}
          groups={data.statisticsLeaders.groups}
        />
      </section>
      <Workloads
        data={data}
        context={context}
        metricGroups={metricGroups}
        selected={selectedWorkload}
        setState={setState}
      />
    </>
  );
}
function QualityAlerts({ data }: { data: DashboardOverview }) {
  return (
    <section aria-labelledby="quality-alerts" className="flex flex-col gap-3">
      <h2 id="quality-alerts" className="text-lg font-semibold">
        Upozorenja kvaliteta podataka
      </h2>
      {data.qualityAlerts.length ? (
        data.qualityAlerts.map((item) => {
          const copy = alertPresentation[item.code] ?? {
            title: "Upozorenje kvaliteta podataka",
            description: "Potrebna je provjera dostupnih podataka.",
            destination: null,
          };
          return (
            <Alert
              key={`${item.code}-${item.destination}`}
              variant={item.severity === "ERROR" ? "destructive" : "default"}
            >
              <AlertTitle>
                {copy.title} ({item.count})
              </AlertTitle>
              <AlertDescription className="flex flex-wrap items-center gap-3">
                <span>
                  {copy.description} Ozbiljnost:{" "}
                  {item.severity === "ERROR" ? "greška" : "upozorenje"}.
                </span>
                {copy.destination ? (
                  <Button
                    variant="link"
                    className="px-0"
                    nativeButton={false}
                    render={<Link to={copy.destination} />}
                  >
                    Otvori povezani pregled
                  </Button>
                ) : null}
              </AlertDescription>
            </Alert>
          );
        })
      ) : (
        <Alert>
          <AlertTitle>Nema otvorenih upozorenja za odabrani pregled</AlertTitle>
          <AlertDescription>
            Ovo se odnosi samo na podatke koje trenutno možete vidjeti.
          </AlertDescription>
        </Alert>
      )}
    </section>
  );
}
function Recent({ data }: { data: DashboardOverview }) {
  const [latest, ...previous] = data.recentMatches;
  const chart = data.recentMatches.map((x) => ({
    name: formatDate(x.kickoffAtUtc),
    za: x.teamScore,
    protiv: x.opponentScore,
  }));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-xl font-medium">
          Posljednje utakmice
        </CardTitle>
        <CardDescription>
          Rezultati su prikazani iz perspektive FK Velež.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {latest ? (
          <>
            <Link
              to={routePaths.matchDetail(latest.id)}
              className="app-control app-score-panel group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg p-4 transition-colors"
              aria-label={`Otvori utakmicu protiv ${latest.opponentName}, rezultat ${latest.teamScore} : ${latest.opponentScore}`}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-muted-foreground text-xs">
                  {data.context.team.name} · {data.context.season.name}
                </span>
                <span className="flex items-center gap-2 text-base font-semibold wrap-anywhere group-hover:underline">
                  {latest.opponentName}
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </span>
                <span className="text-muted-foreground text-xs leading-5">
                  <time dateTime={latest.kickoffAtUtc}>
                    {formatDate(latest.kickoffAtUtc)}
                  </time>{" "}
                  · {latest.competitionName}
                </span>
                {latest.reportStatus ? (
                  <Badge
                    className="self-start"
                    variant={
                      reportStatusVariants[
                        latest.reportStatus as keyof typeof reportStatusVariants
                      ] ?? "secondary"
                    }
                  >
                    {reportStatusLabels[
                      latest.reportStatus as keyof typeof reportStatusLabels
                    ] ?? latest.reportStatus}
                  </Badge>
                ) : null}
              </span>
              <MatchScore
                teamScore={latest.teamScore}
                opponentScore={latest.opponentScore}
              />
            </Link>
            {previous.length > 0 ? (
              <ul className="divide-border divide-y">
                {previous.map((match) => (
                  <li key={match.id}>
                    <Link
                      className="app-control app-focus-inset hover:bg-accent group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3"
                      to={routePaths.matchDetail(match.id)}
                      aria-label={`Otvori utakmicu protiv ${match.opponentName}`}
                    >
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="flex items-center gap-2 font-semibold wrap-anywhere group-hover:underline">
                          {match.opponentName}
                          <ArrowRight
                            aria-hidden="true"
                            className="size-4 shrink-0"
                          />
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {formatDate(match.kickoffAtUtc)} ·{" "}
                          {match.competitionName}
                        </span>
                        {match.reportStatus ? (
                          <span className="text-muted-foreground text-xs">
                            {labels[match.reportStatus] ?? match.reportStatus}
                          </span>
                        ) : null}
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        <strong className="font-heading text-xl leading-none tabular-nums">
                          {match.teamScore} : {match.opponentScore}
                        </strong>
                        <Badge variant="secondary">
                          {labels[match.result] ?? match.result}
                        </Badge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {chart.length > 1 ? (
              <Chart title="Golovi u posljednjim utakmicama" data={chart} />
            ) : null}
          </>
        ) : (
          <p className="text-muted-foreground">
            Nema odigranih utakmica u odabranoj sezoni.
          </p>
        )}
        <div className="bg-muted grid grid-cols-3 gap-1 rounded-lg text-center sm:gap-2">
          <Stat label="Pobjede" value={data.teamForm.wins} />
          <Stat label="Neriješeno" value={data.teamForm.draws} />
          <Stat label="Porazi" value={data.teamForm.losses} />
        </div>
        <p
          aria-label="Forma, od najnovije prema najstarijoj"
          className="flex flex-wrap gap-2"
        >
          {data.teamForm.form.map((item) => (
            <Badge key={item.matchId} variant="secondary">
              {labels[item.result] ?? item.result}
            </Badge>
          ))}
        </p>
      </CardContent>
    </Card>
  );
}
function Report({ data }: { data: DashboardOverview }) {
  const report = data.reportWorkflow;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Izvještaji utakmica</CardTitle>
        <CardDescription>
          {report.visibilityMode === "FULL_WORKFLOW"
            ? "Pregled radnog toka izvještaja."
            : "Prikazani su samo završni izvještaji dostupni vašoj ulozi."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {report.visibilityMode === "FULL_WORKFLOW" ? (
          <div className="bg-muted grid grid-cols-2 gap-2 rounded-lg">
            {report.playedMatchCount !== undefined ? (
              <Stat label="Odigrane utakmice" value={report.playedMatchCount} />
            ) : null}
            {report.missingReportCount !== undefined ? (
              <Stat
                label="Nedostajući izvještaji"
                value={report.missingReportCount}
              />
            ) : null}
          </div>
        ) : null}
        {report.statusCounts.map((item) => (
          <div className="flex justify-between" key={item.status}>
            <span>{labels[item.status] ?? item.status}</span>
            <strong>{item.count}</strong>
          </div>
        ))}
        <Link
          to={routePaths.matchReports}
          className={buttonVariants({
            variant: "secondary",
            className: "self-start",
          })}
        >
          Otvori izvještaje utakmica
          <ArrowRight aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
function Availability({ data }: { data: DashboardOverview }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Trenutna dostupnost</CardTitle>
        <CardDescription>
          Stanje na dan {formatDate(data.availability.asOfDate)}. Ovo je
          trenutni snimak, a ne historijsko stanje odabrane sezone.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {availability.map(([key, label]) => (
          <Link key={key} to={routePaths.medical}>
            <Stat label={label} value={data.availability[key]} />
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
function Leaders({
  group,
  groups,
  emptyReason,
  value,
  onChange,
}: {
  group: DashboardOverview["statisticsLeaders"]["groups"][number] | undefined;
  groups: DashboardOverview["statisticsLeaders"]["groups"];
  emptyReason: string | null;
  value: string | null;
  onChange: (v: string) => void;
}) {
  const metricId = useId();
  const reason: Record<string, string> = {
    NO_FINAL_REPORTS:
      "Nema verifikovanih ili arhiviranih izvještaja za odabrani kontekst.",
    NO_ELIGIBLE_STATISTICS:
      "Završni izvještaji ne sadrže podatke za ovu metriku.",
    NO_LEADERS: "Nema igrača koji ispunjavaju uslove za prikaz lidera.",
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Lideri statistike</CardTitle>
        <CardDescription>
          Prikazuju se samo agregati iz završnih izvještaja.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {groups.length ? (
          <>
            <Field>
              <FieldLabel htmlFor={metricId}>Metrika</FieldLabel>
              <Select
                value={group?.metricCode ?? value ?? ""}
                onValueChange={(v) => onChange(v ?? "")}
              >
                <SelectTrigger id={metricId}>
                  <SelectValue>
                    {labels[group?.metricCode ?? ""] ?? group?.metricCode}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {groups.map((item) => (
                      <SelectItem key={item.metricCode} value={item.metricCode}>
                        {labels[item.metricCode] ?? item.metricCode}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            {group ? (
              <>
                <Chart
                  title={`${labels[group.metricCode] ?? group.metricCode} po igraču`}
                  data={group.leaders.map((x) => ({
                    name: x.player.displayName,
                    vrijednost: x.value,
                  }))}
                  horizontal
                />
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rang</TableHead>
                      <TableHead>Igrač</TableHead>
                      <TableHead>Vrijednost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {group.leaders.map((x) => (
                      <TableRow key={x.player.id}>
                        <TableCell>{x.rank}</TableCell>
                        <TableCell>
                          <Link
                            className="underline"
                            to={`${routePaths.players}?playerId=${x.player.id}`}
                          >
                            {x.player.displayName}
                          </Link>
                        </TableCell>
                        <TableCell>{x.value}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {group.hasAdditionalTies ? (
                  <p className="text-muted-foreground text-sm">
                    Prikaz je ograničen; dodatni igrači dijele posljednji
                    prikazani rang.
                  </p>
                ) : null}
              </>
            ) : null}
          </>
        ) : (
          <p className="text-muted-foreground">
            {reason[emptyReason ?? ""] ?? "Nema dostupnih lidera statistike."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
function Workloads({
  data,
  context,
  metricGroups,
  selected,
  setState,
}: {
  data: DashboardOverview;
  context: DashboardWorkloadGroup | undefined;
  metricGroups: DashboardWorkloadGroup[];
  selected: DashboardWorkloadGroup | undefined;
  setState: (v: Record<string, string | null>) => Promise<URLSearchParams>;
}) {
  const contexts = [
    ...new Set(data.physicalWorkload.groups.map((x) => x.contextType)),
  ];
  const metrics = data.physicalWorkload.groups.filter(
    (x) => x.contextType === context?.contextType,
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fizičko opterećenje</CardTitle>
        <CardDescription>
          Samo potvrđeni podaci; različiti pragovi i metodologije ostaju
          odvojeni.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {data.physicalWorkload.groups.length ? (
          <>
            <FieldGroup className="md:grid-cols-3">
              <Selector
                label="Kontekst"
                value={context?.contextType ?? ""}
                options={contexts}
                onChange={(workloadContext) =>
                  void setState({
                    workloadContext,
                    workloadMetric: null,
                    workloadComparison: null,
                  })
                }
              />
              <Selector
                label="Metrika"
                value={selected?.metricCode ?? context?.metricCode ?? ""}
                options={[...new Set(metrics.map((x) => x.metricCode))]}
                formatter={(x) => labels[x] ?? x}
                onChange={(workloadMetric) =>
                  void setState({ workloadMetric, workloadComparison: null })
                }
              />
              <Selector
                label="Uporedivost"
                value={selected?.comparabilityKey ?? ""}
                options={metricGroups.map((x) => x.comparabilityKey)}
                formatter={(x) =>
                  `Kontekst ${metricGroups.find((g) => g.comparabilityKey === x)?.thresholdContext.value ?? "standardni"}`
                }
                onChange={(workloadComparison) =>
                  void setState({ workloadComparison })
                }
              />
            </FieldGroup>
            {data.physicalWorkload.hasMultipleComparabilityContexts ? (
              <Alert>
                <AlertTitle>Više konteksta uporedivosti</AlertTitle>
                <AlertDescription>
                  Grupe nisu spojene jer imaju različite pragove ili
                  metodologije.
                </AlertDescription>
              </Alert>
            ) : null}
            {selected ? (
              <>
                <section className="grid gap-3 sm:grid-cols-3">
                  <Stat
                    label={labels[selected.metricCode] ?? selected.metricCode}
                    value={formatWorkload(selected)}
                  />
                  <Stat label="Broj zapisa" value={selected.workloadCount} />
                  <Stat label="Igrača" value={selected.playerCount} />
                </section>
                <p className="text-muted-foreground text-sm">
                  Agregacija:{" "}
                  {selected.aggregationKind === "SUM" ? "zbir" : "maksimum"}.
                  Prag: {selected.thresholdContext.value ?? "standardni"}{" "}
                  {selected.thresholdContext.unitCode ?? ""}. Metodologija:{" "}
                  {selected.methodContext.key ?? "nije navedena"}{" "}
                  {selected.methodContext.version ?? ""}.
                </p>
                <ScrollArea className="h-44 rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Period</TableHead>
                        <TableHead>Kontekst</TableHead>
                        <TableHead>Zapisi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell>
                          {formatDate(selected.firstOccurredOn)} –{" "}
                          {formatDate(selected.lastOccurredOn)}
                        </TableCell>
                        <TableCell>{selected.contextType}</TableCell>
                        <TableCell>{selected.contextCount}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </ScrollArea>
              </>
            ) : null}
            {data.physicalWorkload.truncated ? (
              <p className="text-muted-foreground text-sm">
                Prikazano {data.physicalWorkload.returnedGroupCount} od{" "}
                {data.physicalWorkload.availableGroupCount} dostupnih grupa.
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-muted-foreground">
            Nema potvrđenih fizičkih podataka; pregledi i importi bez potvrde
            nisu službeni podaci.
          </p>
        )}
        <Button
          variant="secondary"
          className="self-start"
          nativeButton={false}
          render={<Link to={routePaths.trainingGps} />}
        >
          Otvori treninge i GPS
        </Button>
      </CardContent>
    </Card>
  );
}
function Selector({
  label,
  value,
  options,
  formatter = (x: string) => x,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  formatter?: (x: string) => string;
  onChange: (x: string) => void;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={(x) => onChange(x ?? "")}>
        <SelectTrigger id={id}>
          <SelectValue>{formatter(value)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((x) => (
              <SelectItem key={x} value={x}>
                {formatter(x)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}
const goalsChartConfig = {
  za: { label: "FK Velež", color: "var(--primary)" },
  protiv: { label: "Protivnik", color: "var(--chart-2)" },
} satisfies ChartConfig;
const leadersChartConfig = {
  vrijednost: { label: "Vrijednost", color: "var(--chart-1)" },
} satisfies ChartConfig;

function Chart({
  title,
  data,
  horizontal = false,
}: {
  title: string;
  data: { name: string; za?: number; protiv?: number; vrijednost?: number }[];
  horizontal?: boolean;
}) {
  const chartId = `graf-${title.toLocaleLowerCase("bs-BA").replaceAll(/[^a-z0-9]+/g, "-")}`;
  return (
    <figure
      aria-describedby={`${chartId}-description`}
      aria-labelledby={`${chartId}-title`}
    >
      <figcaption
        id={`${chartId}-title`}
        className={horizontal ? "sr-only" : "mb-2 text-sm font-semibold"}
      >
        {title}
      </figcaption>
      <p id={`${chartId}-description`} className="sr-only">
        {title}. Tablica ili lista iznad sadrži isti podatak.
      </p>
      <ChartContainer
        className={
          horizontal
            ? "h-64 w-full"
            : "bg-muted h-48 w-full rounded-lg p-2 sm:h-56"
        }
        config={horizontal ? leadersChartConfig : goalsChartConfig}
      >
        <BarChart
          data={data}
          layout={horizontal ? "vertical" : "horizontal"}
          barGap={5}
          margin={{ top: 8, right: 8 }}
        >
          {horizontal ? null : (
            <defs>
              <pattern
                id={`${chartId}-opponent`}
                width="9"
                height="9"
                patternUnits="userSpaceOnUse"
              >
                <rect width="9" height="9" fill="var(--color-protiv)" />
                <path d="M0 9 9 0" stroke="var(--background)" strokeWidth="1" />
              </pattern>
            </defs>
          )}
          {!horizontal && (
            <CartesianGrid vertical={false} stroke="var(--border)" />
          )}
          <XAxis
            type={horizontal ? "number" : "category"}
            dataKey={horizontal ? undefined : "name"}
            tick={{ fill: "var(--foreground)" }}
            tickMargin={8}
            tickLine={false}
          />
          <YAxis
            type={horizontal ? "category" : "number"}
            dataKey={horizontal ? "name" : undefined}
            tick={{ fill: "var(--foreground)" }}
            allowDecimals={horizontal}
            width={horizontal ? 110 : 28}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          {horizontal ? null : (
            <ChartLegend
              content={<ChartLegendContent />}
              itemSorter={(item) => (item.dataKey === "za" ? 0 : 1)}
            />
          )}
          <Bar
            dataKey={horizontal ? "vrijednost" : "za"}
            fill={horizontal ? "var(--color-vrijednost)" : "var(--color-za)"}
            isAnimationActive={false}
            maxBarSize={38}
            radius={horizontal ? [0, 3, 3, 0] : [3, 3, 0, 0]}
          />
          {!horizontal ? (
            <Bar
              dataKey="protiv"
              fill={`url(#${chartId}-opponent)`}
              isAnimationActive={false}
              maxBarSize={38}
              radius={[3, 3, 0, 0]}
            />
          ) : null}
        </BarChart>
      </ChartContainer>
    </figure>
  );
}
function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="min-w-0 px-2 py-3 sm:px-3">
      <p className="text-muted-foreground text-sm wrap-anywhere">{label}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
function formatWorkload(group: DashboardWorkloadGroup) {
  const value = group.aggregateValue.toLocaleString("bs-BA");
  return group.unitCode === "METERS"
    ? `${value} m`
    : group.unitCode === "METERS_PER_SECOND"
      ? `${value} m/s`
      : group.unitCode === "SECONDS"
        ? `${value} s`
        : group.unitCode === "ARBITRARY_UNITS"
          ? `${value} AU`
          : value;
}
function Retry({ title, retry }: { title: string; retry: () => unknown }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <Button variant="secondary" onClick={() => void retry()}>
          Pokušaj ponovo
        </Button>
      </AlertDescription>
    </Alert>
  );
}
function DashboardSkeleton({
  includeFilters = false,
}: {
  includeFilters?: boolean;
}) {
  return (
    <div className="flex flex-col gap-6" role="status">
      <span className="sr-only">Učitavanje pregleda…</span>
      {includeFilters ? (
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_7rem]">
          {[0, 1].map((field) => (
            <div key={field} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="app-control w-full" />
            </div>
          ))}
          <Skeleton className="app-control w-28 self-end" />
          <Skeleton className="h-5 w-48" />
        </div>
      ) : null}
      <Skeleton className="h-5 w-52 max-w-full" />
      <div className="grid items-start gap-6 xl:grid-cols-2" aria-hidden="true">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-56 max-w-full" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="bg-muted flex items-center justify-between gap-4 rounded-lg p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-3 w-3/5" />
                <Skeleton className="h-5 w-24 max-w-full" />
              </div>
              <Skeleton className="h-10 w-16" />
            </div>
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-48 w-full sm:h-56" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-56 max-w-full" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-5 w-1/2" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
