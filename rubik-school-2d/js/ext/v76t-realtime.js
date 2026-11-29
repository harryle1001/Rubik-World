// ================= v76t · GIỜ THẬT CHO MỌI NGƯỜI: KHÔNG TẠM DỪNG, KHÔNG TUA GIỜ, ĐÊM SÁNG DỄ CHƠI =================
// Chủ game: "game online, không có dừng lại được, cố định 1 khung thời gian cho tất cả theo giờ thật;
// buổi tối thì sáng lên chứ không tối om". Tên toàn cục tiền tố v76t / V76T.
const V76T = {NIGHT:.4};   // đêm chỉ tối bằng 40% so với trước
const v76tMode0 = v25Mode;
// 1. bỏ tạm dừng (Space, nút ⏸, bước 1/10 phút)
setPaused = function(){ paused = false; };
function v76tInit(){
  paused = false;
  const css = document.createElement('style');
  css.textContent = '#play,#step1,#step10,.v25t{display:none!important}';
  document.head.appendChild(css);
  // 2. giờ trong game = giờ thật (theo giờ máy chủ, xem rsNow trong v76o) — không cho đổi tốc độ hay nhảy buổi
  v25Mode = function(){ return v76tMode0('x1'); };
  v25SetTime = function(){ try { toast('⏰ Giờ trong game chạy theo giờ thật, giống nhau cho mọi người chơi.'); } catch(e){} };
  REALT.on = true; if(typeof SETTINGS !== 'undefined'){ SETTINGS.realtime = true; SETTINGS.tscale = 'x1'; SETTINGS.weatherHourly = true; }
  try { v76tMode0('x1'); } catch(e){}
  ['stTScale'].forEach(id => { const i = document.getElementById(id); const r = i && i.closest('.strow'); if(r) r.hidden = true; });
  document.querySelectorAll('.v25set').forEach(x => { const r = x.closest('.strow'); if(r) r.hidden = true; });
  // 3. đêm sáng hơn: lớp tối nhẹ đi (đèn đường, đèn nhà vẫn bật cho có không khí)
  const dk0 = v25Dark; v25Dark = function(d){ return dk0.call(this, d*V76T.NIGHT); };
  setInterval(() => { if(paused) paused = false; if(V25.mode !== 'x1') try { v76tMode0('x1'); } catch(e){} }, 1000);
}
