import type {
  MatchReportAction,
  MatchReportStatus,
} from "@/features/matches/types/match";

export const reportStatusLabels: Record<MatchReportStatus, string> = {
  DRAFT: "Nacrt",
  READY_FOR_REVIEW: "Spremno za pregled",
  VERIFIED: "Verificirano",
  NEEDS_CORRECTION: "Potrebna korekcija",
  ARCHIVED: "Arhivirano",
};

export const reportStatusVariants = {
  DRAFT: "secondary",
  READY_FOR_REVIEW: "info",
  VERIFIED: "success",
  NEEDS_CORRECTION: "warning",
  ARCHIVED: "outline",
} as const satisfies Record<MatchReportStatus, string>;

export function hasReportAction(
  actions: MatchReportAction[] | undefined,
  action: MatchReportAction,
) {
  return actions?.includes(action) ?? false;
}
