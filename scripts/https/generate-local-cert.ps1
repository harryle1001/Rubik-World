# Sinh chung chi TLS tu ky (SAN: localhost, 127.0.0.1, ::1, 10.0.2.2) bang OpenSSL vao E:\apps\rubik-server-data\certs
param(
  [string]$OutDir = $(if ($env:RUBIK_CERT_DIR) { $env:RUBIK_CERT_DIR } else { "E:\apps\rubik-server-data\certs" }),
  [string]$OpenSsl = "C:\Program Files\Git\ucrt64\bin\openssl.exe"
)
$ErrorActionPreference = "Stop"
if (-not (Test-Path $OpenSsl)) {
  $cmd = Get-Command openssl -ErrorAction SilentlyContinue
  if ($cmd) { $OpenSsl = $cmd.Source } else { throw "Khong tim thay openssl.exe" }
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$crt = Join-Path $OutDir "localhost.crt"
$key = Join-Path $OutDir "localhost.key"
$cnf = Join-Path $OutDir "openssl-localhost.cnf"

@"
[req]
default_bits = 2048
prompt = no
default_md = sha256
x509_extensions = v3_req
distinguished_name = dn

[dn]
C = VN
O = Truong Rubik
CN = localhost

[v3_req]
subjectAltName = @alt_names
basicConstraints = CA:FALSE
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth

[alt_names]
DNS.1 = localhost
IP.1 = 127.0.0.1
IP.2 = ::1
IP.3 = 10.0.2.2
"@ | Set-Content -Path $cnf -Encoding Ascii

& $OpenSsl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout $key -out $crt -config $cnf
if ($LASTEXITCODE -ne 0) { throw "OpenSSL sinh chung chi that bai" }

Write-Host "Da tao chung chi TLS cuc bo:"
Write-Host "  Cert: $crt"
Write-Host "  Key : $key"
& $OpenSsl x509 -in $crt -noout -subject -dates -ext subjectAltName
