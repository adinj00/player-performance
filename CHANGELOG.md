# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- Staff sessions are checked against PostgreSQL. Signing out revokes the current session, and a new sign in in the same browser replaces the earlier session. Staff sign in again once after deployment. See the [staff sessions release note](docs/development/postgresql.md#staff-sessions-release-note).
- Moved the backend, tests and PostgreSQL helper to .NET 10 LTS, with a pinned Windows SDK and local EF tool. Existing data, staff workflows and security contracts remain supported. See [spec 0005](docs/specs/0005-dotnet-10-lts-upgrade/index.md) and the [Windows setup and recovery guide](docs/development/dotnet-upgrade.md).

### Fixed

- Player and goalkeeper statistics audit records now capture previous values before an update. Historical records are unchanged. Wider audit history work remains open under Feature 11.
- Windows checkout preserves the exact Microsoft migration skill bytes, SDK setup checks the actual installed version, and the guarded SQL self check protects date, time, UTC and null output.
