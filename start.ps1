# ワークフロー承認システム 起動スクリプト

Write-Host "================================" -ForegroundColor Cyan
Write-Host "ワークフロー承認システム" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# データベース接続チェック
Write-Host "📊 データベース接続確認中..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001/api/health" -Method GET -ErrorAction Stop
    $health = $response.Content | ConvertFrom-Json
    
    if ($health.status -eq "ok" -and $health.database -eq "connected") {
        Write-Host "✅ バックエンドサーバー: 正常稼働中 (http://localhost:3001)" -ForegroundColor Green
        Write-Host "✅ データベース: 接続成功" -ForegroundColor Green
    } else {
        Write-Host "⚠️  データベース接続に問題があります" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ バックエンドサーバーが起動していません" -ForegroundColor Red
    Write-Host ""
    Write-Host "バックエンドを起動します..." -ForegroundColor Yellow
    Start-Process -FilePath "node" -ArgumentList "backend/server.js" -WorkingDirectory "C:\Users\user\gh\wkflowxml2" -WindowStyle Hidden
    Start-Sleep -Seconds 3
    Write-Host "✅ バックエンドサーバーを起動しました" -ForegroundColor Green
}

Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
Write-Host "🌐 アクセスURL" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "フロントエンド: " -NoNewline
Write-Host "http://localhost:5180" -ForegroundColor Green
Write-Host "バックエンドAPI: " -NoNewline
Write-Host "http://localhost:3001/api" -ForegroundColor Green
Write-Host ""

Write-Host "================================" -ForegroundColor Cyan
Write-Host "👥 サンプルユーザー" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "申請者（山田太郎）: user" -ForegroundColor White
Write-Host "  - 営業部" -ForegroundColor Gray
Write-Host ""
Write-Host "承認者（鈴木一郎）: manager" -ForegroundColor White
Write-Host "  - 営業部 課長" -ForegroundColor Gray
Write-Host ""
Write-Host "承認者（田中花子）: director" -ForegroundColor White
Write-Host "  - 営業部 部長" -ForegroundColor Gray
Write-Host ""

Write-Host "================================" -ForegroundColor Cyan
Write-Host "📝 利用手順" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. ブラウザで http://localhost:5180 を開く" -ForegroundColor White
Write-Host "2. 「新規申請」から備品購入申請を選択" -ForegroundColor White
Write-Host "3. フォームに入力して申請" -ForegroundColor White
Write-Host "4. 「承認タスク」で承認を確認（承認者視点）" -ForegroundColor White
Write-Host "5. 「マイ申請」で申請履歴を確認" -ForegroundColor White
Write-Host ""

Write-Host "ブラウザを開きますか? (Y/N): " -NoNewline -ForegroundColor Yellow
$response = Read-Host

if ($response -eq "Y" -or $response -eq "y") {
    Start-Process "http://localhost:5180"
    Write-Host "✅ ブラウザを起動しました" -ForegroundColor Green
}

Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
Write-Host "終了するには Ctrl+C を押してください" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
