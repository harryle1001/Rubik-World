param(
  [Parameter(Mandatory=$true)][string]$OutDir,
  [string]$OpenSsl = "C:\Program Files\Git\ucrt64\bin\openssl.exe"
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $OpenSsl)) { throw 'Khong tim thay OpenSSL' }
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$out = (Resolve-Path -LiteralPath $OutDir).Path
foreach ($name in @('debug-ca.key','debug-ca.crt','localhost.key','localhost.crt')) {
  if (Test-Path -LiteralPath (Join-Path $out $name)) { throw "Da co $name; chon thu muc rong de tranh ghi de khoa" }
}
$cfg = Join-Path $out 'server-ext.cnf'
@'
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1,IP:10.0.2.2
'@ | Set-Content -LiteralPath $cfg -Encoding Ascii
function Invoke-OpenSsl { & $OpenSsl @args; if ($LASTEXITCODE -ne 0) { throw 'OpenSSL that bai' } }
$caKey = Join-Path $out 'debug-ca.key'; $ca = Join-Path $out 'debug-ca.crt'
$key = Join-Path $out 'localhost.key'; $crt = Join-Path $out 'localhost.crt'; $csr = Join-Path $out 'localhost.csr'
Invoke-OpenSsl req -x509 -newkey rsa:2048 -nodes -keyout $caKey -out $ca -days 365 -subj '/CN=Rubik Debug CA' -addext 'basicConstraints=critical,CA:TRUE' -addext 'keyUsage=critical,keyCertSign,cRLSign'
Invoke-OpenSsl req -new -newkey rsa:2048 -nodes -keyout $key -out $csr -subj '/CN=localhost'
Invoke-OpenSsl x509 -req -in $csr -CA $ca -CAkey $caKey -CAcreateserial -out $crt -days 365 -sha256 -extfile $cfg
Invoke-OpenSsl verify -CAfile $ca -verify_ip 10.0.2.2 $crt
Write-Host "CA cong khai: $ca; chung chi may chu: $crt. Giu kin cac file .key."
