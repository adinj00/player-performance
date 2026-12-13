export function MatchScore({
  teamScore,
  opponentScore,
}: {
  teamScore: number | null;
  opponentScore: number | null;
}) {
  return (
    <strong className="app-score font-heading inline-flex items-center gap-[0.2em] text-2xl leading-none font-medium whitespace-nowrap sm:text-4xl">
      <span className="bg-primary text-primary-foreground min-w-[1.1em] rounded-md px-[0.22em] py-[0.16em] text-center">
        {teamScore ?? "–"}
      </span>{" "}
      <span className="text-muted-foreground">:</span>{" "}
      <span className="min-w-[0.7em] text-center">{opponentScore ?? "–"}</span>
    </strong>
  );
}
