"""The exact synthetic legacy migration repair fixture from specification 0002."""
import json
from postgres import OwnedRun, SCRATCH, WorkflowParser, fail

BASE = [
    "20260709232300_AddIdentityFoundation",
    "20260710120000_InitialPersistenceBaseline",
    "20260710124807_AddStaffAccessProfiles",
    "20260710125149_AddStaffAccessProfileUserForeignKey",
    "20260710131639_AddSettingsSeasonsAndCompetitions",
    "20260710143906_AddTeamsSelections",
    "20260710152754_AddStaffUsersTeamScopeLifecycle",
]
SYNTHETIC = "20260711110000_AddVenuesAndOpponents"
REPAIR = "20260711082629_RepairVenuesAndOpponentsSchema"


def rows(owned, sql):
    return [json.loads(line) for line in owned.check(sql).splitlines() if line.startswith("[")]


def history(owned):
    return rows(owned, 'SELECT "MigrationId", "ProductVersion" FROM public."__EFMigrationsHistory" ORDER BY "MigrationId";')


def legacy(owned):
    if not SCRATCH.fullmatch(owned.data["project"]):
        fail("The legacy fixture requires a new disposable database.")
    if rows(owned, "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';") != [[0]]:
        fail("The legacy fixture requires an empty schema.")
    base_update = owned.ef("migrate", BASE[-1])
    original = history(owned)
    assert [row[0] for row in original] == BASE
    absent = "SELECT to_regclass('public.venues')::text, to_regclass('public.opponents')::text, to_regclass('public.\"PK_venues\"')::text, to_regclass('public.\"PK_opponents\"')::text, to_regclass('public.\"IX_venues_normalized_name\"')::text, to_regclass('public.\"IX_opponents_normalized_name\"')::text;"
    assert rows(owned, absent) == [[None] * 6]
    owned.check(f'INSERT INTO public."__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES (\'{SYNTHETIC}\', \'8.0.10\');')
    starting = history(owned)
    assert starting == sorted(original + [[SYNTHETIC, "8.0.10"]])
    assert rows(owned, absent) == [[None] * 6]
    discovery = owned.ef("list")
    discovered = [line.split()[0] for line in discovery.splitlines() if line.startswith("2026")]
    assert REPAIR in discovered and SYNTHETIC not in discovered
    update = owned.ef("migrate")
    assert REPAIR in update
    final = history(owned)
    assert len(final) == len(discovered) + 1 and {row[0] for row in final} == set(discovered) | {SYNTHETIC}
    assert all(row in final for row in starting)
    assert sum(row[0] == REPAIR for row in final) == 1
    columns = rows(owned, "SELECT table_name,column_name,udt_name,is_nullable,character_maximum_length,column_default FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('venues','opponents') ORDER BY table_name,ordinal_position;")
    expected = [("Id", "uuid", None), ("name", "varchar", 120), ("normalized_name", "varchar", 120),
                ("is_archived", "bool", None), ("created_at_utc", "timestamptz", None), ("updated_at_utc", "timestamptz", None)]
    for table in ("opponents", "venues"):
        actual = [row for row in columns if row[0] == table]
        assert [(row[1], row[2], row[4]) for row in actual] == expected
        assert all(row[3] == "NO" for row in actual)
        assert actual[3][5] == "false"
    constraints = rows(owned, "SELECT c.relname,p.conname,pg_get_constraintdef(p.oid) FROM pg_constraint p JOIN pg_class c ON c.oid=p.conrelid WHERE c.relnamespace='public'::regnamespace AND c.relname IN ('venues','opponents') AND p.contype='p' ORDER BY c.relname,p.conname;")
    assert constraints == [[table, f"PK_{table}", 'PRIMARY KEY ("Id")'] for table in ("opponents", "venues")]
    indexes = rows(owned, "SELECT tablename,indexname,indexdef FROM pg_indexes WHERE schemaname='public' AND tablename IN ('venues','opponents') ORDER BY tablename,indexname;")
    for table in ("venues", "opponents"):
        assert [table, f"IX_{table}_normalized_name", f'CREATE UNIQUE INDEX "IX_{table}_normalized_name" ON public.{table} USING btree (normalized_name)'] in indexes
    assert rows(owned, "SELECT to_regclass('public.player_team_assignments')::text;") == [["player_team_assignments"]]
    assert "(Pending)" not in owned.ef("list")
    repeat = owned.ef("migrate")
    assert "No migrations were applied" in repeat
    assert history(owned) == final
    return dict(base_update=base_update, starting_history=starting, final_history=final, columns=columns, constraints=constraints, indexes=indexes, repeat=repeat)


if __name__ == "__main__":
    parser = WorkflowParser(description=__doc__)
    parser.add_argument("--receipt", required=True)
    arguments = parser.parse_args()
    print(json.dumps(legacy(OwnedRun(arguments.receipt)), indent=2))
