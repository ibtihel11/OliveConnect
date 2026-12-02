<#
 Vérifie les mesures de sécurité et de performance du serveur web (Nginx) et produit un tableau PASS/FAIL
#>
param(
  [string]$HttpsUrl = "https://localhost",
  [string]$HttpUrl  = "http://localhost",
  [string]$LoginPath = "/api/auth/login",
  [switch]$NoWait    # ne pas attendre la recharge du quota de login avant le test 429
)

$results = New-Object System.Collections.Generic.List[object]
function Add-Result([string]$Category, [string]$Name, [bool]$Ok, [string]$Detail) {
  $results.Add([pscustomobject]@{ Categorie = $Category; Test = $Name; Resultat = $(if ($Ok) { "PASS" } else { "FAIL" }); Detail = $Detail })
}
function Headers([string]$Url, [string[]]$Extra = @()) {
  ((& curl.exe -sk -D - -o NUL --max-time 20 @Extra $Url) -join "`n")
}
function Code([string]$Url, [string[]]$Extra = @()) {
  [string](& curl.exe -sk -o NUL -w "%{http_code}" --max-time 20 @Extra $Url)
}

# HTTP/2 : curl.exe de Windows n'en dispose pas toujours ; on bascule alors sur un curl dans Docker
function Get-Http2Headers {
  $v = (& curl.exe --version) -join " "
  if ($v -match "HTTP2") { return (Headers $HttpsUrl @("--http2")) }
  $u = $HttpsUrl -replace '//localhost', '//host.docker.internal'
  return ((docker run --rm curlimages/curl:latest -sk -I --http2 --max-time 20 $u 2>$null) -join "`n")
}

# ---------------- SECURITE ----------------
$redir = & curl.exe -s -o NUL -w "%{http_code} %{redirect_url}" --max-time 15 "$HttpUrl/some/page?x=1"
Add-Result "Securite" "Redirection HTTP -> HTTPS (301)" ($redir -match "^301 https://") $redir

$h = Headers "$HttpsUrl/"
Add-Result "Securite" "HTTPS actif (200)" ($h -match "(?m)^HTTP/\S+ 200") (($h -split "`n")[0])
Add-Result "Securite" "Signature masquee (pas de version Nginx)" (($h -match "(?im)^server:\s*nginx\s*$") -and ($h -notmatch "(?i)nginx/\d")) (([regex]::Match($h, "(?im)^server:.*$")).Value)
Add-Result "Securite" "Pas de X-Powered-By" ($h -notmatch "(?i)x-powered-by") ""
foreach ($name in @("Strict-Transport-Security", "X-Content-Type-Options", "X-Frame-Options", "Content-Security-Policy", "Referrer-Policy")) {
  Add-Result "Securite" "En-tete $name" ($h -match "(?im)^$name\s*:") ""
}
foreach ($p in @("/.env", "/.git/config", "/actuator/metrics", "/actuator/env", "/api/dev/token?userId=u&role=ADMINISTRATEUR")) {
  $c = Code "$HttpsUrl$p"
  Add-Result "Securite" "Acces bloque : $p" ($c -eq "404") "HTTP $c"
}
$c = Code "$HttpsUrl/actuator/health"
Add-Result "Securite" "Sonde de sante accessible : /actuator/health" ($c -eq "200") "HTTP $c"
$c = [string](& curl.exe -sk -o NUL -w "%{http_code}" -X TRACE --max-time 15 "$HttpsUrl/")
Add-Result "Securite" "Methode TRACE refusee" ($c -eq "405") "HTTP $c"

if (-not $NoWait) {
  Write-Host "Attente de 65 s : recharge du quota de login (5 requetes/minute) pour une preuve lisible..." -ForegroundColor DarkGray
  Start-Sleep -Seconds 65
}
$codes = 1..15 | ForEach-Object {
  [string](& curl.exe -sk -o NUL -w "%{http_code}" -X POST -H "Content-Type: application/json" -d '{"email":"x@x.tn","password":"x"}' --max-time 15 "$HttpsUrl$LoginPath")
}
$n429 = ($codes | Where-Object { $_ -eq "429" }).Count
Add-Result "Securite" "Limitation de debit sur le login (429)" ($n429 -ge 1) "15 requetes rapides -> $n429 reponse(s) 429 : $($codes -join ' ')"

$c = [string](& curl.exe -s -o NUL -w "%{http_code}" --max-time 4 "http://localhost:8080/actuator/health")
Add-Result "Securite" "Backend non expose directement (port 8080 ferme)" ($c -eq "000") "HTTP $c (000 = injoignable, attendu)"

# ---------------- PERFORMANCE ----------------
$html = (& curl.exe -sk --max-time 20 "$HttpsUrl/") -join "`n"
$js = ([regex]::Match($html, '/assets/[^"''\s]+\.js')).Value
if ($js) {
  $hg = Headers "$HttpsUrl$js" @("-H", "Accept-Encoding: gzip")
  Add-Result "Performance" "Compression gzip ($js)" ($hg -match "(?im)^content-encoding:\s*gzip") (([regex]::Match($hg, "(?im)^content-encoding:.*$")).Value)
  Add-Result "Performance" "Cache navigateur 1 an + immutable" ($hg -match "(?im)^cache-control:.*immutable") (([regex]::Match($hg, "(?im)^cache-control:.*$")).Value)
} else {
  Add-Result "Performance" "Fichier JS du frontend trouve" $false "Aucun /assets/*.js dans la page d'accueil"
}
Add-Result "Performance" "index.html toujours revalide (no-cache)" ($h -match "(?im)^cache-control:\s*no-cache") ""
$h2proto = Get-Http2Headers
Add-Result "Performance" "HTTP/2 actif" ($h2proto -match "(?m)^HTTP/2 ") $(if ($h2proto) { ($h2proto -split "`n")[0] } else { "pas de reponse : verifier la colonne Protocol (h2) dans Chrome > F12 > Network" })

$probe = [guid]::NewGuid().ToString("N")
$u = "$HttpsUrl/api/public/carte?probe=$probe"
$h1 = Headers $u
$h2 = Headers $u
$s1 = ([regex]::Match($h1, "(?im)^x-cache-status:\s*(\S+)")).Groups[1].Value
$s2 = ([regex]::Match($h2, "(?im)^x-cache-status:\s*(\S+)")).Groups[1].Value
Add-Result "Performance" "Cache Nginx de la carte publique (MISS puis HIT)" (($s1 -eq "MISS") -and ($s2 -eq "HIT")) "1re requete : $s1 ; 2e requete : $s2"

$t = & curl.exe -sk -o NUL -w "%{time_total}" --max-time 20 "$HttpsUrl/api/public/carte?probe=$([guid]::NewGuid().ToString('N'))"
Add-Result "Performance" "Carte (sans cache) en moins de 10 s" ([double]($t -replace ",", ".") -lt 10) "$t s"

$results | Format-Table -AutoSize -Wrap
$fail = ($results | Where-Object Resultat -eq "FAIL").Count
Write-Host ("Resume : {0} / {1} tests reussis" -f ($results.Count - $fail), $results.Count) -ForegroundColor $(if ($fail -eq 0) { "Green" } else { "Yellow" })
$out = Join-Path $PSScriptRoot "..\verify-result.txt"
($results | Format-Table -AutoSize -Wrap | Out-String) | Set-Content $out -Encoding utf8
Write-Host "Resultat enregistre dans $out"
