import { LoadingState } from "@/components/common/loading-state";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useSearchParams, useParams } from "react-router-dom";

import { routePaths } from "@/app/route-paths";
import { MatchScore } from "@/components/common/match-score";
import { PageBreadcrumb } from "@/components/common/page-breadcrumb";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { matchesApi } from "@/features/matches/api/matches-api";
import {
  MatchArchiveDialog,
  MatchEditDialog,
} from "@/features/matches/components/match-dialogs";
import { useSession } from "@/features/auth/hooks/use-session";
import { LineupTab } from "@/features/matches/components/lineup-tab";
import { StatisticsTab } from "@/features/matches/components/statistics-tab";
import { ReportReviewTab } from "@/features/matches/components/report-review-tab";
import { MediaLinksSection } from "@/features/media";
import { WorkloadTable } from "@/features/training/workloads";
import { CreateImport } from "@/features/imports/imports-page";
import {
  importQueryKeys,
  importsApi,
} from "@/features/imports/api/imports-api";
import { settingsApi } from "@/features/settings/api";
import type {
  MatchReportResponse,
  MatchResponse,
} from "@/features/matches/types/match";
import {
  locationLabels,
  matchStatusLabels,
} from "@/features/matches/utils/display";
import {
  reportStatusVariants,
  reportStatusLabels,
} from "@/features/matches/utils/reports";
import { formatUtcDateTime } from "@/lib/date-format";

const matchTabs = [
  { value: "overview", label: "Pregled" },
  { value: "lineup", label: "Sastav" },
  { value: "statistics", label: "Statistika" },
  { value: "physical", label: "GPS / Fizički podaci" },
  { value: "video", label: "Mediji" },
  { value: "audit", label: "Revizija" },
] as const;

const futureTabs = matchTabs.filter(
  (tab) => !["overview", "lineup", "statistics"].includes(tab.value),
);

