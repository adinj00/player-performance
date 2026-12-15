param([Parameter(Mandatory = $true)][string]$DotnetPath)
$ErrorActionPreference = 'Stop'
$hostPath = (Resolve-Path -LiteralPath $DotnetPath).Path
$runtimes = & $hostPath --list-runtimes
if ($LASTEXITCODE -ne 0) { throw 'The selected dotnet host could not list its shared frameworks.' }
foreach ($framework in @('Microsoft.NETCore.App', 'Microsoft.AspNetCore.App')) {
    $eligible = @($runtimes | ForEach-Object {
        if ($_ -match "^$([regex]::Escape($framework)) (10\.0\.\d+) \[") {
            [version]$matches[1]
        }
    } | Where-Object { $_ -ge [version]'10.0.16' })
    if ($eligible.Count -eq 0) {
        throw "$framework requires stable 10.0.16 or later in 10.0 in the selected host installation. Launch refused."
    }
    Write-Host "$framework $($eligible | Sort-Object -Descending | Select-Object -First 1) available through $hostPath"
}
