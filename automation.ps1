param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$ScriptArgs
)

$binPath = Join-Path $PSScriptRoot "bin\automation.js"
& node $binPath @ScriptArgs
exit $LASTEXITCODE
