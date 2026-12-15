param([ValidateSet('x64', 'arm64')][string]$Architecture = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString().ToLowerInvariant())
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path $PSScriptRoot -Parent
$version = (Get-Content -LiteralPath (Join-Path $repoRoot 'global.json') -Raw | ConvertFrom-Json).sdk.version
$installDirectory = Join-Path $repoRoot '.dotnet'
$dotnet = Join-Path $installDirectory 'dotnet.exe'
if (Test-Path -LiteralPath $dotnet) {
    $installedSdks = @(& $dotnet --list-sdks)
    if ($LASTEXITCODE -ne 0) { throw 'The local dotnet host could not list installed SDKs.' }
    if (@($installedSdks -match "^$([regex]::Escape($version)) ").Count -gt 0) {
        Write-Host "SDK $version is already installed at $installDirectory."
        return
    }
}
$metadata = Invoke-RestMethod 'https://builds.dotnet.microsoft.com/dotnet/release-metadata/10.0/releases.json'
$sdk = $metadata.releases.sdks | Where-Object version -eq $version | Select-Object -First 1
$archive = $sdk.files | Where-Object { $_.rid -eq "win-$Architecture" -and $_.url.EndsWith('.zip') } | Select-Object -First 1
if (-not $archive) { throw "The pinned stable Windows $Architecture SDK was not found in Microsoft release metadata." }
$download = Join-Path ([IO.Path]::GetTempPath()) "pp-dotnet-$([guid]::NewGuid()).zip"
try {
    & curl.exe --fail --location --silent --show-error $archive.url --output $download
    if ($LASTEXITCODE -ne 0) { throw 'SDK download failed.' }
    if ((Get-FileHash -LiteralPath $download -Algorithm SHA512).Hash -ne $archive.hash) { throw 'Microsoft SDK archive checksum mismatch.' }
    Expand-Archive -LiteralPath $download -DestinationPath $installDirectory -Force
}
finally { if (Test-Path -LiteralPath $download) { Remove-Item -LiteralPath $download -Force } }
Write-Host "Installed SDK $version ($Architecture) at $installDirectory."
Write-Host "Source: $($archive.url)"
Write-Host "SHA512: $($archive.hash)"
& $dotnet --list-sdks
& $dotnet --list-runtimes
