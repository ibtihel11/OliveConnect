# OliveConnect - tests M2 (alertes et notifications), sans aucun outil a installer.
# Usage (depuis la racine du projet, application lancee en profil dev) :
#   powershell -ExecutionPolicy Bypass -File docs\m2\run-m2-tests.ps1
#   powershell -ExecutionPolicy Bypass -File docs\m2\run-m2-tests.ps1 -BaseUrl http://localhost:8081
param([string]$BaseUrl = "http://localhost:8081")

$script:pass = 0
$script:fail = 0

function Call($name, $method, $path, $token, $body, $expected) {
    $headers = @{}
    if ($token) { $headers["Authorization"] = "Bearer $token" }
    $params = @{ Uri = "$BaseUrl$path"; Method = $method; Headers = $headers; UseBasicParsing = $true }
    if ($body) {
        $params["Body"] = [Text.Encoding]::UTF8.GetBytes($body)
        $params["ContentType"] = "application/json; charset=utf-8"
    }
    $status = 0
    $content = ""
    try {
        $r = Invoke-WebRequest @params
        $status = [int]$r.StatusCode
        $content = $r.Content
    } catch {
        if ($_.Exception.Response) {
            $status = [int]$_.Exception.Response.StatusCode
            if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
                $content = $_.ErrorDetails.Message
            } else {
                try {
                    $reader = New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())
                    $content = $reader.ReadToEnd()
                } catch { }
            }
        } else {
            Write-Host "ERREUR de connexion sur $BaseUrl : $($_.Exception.Message)" -ForegroundColor Red
            Write-Host "L'application est-elle lancee (profil dev) sur ce port ?" -ForegroundColor Red
            exit 1
        }
    }
    $json = $null
    if ($content) { try { $json = $content | ConvertFrom-Json } catch { } }
    if ($status -eq $expected) {
        $script:pass++
        Write-Host ("[PASS] {0} -> {1}" -f $name, $status) -ForegroundColor Green
    } else {
        $script:fail++
        Write-Host ("[FAIL] {0} : attendu {1}, recu {2}" -f $name, $expected, $status) -ForegroundColor Red
        Write-Host ("       reponse : {0}" -f $content) -ForegroundColor Yellow
    }
    return $json
}

$ok = '{"type":"MATURITE","description":"Olives mures, pretes a cueillir","vergerId":"v1","latitude":34.7406,"longitude":10.7603}'

Write-Host "`n===== 0. TOKENS =====" -ForegroundColor Cyan
$tokAgri     = (Call "Token AGRICULTEUR u-agri1" "GET" "/api/dev/token?userId=u-agri1&role=AGRICULTEUR" $null $null 200).token
$tokAgri2    = (Call "Token AGRICULTEUR u-agri2" "GET" "/api/dev/token?userId=u-agri2&role=AGRICULTEUR" $null $null 200).token
$tokCollecte = (Call "Token RESPONSABLE_COLLECTE" "GET" "/api/dev/token?userId=u-collecte&role=RESPONSABLE_COLLECTE" $null $null 200).token

Write-Host "`n===== NOMINAUX =====" -ForegroundColor Cyan
$a1 = Call "1 Signaler une alerte" "POST" "/api/alertes" $tokAgri $ok 201
$alerteId = $a1.id
$a2 = Call "1b Signaler une 2e alerte" "POST" "/api/alertes" $tokAgri $ok 201
$alerteId2 = $a2.id
Call "2 Mes alertes" "GET" "/api/alertes/mes-alertes" $tokAgri $null 200 | Out-Null
Call "3 Lister les alertes NOUVELLE" "GET" "/api/alertes?statut=NOUVELLE&page=0&size=20" $tokCollecte $null 200 | Out-Null
Call "4 Alertes proches 10 km de Sfax" "GET" "/api/alertes/proches?lat=34.74&lng=10.76&rayon=10" $tokCollecte $null 200 | Out-Null
Call "5 Prendre en charge" "PATCH" "/api/alertes/$alerteId/prendre-en-charge" $tokCollecte $null 200 | Out-Null
Call "6 Resoudre" "PATCH" "/api/alertes/$alerteId/resoudre" $tokCollecte $null 200 | Out-Null
Call "7 Transformer en recolte urgente" "POST" "/api/alertes/$alerteId2/transformer-en-recolte" $tokCollecte $null 201 | Out-Null
$n = Call "8 Mes notifications" "GET" "/api/notifications" $tokAgri $null 200
$notifId = $n.content[0].id
Call "9 Compteur de non lues" "GET" "/api/notifications/non-lues/count" $tokAgri $null 200 | Out-Null
Call "10 Marquer lue" "PATCH" "/api/notifications/$notifId/lu" $tokAgri $null 200 | Out-Null

Write-Host "`n===== ALTERNATIFS =====" -ForegroundColor Cyan
Call "Latitude 95" "POST" "/api/alertes" $tokAgri ($ok -replace "34.7406","95") 400 | Out-Null
Call "Longitude -200" "POST" "/api/alertes" $tokAgri ($ok -replace "10.7603","-200") 400 | Out-Null
Call "Verger inexistant" "POST" "/api/alertes" $tokAgri ($ok -replace '"v1"','"inconnu"') 404 | Out-Null
Call "Verger d'un autre agriculteur" "POST" "/api/alertes" $tokAgri ($ok -replace '"v1"','"v2"') 403 | Out-Null
Call "Signaler avec le role RESPONSABLE_COLLECTE" "POST" "/api/alertes" $tokCollecte $ok 403 | Out-Null
Call "Lister sans token" "GET" "/api/alertes" $null $null 401 | Out-Null
Call "Resoudre une alerte deja RESOLUE" "PATCH" "/api/alertes/$alerteId/resoudre" $tokCollecte $null 409 | Out-Null
Call "Prendre en charge une alerte deja traitee" "PATCH" "/api/alertes/$alerteId/prendre-en-charge" $tokCollecte $null 409 | Out-Null
Call "Alerte inconnue" "PATCH" "/api/alertes/inconnue/prendre-en-charge" $tokCollecte $null 404 | Out-Null
Call "Proches avec rayon 0" "GET" "/api/alertes/proches?lat=34.74&lng=10.76&rayon=0" $tokCollecte $null 400 | Out-Null
Call "Marquer lue la notification d'un autre" "PATCH" "/api/notifications/$notifId/lu" $tokAgri2 $null 403 | Out-Null

Write-Host "`n===== RESULTAT =====" -ForegroundColor Cyan
Write-Host ("{0} reussis, {1} echoues" -f $script:pass, $script:fail)
if ($script:fail -gt 0) { exit 1 }
