// v90a · bảng màu và chuyển nguồn ảnh về bộ chuẩn.
const V90 = { on: !/[?&]nov90(&|$)/.test(location.search), PHI: 1.61803, PX: 1, O: 32,
  BANG: ['#1f2433','#2c5e3b','#3e8045','#5aa24d','#7fc25c','#b4e07a','#7d8a3a','#a8a64a','#5a3b2e','#84553a','#b07a4c','#d3a46a','#e6c98a','#f2dfac','#fbf1d3','#4a5066','#6e7690','#9aa2b8','#c8cedd','#e4ecf4','#ffffff','#1f4f8f','#2f74c0','#4aa3e0','#8fd3f4','#c75b2c','#e8913a','#f4c04e','#d8483e','#ff9fc0','#8b5fc0','#6b2f4a','#a3312f','#a8553a','#d9628f','#5b3d8f','#3fb5a8','#23806f','#ffe58a','#f6c9a0'], stat: {} };
try { window.V90 = V90; } catch (e) {}
// Chỉ thử lại một lần để không che lỗi khi cả hai nguồn đều thiếu.
function v90Anh(im, moi, cu, thatBai){
  im.onerror = function(){
    if(V90.on && moi !== cu && im.getAttribute('data-v90-fallback') !== '1'){
      im.setAttribute('data-v90-fallback', '1');
      console.warn('v90: thiếu ảnh ' + moi + ', dùng ảnh gốc ' + cu);
      im.src = cu;
    } else if(thatBai) thatBai();
  };
  im.src = V90.on ? moi : cu;
}
