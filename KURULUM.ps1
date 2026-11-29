$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
Set-Location -LiteralPath $PSScriptRoot

Write-Output "Otel360 kurulumu başlıyor..."
$node = Join-Path $PSScriptRoot "runtime\nodejs\node.exe"
$npmCli = Join-Path $PSScriptRoot "runtime\nodejs\node_modules\npm\bin\npm-cli.js"
if (-not (Test-Path -LiteralPath $node) -or -not (Test-Path -LiteralPath $npmCli)) {
  throw "Taşınabilir Node/npm çalıştırıcısı bulunamadı."
}

& $node --version
& $node $npmCli --version
& $node $npmCli ci
& $node $npmCli run db:generate
& $node $npmCli run db:push
& $node $npmCli run db:seed
& $node $npmCli run typecheck
& $node $npmCli run lint
& $node $npmCli test
& $node $npmCli run build

Write-Output ""
Write-Output "Kurulum tamamlandı. Uygulamayı başlatmak için:"
Write-Output "npm start -- --hostname 127.0.0.1 --port 3000"
Write-Output "Ardından http://127.0.0.1:3000/genel-bakis adresini açın."
