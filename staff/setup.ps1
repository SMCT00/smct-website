# SMCT 직원 PC — 바탕화면 회사 앱 5개 설치 (2026-12-09 대표님 지시: 어떤 직원·새 직원이든 바로)
# 하는 일: 회사 아이콘을 내려받고, 바탕화면에 바로가기 5개를 만듭니다. 프로그램 설치·설정 변경은 하지 않습니다.
$ErrorActionPreference = 'Continue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$base = 'https://www.smct00.co.kr/staff'
$dir  = Join-Path $env:LOCALAPPDATA 'SMCT\icons'
New-Item -ItemType Directory -Force $dir | Out-Null
$desk = [Environment]::GetFolderPath('Desktop')
$br = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$apps = @(
  @{ n = '1_슈퍼앱';      u = 'https://www.smct00.co.kr/ceo/';         i = 'superapp/smct-superapp-v3.ico' },
  @{ n = '2_정산서앱';    u = 'https://www.smct00.co.kr/acct/settle';  i = 'settle/smct-settle-v3.ico' },
  @{ n = '3_현장경비앱';  u = 'https://www.smct00.co.kr/jeongsan/';    i = 'expense/smct-expense-v3.ico' },
  @{ n = 'SMCT 홈페이지'; u = 'https://www.smct00.co.kr/';             i = 'home/smct-home-v3.ico' },
  @{ n = 'DMI 자재마당';  u = 'https://dmi00.co.kr/';                  i = 'dmi/smct-dmi-v3.ico' }
)
$sh = New-Object -ComObject WScript.Shell
$ok = 0
foreach ($a in $apps) {
  $ico = Join-Path $dir (Split-Path $a.i -Leaf)
  try { Invoke-WebRequest -UseBasicParsing "https://www.smct00.co.kr/icons/$($a.i)" -OutFile $ico } catch { }
  try {
    if ($br) {
      $l = $sh.CreateShortcut((Join-Path $desk ($a.n + '.lnk')))
      $l.TargetPath = $br; $l.Arguments = "--app=$($a.u)"; $l.Description = 'SMCT ' + $a.n
      if (Test-Path $ico) { $l.IconLocation = "$ico,0" }
      $l.Save()
    } else {
      $t = "[InternetShortcut]`r`nURL=$($a.u)`r`n" + $(if (Test-Path $ico) { "IconFile=$ico`r`nIconIndex=0`r`n" } else { '' })
      [IO.File]::WriteAllText((Join-Path $desk ($a.n + '.url')), $t)
    }
    Write-Host ("  [완료] " + $a.n) -ForegroundColor Green; $ok++
  } catch { Write-Host ("  [실패] " + $a.n + " — " + $_.Exception.Message) -ForegroundColor Red }
}
try { & ie4uinit.exe -show } catch { }
Write-Host ""
if ($ok -eq 5) { Write-Host "  바탕화면에 SMCT 앱 5개를 만들었습니다." -ForegroundColor Yellow }
else { Write-Host "  $ok 개 만들었습니다. 안 된 것은 웍스 내부업무방에 알려 주세요." -ForegroundColor Yellow }
if (-not $br) { Write-Host "  (크롬·엣지를 못 찾아 인터넷 바로가기로 만들었습니다)" }
Write-Host "  슈퍼앱·정산서앱은 처음 열 때 휴대폰 문자 인증 후, 승인된 분만 들어갑니다."