export function MatchDetailPage() {
  const { matchId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useSession();
  const [editing, setEditing] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const activeTab =
    matchTabs.find((tab) => tab.value === searchParams.get("tab"))?.value ??
    "overview";
  const selectTab = (tab: (typeof matchTabs)[number]["value"]) => {
    const next = new URLSearchParams(searchParams);
    if (tab === "overview") next.delete("tab");
    else next.set("tab", tab);
    setSearchParams(next);
  };
  const match = useQuery({
    queryKey: ["match", matchId],
    queryFn: () => matchesApi.get(matchId!),
    enabled: !!matchId,
    retry: false,
  });
  // The statistics and review tabs own the report request.
  const report = useQuery<MatchReportResponse>({
    queryKey: ["match-report", matchId],
    queryFn: () => matchesApi.getReport(matchId!),
    enabled: false,
    retry: false,
  });
  if (match.isLoading) return <LoadingState layout="detail" />;
  if (match.isError || !match.data)
    return (
      <Alert variant="destructive">
        <AlertTitle>Utakmica nije dostupna</AlertTitle>
        <AlertDescription>
          Nemate pristup ovoj utakmici ili zapis više ne postoji.
        </AlertDescription>
      </Alert>
    );
  const data = match.data;
  const canEdit =
    user?.primaryRole === "ADMIN" ||
    (user?.primaryRole === "DATA_OPERATOR" &&
      (user.teamScope.type === "ALL" ||
        user.teamScope.selectedTeamIds.includes(data.team.id)));
  return (
    <div className="flex flex-col gap-6">
      <PageBreadcrumb
        parent={{ label: "Utakmice", to: routePaths.matches }}
        current={`${data.team.name} – ${data.opponent.name}`}
      />
      <Card className="gap-0 py-0">
        <CardContent className="grid items-center gap-3 p-5 has-[[data-slot=match-score]]:grid-cols-[minmax(0,1fr)_auto] sm:gap-6 sm:p-6">
          <header className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">
                {matchStatusLabels[data.status]}
              </Badge>
              {report.data ? (
                <Badge variant={reportStatusVariants[report.data.status]}>
                  {reportStatusLabels[report.data.status]}
                </Badge>
              ) : null}
              {data.isArchived ? (
                <Badge variant="secondary">Arhivirana</Badge>
              ) : null}
            </div>
            <h1
              className="font-heading scroll-mt-24 text-2xl leading-tight wrap-anywhere outline-none sm:text-3xl lg:text-4xl"
              data-route-heading
              tabIndex={-1}
            >
              {data.team.name} – {data.opponent.name}
            </h1>
          </header>
          {data.status === "PLAYED" ? (
            <div
              data-slot="match-score"
              className="app-score-panel rounded-lg px-3 py-3 text-center sm:min-w-28 sm:px-4"
            >
              <p className="text-muted-foreground mb-1.5 text-xs font-medium">
                Rezultat
              </p>
              <MatchScore
                teamScore={data.teamScore}
                opponentScore={data.opponentScore}
              />
            </div>
          ) : null}
          <p className="text-muted-foreground col-span-full text-sm leading-5">
            <time dateTime={data.kickoffAtUtc}>
              {formatUtcDateTime(data.kickoffAtUtc)}
            </time>{" "}
            · {data.competition.name}
            {data.round ? ` · ${data.round}` : ""}
          </p>
        </CardContent>
        {canEdit || user?.primaryRole === "ADMIN" ? (
          <CardFooter className="flex flex-wrap gap-2 px-5 py-3 sm:px-6">
            {canEdit ? (
              <Button onClick={() => setEditing(true)} variant="secondary">
                Uredi utakmicu
              </Button>
            ) : null}
            {user?.primaryRole === "ADMIN" ? (
              <Button
                onClick={() => setArchiveOpen(true)}
                variant={data.isArchived ? "secondary" : "destructive"}
              >
                {data.isArchived ? "Vrati iz arhive" : "Arhiviraj"}
              </Button>
            ) : null}
          </CardFooter>
        ) : null}
      </Card>
      <Tabs
        value={activeTab}
        onValueChange={(tab) => selectTab(tab as typeof activeTab)}
      >
        <div className="md:hidden">
          <Select
            value={activeTab}
            onValueChange={(tab) => {
              if (tab) selectTab(tab as typeof activeTab);
            }}
          >
            <SelectTrigger
              aria-label="Odaberite sadržaj utakmice"
              className="w-full"
            >
              <SelectValue>
                {matchTabs.find((tab) => tab.value === activeTab)?.label}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {matchTabs.map((tab) => (
                  <SelectItem key={tab.value} value={tab.value}>
                    {tab.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <TabsList aria-label="Sadržaj utakmice" className="hidden md:flex">
          {matchTabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview">
          <Card>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground text-sm">Sezona</dt>
                  <dd>{data.season.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-sm">Takmičenje</dt>
                  <dd>{data.competition.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-sm">Selekcija</dt>
                  <dd>{data.team.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-sm">Protivnik</dt>
                  <dd>{data.opponent.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-sm">Lokacija</dt>
                  <dd>{locationLabels[data.locationType]}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-sm">Mjesto</dt>
                  <dd>{data.venue?.name ?? "Nije određeno"}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="lineup">
          <LineupTab match={data} />
        </TabsContent>
        <TabsContent value="statistics">
          <StatisticsTab match={data} />
        </TabsContent>
        <TabsContent value="physical">
          <MatchPhysicalTab match={data} />
        </TabsContent>
        <TabsContent value="video">
          <MatchMediaTab matchId={data.id} />
        </TabsContent>
        <TabsContent value="audit">
          <ReportReviewTab
            match={data}
            onNavigate={(tab) => {
              selectTab(tab);
            }}
          />
        </TabsContent>
        {futureTabs
          .filter(
            (tab) =>
              tab.value !== "audit" &&
              tab.value !== "video" &&
              tab.value !== "physical",
          )
          .map((tab) => (
            <TabsContent key={tab.value} value={tab.value}>
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>{tab.label}</EmptyTitle>
                  <EmptyDescription>
                    Ovaj dio još nije dostupan.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </TabsContent>
          ))}
      </Tabs>
      {editing ? (
        <MatchEditDialog match={data} onClose={() => setEditing(false)} />
      ) : null}
      {archiveOpen ? (
        <MatchArchiveDialog
          match={data}
          onClose={() => setArchiveOpen(false)}
        />
      ) : null}
    </div>
  );
}

function MatchPhysicalTab({ match }: { match: MatchResponse }) {
  const { user } = useSession();
  const matchId = match.id;
  const workloads = useQuery({
    queryKey: ["match", matchId, "physical-workloads"],
    queryFn: () => matchesApi.physicalWorkloads(matchId),
    retry: false,
  });
  const capabilities = useQuery({
    queryKey: importQueryKeys.capabilities,
    queryFn: importsApi.capabilities,
    enabled:
      user?.primaryRole === "ADMIN" ||
      (user?.primaryRole === "DATA_OPERATOR" && user.permissions.canImportData),
  });
  const teams = useQuery({
    queryKey: ["settings", "teams", "match-import"],
    queryFn: () => settingsApi.listTeams(false),
  });
  const imports = useQuery({
    queryKey: importQueryKeys.list({ matchId }),
    queryFn: () => importsApi.list({ matchId }),
  });
  if (workloads.isLoading) return <LoadingState layout="table" />;
  if (workloads.isError)
    return (
      <Alert variant="destructive">
        <AlertTitle>Fizički podaci nisu dostupni</AlertTitle>
        <AlertDescription>
          Pokušajte ponovo nakon osvježavanja utakmice.
        </AlertDescription>
      </Alert>
    );
  const canImport =
    user?.primaryRole === "ADMIN" ||
    (user?.primaryRole === "DATA_OPERATOR" && user.permissions.canImportData);
  return (
    <div className="flex flex-col gap-4">
      <WorkloadTable workloads={workloads.data ?? []} />
      {canImport ? (
        <CreateImport
          disabled={match.isArchived}
          capabilities={capabilities.data}
          teams={teams.data ?? []}
          context={{ teamId: match.team.id, matchId, importType: "MATCH_GPS" }}
          onCreated={() => void imports.refetch()}
        />
      ) : null}
      <section className="flex flex-col gap-2">
        <h3 className="font-medium">Izvorni importi</h3>
        {imports.data?.items.length ? (
          imports.data.items.map((item) => (
            <Link
              className="text-link hover:text-link-hover text-sm underline"
              key={item.id}
              to={`/imports?importJobId=${item.id}`}
            >
              {item.originalFileName}
            </Link>
          ))
        ) : (
          <p className="text-muted-foreground text-sm">
            Nema importa vezanih za ovu utakmicu.
          </p>
        )}
      </section>
    </div>
  );
}

function MatchMediaTab({ matchId }: { matchId: string }) {
  const report = useQuery({
    queryKey: ["match", matchId, "report"],
    queryFn: () => matchesApi.getReport(matchId),
    retry: false,
  });
  return (
    <div className="flex flex-col gap-6">
      <MediaLinksSection
        targetId={matchId}
        targetType="MATCH"
        title="Mediji utakmice"
      />
      {report.data ? (
        <MediaLinksSection
          targetId={report.data.id}
          targetType="MATCH_REPORT"
          title="Mediji izvještaja"
        />
      ) : null}
    </div>
  );
}
