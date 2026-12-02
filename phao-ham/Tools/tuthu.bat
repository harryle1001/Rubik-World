@echo off
rem Tự kiểm Pháo Hạm: chạy N trận bot-đấu-bot không đồ họa, ghi log, trả mã 0 (sạch) / 1 (có lỗi).
rem Cách dùng: Tools\tuthu.bat [số trận] [chế độ 0|1]
set N=%1
if "%N%"=="" set N=5
set CD=%2
if "%CD%"=="" set CD=0
Build\PhaoHam.exe -batchmode -nographics -server -tuthu %N% -chedo %CD% -tocdothu 4.236 -demnguoc 2 -tuthulog Build\tuthu.txt -logFile Build\tuthu-unity.log
echo Ma thoat: %ERRORLEVEL%
findstr /C:"[PH-TUTHU]" Build\tuthu-unity.log
exit /b %ERRORLEVEL%
