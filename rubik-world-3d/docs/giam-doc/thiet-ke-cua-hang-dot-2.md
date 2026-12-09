# Cửa hàng đợt 2: đồ mặc, thú cưng, nhân vật anime. Quyết định của Giám đốc thiết kế

Ngày 2026-12-05. Chủ game chọn cả ba: thêm đồ cửa hàng, thêm thú cưng, thêm nhân vật anime. Đây là bản thiết kế, chưa sửa code.
Vẫn theo mọi nguyên tắc của đợt 1 (`thiet-ke-cua-hang.md`): mỗi món một hình khối, màu chỉ lấy từ PAL, số đo theo φ, ≤ 1.300 tam giác/món, 💎 chỉ đẹp hơn chứ không mạnh hơn.

Ký hiệu dùng trong file:
- Mọi số đo nhân `s = K.S`. Mốc lấy từ khung người K: `K.top`, `K.head`, `K.eyeY`, `K.ex`, `K.faceZ`, `K.neckY`, `K.chestY`, `K.chestZ`, `K.shY`, `K.hipsY`, `K.kneeY`, `f = K.footL/footR`, `g0 = f.y − 0.089·s` (mặt đất).
- Hàm dựng có sẵn trong `wear-art.js`: `part`, `M`, `rod`, `star`, `shell`, `scallop`, `zigzag`, `onShell`, `capeBase`, `pair`, `strapTo`, `warp`.
- Màu: `C(k)` là màu gốc, `sh(k, f)` tối hơn, `mix(a, b, t)` pha hai màu.
- `kind`: `solid` (mặc định, có viền) · `shell` (2 mặt) · `glass` (trong 0,38).

## 0. Hai việc nhỏ cho thợ code, làm trước khi dựng món

1. **`kind: 'glow'`** dùng chung cho các món 💎. Thêm vào `mats()`: `toon('#ffffff', { vertexColors: true, emissive: '#ffd27a', emissiveIntensity: 1/PHI**4 })`. Món nào dùng thì thêm 1 draw call.
2. **`starN(r, d, n, col, m)`**: viết lại `star()` với số cánh `n` (mặc định 5), giữ nguyên hàm cũ. Chỉ món Chim Lạc dùng, với n = 14 (ngôi sao giữa mặt trống đồng Đông Sơn có 14 cánh).

---

## 1. Đồ mặc mới: 13 món

Chia ô: áo choàng 2 · mũ 3 · kính 2 · khăn 2 · giày 2 · ba lô 2 = 13. Có 2 món 💎 (Chim Lạc, Bình dưỡng khí). 11 món còn lại mua bằng 🪙.

### 1a. Bảng catalog (dán vào `ITEMS`)

| id | slot | icon | tên | giá | mô tả (1 điều học được) | col (dự phòng cho nhân vật không phải VRM) |
|---|---|---|---|---|---|---|
| cape-ao-dai | cape | 👘 | Áo dài xanh lam | 🪙 34 | Áo dài có tà trước và tà sau, xẻ hai bên từ eo để bước đi thoải mái. Cổ đứng cao giữ dáng thẳng. | #3a6fcc |
| cape-chim-lac | cape | 🪶 | Áo choàng Lông Chim Lạc | 💎 34 | Đồ đặc biệt. Chim Lạc khắc trên trống đồng Đông Sơn hơn 2.000 năm tuổi. Áo có 34 lông vũ, và 34 là số Fibonacci. | #d4a24a |
| hat-khan-dong | hat | 🎎 | Khăn đóng | 🪙 13 | Khăn đóng đội cùng áo dài ngày Tết. Nếp khăn bắt chéo trên trán gọi là "chữ nhân". | #3d2b3f |
| hat-quai-thao | hat | 👒 | Nón quai thao | 🪙 21 | Nón của liền chị Quan họ Bắc Ninh. Dân ca Quan họ là di sản văn hoá thế giới UNESCO từ năm 2009. | #a8744a |
| hat-mo-qua | hat | 🧕 | Khăn mỏ quạ | 🪙 13 | Khăn vuông gấp chéo, chóp nhọn giữa trán giống mỏ con quạ. Đây là khăn của các bà, các chị vùng Kinh Bắc. | #3d2b3f |
| glass-lan | glasses | 🤿 | Kính lặn ống thở | 🪙 21 | Dưới nước mắt nhìn mờ. Mặt kính giữ một lớp không khí trước mắt nên em nhìn rõ. | v: 'glass-lan' |
| glass-sao | glasses | ⭐ | Kính Ngôi Sao | 🪙 21 | Trong hình ngôi sao 5 cánh, các cạnh cắt nhau chia đoạn đúng theo tỉ lệ vàng φ ≈ 1,618. | v: 'glass-sao' |
| scarf-lei | scarf | 🌺 | Vòng hoa Hawaii | 🪙 13 | Người Hawaii tặng vòng hoa lei khi chào đón khách và khi chia tay. 21 bông xếp theo 3 · 5 · 5 · 8. | — |
| scarf-co-xep | scarf | 🪭 | Cổ áo xếp ly | 🪙 21 | Gấp nếp làm tấm vải mỏng cứng lên, nên cổ xếp ly tự xoè tròn mà không cần khung. Bìa các-tông cũng cứng nhờ nếp gấp. | — |
| shoe-to-ong | shoes | 🩴 | Dép tổ ong | 🪙 13 | Lỗ lục giác như tổ ong xếp kín mặt phẳng mà tốn ít vật liệu nhất. Ong mật đã "tính" ra điều này từ lâu. | #6fae94 |
| shoe-bata | shoes | 👟 | Giày vải bata | 🪙 13 | Đế cao su có rãnh làm tăng ma sát, nên chạy trên sân trường không bị trơn. | #efe3c8 |
| bag-rubik | pack | 🧊 | Ba lô Khối Rubik | 🪙 34 | Khối Rubik 3×3 có hơn 43 tỉ tỉ cách xếp. Từ cách xếp nào cũng giải được trong tối đa 20 bước xoay. | #d8433a |
| bag-phi-hanh | pack | 🚀 | Bình dưỡng khí Phi Hành Gia | 💎 21 | Đồ đặc biệt. Mặt Trăng không có không khí để thở, nên phi hành gia phải mang bình dưỡng khí theo người. Sức chứa không đổi. | #f7efdc |

Kính: thêm vào `GLASS_ID` hai cặp `'glass-lan': 'glass-lan'` và `'glass-sao': 'glass-sao'`. Gọng kính do chính `GLASS[...]` dựng, `vrm-outfit.js` không vẽ gọng cho giá trị `v` mới. Thợ code cần kiểm `vrm-outfit` bỏ qua giá trị `v` lạ chứ không vẽ gọng tròn mặc định.
Món dạng 💎: `W(id, slot, icon, tên, 0, mô tả, { col, price: { gem: N } })`, giống `cape-hong`.

### 1b. Cách dựng từng món

#### ÁO CHOÀNG (xương `chest`; áo mua thay áo đồng phục như đợt 1)

**cape-ao-dai · Áo dài xanh lam** (~650 tam giác). Dáng: thân ôm kín (không xẻ trước như các áo choàng khác), cổ đứng, hai tà dài rủ trước và sau, hở hai bên hông. Bóng nhìn ngang là hai tấm phẳng dài.
| mảnh | primitive và số đo | màu |
|---|---|---|
| thân trên | `shell(capeBase(K, { yB: K.hipsY + 0.02s, rB: 0.2s, th: 2π, nA: 21, nY: 6 }))`. Ống kín, không chừa khe trước. | `rubikB` |
| cổ đứng | `shell({ yT: K.neckY + 0.055s, yB: K.neckY − 0.01s, rT: 0.072s, rB: 0.08s, th: 2π, nA: 13, nY: 1, cz: K.chestZ })` | `sh('rubikB', 0.618)` |
| viền cổ | `TorusGeometry(0.072s, 0.005s, 3, 13)` đặt nằm ở mép trên cổ | `brass` |
| tà trước | `BoxGeometry(0.26s, L, 0.008s, 3, 5, 1)`, với L = (K.hipsY + 0.02s) − (K.kneeY − 0.2s). `warp`: bề rộng ×(1 + 0.1·t) xuống dưới, z cong ra 0.02s·t². Tâm z = K.chestZ + 0.11s. **Gắn xương `hips`, không lượn** (theo hông nên không đâm vào đùi). | `rubikB` |
| tà sau | như tà trước, z = K.chestZ − 0.12s, `sw: 1` (lượn khi chạy) | `rubikB` |
| đường khuy chéo | `rod` từ (0, K.neckY − 0.02s, mặt trước) tới (−0.1s, K.shY − 0.08s, mặt trước), r 0.003s + 5 khuy `IcosahedronGeometry(0.007s, 0)` chia đều trên đường | `brass` |

**cape-chim-lac 💎 · Áo choàng Lông Chim Lạc** (~820 tam giác). Dáng: áo choàng đồng dài tới gối, trên lưng xoè **34 lông vũ** dẹt xếp 2 tầng (13 trên + 21 dưới) như đôi cánh chim Lạc trên trống đồng. Vòng cổ đồng có ngôi sao 14 cánh trước ngực.
| mảnh | primitive và số đo | màu |
|---|---|---|
| lớp lót | `o = capeBase(K, { yB: K.kneeY + 0.03s, rB: 0.3s, th: 1.3π, nA: 26, nY: 5 })`, `f: zigzag(13, 0.055s)`, `sw: 1` | `mix('woodD', 'brass', 0.382)` (màu đồng cổ) |
| 21 lông tầng dưới | mỗi lông `ConeGeometry(0.034s, Lᵢ, 4)` dẹt (z × 0.236), mũi chĩa xuống. Gốc đặt bằng `onShell(o, u, 0.38)` với u = 0.1…0.9. Lᵢ = 0.5s·(1 − 0.382·|2u − 1|), nên lông giữa dài nhất. `sw: 1` | màu đỉnh từ `brass` ở gốc tới `flowerWhite` ở mũi (tô như đuôi `broom-sao`), `kind: 'glow'` |
| 13 lông tầng trên | như trên, gốc `onShell(o, u, 0.05)`, L = 0.3s·(…), so le nửa khoảng với tầng dưới | như trên |
| vòng cổ | `TorusGeometry(0.105s, 0.016s, 5, 13)` nằm ngang ở K.neckY − 0.01s | `brass` |
| sao trống đồng | `starN(0.034s, 0.008s, 14)`, đặt ở (0, K.neckY − 0.05s, K.chestZ + 0.11s) | `brass`, `kind: 'glow'` |

#### MŨ (xương `head`, đặt theo `K.top` như đợt 1)

**hat-khan-dong · Khăn đóng** (~560 tam giác). Dáng: vành tròn thấp, gồm nhiều nếp quấn chồng lên nhau, trước trán có hai nếp bắt chéo thành chữ nhân "Λ". Không có chóp, không có vành. Rất khác nón lá và mũ chóp.
- 5 nếp: `TorusGeometry(0.118s + i·0.003s, 0.012s, 3, 16)` nằm ngang, y = K.top − 0.115s + i·0.011s (i = 0…4). Cả mũ nghiêng −0.08 rad (thấp ở trán). Màu nếp xen kẽ `sh('rubikB', 0.618)` và `sh('rubikB', 0.382)`.
- Đỉnh: chỏm `SphereGeometry(0.12s, 12, 3, 0, 2π, 0, 0.18π)` đặt trên nếp thứ 5, màu `sh('rubikB', 0.382)`.
- Chữ nhân: 2 `BoxGeometry(0.02s, 0.07s, 0.008s)` trên mặt trước (z = K.head.z + 0.125s, y = K.top − 0.09s), xoay z ±0.5 rad cho hai đầu chụm lên trên. Màu `sh('rubikB', 0.618)`.
- Ghi chú: đội cùng `cape-ao-dai` thì đủ một bộ áo dài khăn đóng. Không bán thành combo, mỗi món mua riêng.

**hat-quai-thao · Nón quai thao** (~650 tam giác). Dáng: **mặt nón phẳng như cái mâm**, bán kính lớn nhất trong các mũ. Có thành nón đứng quanh mép, quai lụa đen dài rủ xuống ngực, cuối quai có 2 chùm tua. Bóng nhìn phẳng ngang, khác hẳn nón lá hình chóp.
- Mặt nón: `RingGeometry(0.05s, 0.288s, 34, 5)` đặt nằm ngang ở y = K.top + 0.012s. Tô màu đỉnh theo vòng bán kính, xen kẽ `mix('sand', 'wood', 0.236)` và `sh('sand', 0.72)` (5 vòng nan). Dùng `kind: 'shell'`. Tâm: `CircleGeometry(0.05s, 13)`, cùng màu.
- Thành nón: `CylinderGeometry(0.288s, 0.288s, 0.034s, 34, 1, true)` dưới mép, `kind: 'shell'`, màu `woodD`.
- Khua (vòng đội lên đầu): `TorusGeometry(0.1s, 0.012s, 3, 13)` nằm ngang ở y = K.top − 0.02s, màu `woodD`.
- Quai: mỗi bên 3 đoạn `rod` (r 0.004s) từ (±0.1s, K.top − 0.02s, K.head.z) qua (±0.1s, K.eyeY − 0.08s, K.faceZ) xuống (±0.03s, K.chestY + 0.02s, K.chestZ + 0.1s). Màu `ink`.
- Tua: mỗi bên 8 `ConeGeometry(0.006s, 0.08s, 3)` mũi chĩa xuống, chụm dưới một hạt `IcosahedronGeometry(0.012s, 0)` màu `brass`. Tua màu `ink`.

**hat-mo-qua · Khăn mỏ quạ** (~360 tam giác). Dáng: khăn đen ôm sát đỉnh đầu, **chóp nhọn chĩa ra giữa trán** như mỏ quạ, sau gáy thò ra hai góc khăn. Bóng có một gai nhọn phía trước, khác mũ len tròn.
- Thân khăn: `SphereGeometry(0.148s, 16, 6, 0, 2π, 0, 0.5π)` tâm (K.head.x, K.top − 0.11s, K.head.z), scale (1, 1.02, 1.05), giống cách đặt `hat-do`. Màu `ink`.
- Viền vấn: `TorusGeometry(0.15s, 0.006s, 4, 16)` ở mép dưới, màu `mix('ink', 'flowerWhite', 0.236)` (lớp khăn trong lộ ra).
- Mỏ: `ConeGeometry(0.034s, 0.089s, 4)` tại (K.head.x, K.eyeY + 0.08s, K.faceZ + 0.03s), mũi chĩa ra trước và chúi xuống 0.4 rad. Màu `ink`.
- 2 góc sau gáy: `ConeGeometry(0.022s, 0.055s, 3)` dẹt z × 0.3, ở (±0.03s, K.top − 0.2s, K.head.z − 0.13s), mũi chĩa xuống. Màu `ink`.

#### KÍNH (xương `head`, vị trí mắt đo như đợt 1)

**glass-lan · Kính lặn ống thở** (~400 tam giác). Dáng: một mặt kính bầu dục to che cả hai mắt (bề ngang : bề cao = φ : 1). Bên trái có **ống thở hình chữ J** dựng cao quá đỉnh đầu. Kính phi công đợt 1 là hai cốc tròn, còn kính lặn là một khối liền.
- Mặt kính: `CircleGeometry(0.05s, 16)` scale x 1.618, đặt ở (K.head.x, K.eyeY, K.faceZ + 0.02s), `kind: 'glass'`, màu `glass`.
- Viền cao su: `TorusGeometry(0.05s, 0.008s, 4, 16)` scale x 1.618, màu `rubikO`.
- Túi mũi: `BoxGeometry(0.024s, 0.02s, 0.016s)` dưới giữa mặt kính, màu `rubikO`.
- Quai: vòng `TorusGeometry` 1.5π quanh đầu như `glass-square`, màu `ink`.
- Ống thở: `rod` r 0.011s từ (K.head.x + 0.115s, K.eyeY − 0.07s, K.faceZ − 0.03s) lên (K.head.x + 0.125s, K.top + 0.04s, K.head.z). Thêm đoạn cong tới miệng (K.head.x + 0.03s, K.eyeY − 0.085s, K.faceZ + 0.015s). Màu `rubikO`. Nắp trên đầu ống: `IcosahedronGeometry(0.016s, 0)` màu `rubikR`.

**glass-sao · Kính Ngôi Sao** (~360 tam giác). Dáng: hai mắt kính hình **sao 5 cánh** to (bán kính 0.034s, lớn hơn mắt), mỗi sao nghiêng ra ngoài 0.15 rad. Kính lễ hội kiểu đêm Trung Thu.
- Mắt kính: `star(0.034s, 0.004s)` tại (K.head.x ± K.ex, K.eyeY, K.faceZ + 0.014s), `kind: 'glass'`, màu `flowerYellow`.
- Gọng: viền sao bằng 10 `rod` r 0.003s nối 10 đỉnh của sao, màu `rubikR`.
- Cầu mũi: `rod` giữa hai sao. Càng kính: 2 `rod` vòng ra sau tai (dài 0.1s), màu `rubikR`.

#### KHĂN (xương `chest`)

**scarf-lei · Vòng hoa Hawaii** (~490 tam giác). Dáng: chuỗi hoa tròn quanh cổ, phía trước rủ xuống chữ U tới giữa ngực. Bóng lấm tấm hạt tròn, khác khăn vải.
- 21 bông `IcosahedronGeometry(0.018s, 0)` trên đường: góc a = 2π·i/21 (a = 0 ở phía trước), x = 0.11s·sin a, z = K.chestZ + 0.02s + 0.1s·cos a, y = K.neckY − 0.05s − 0.08s·max(0, cos a)².
- Màu theo dãy Fibonacci: 8 `flowerPink`, 5 `flowerYellow`, 5 `flowerWhite`, 3 `flowerRed`, rải đều quanh vòng (không để cùng màu nằm cạnh nhau).
- 8 lá: `ConeGeometry(0.01s, 0.03s, 3)` dẹt, chen giữa các bông, màu `leaf`.

**scarf-co-xep · Cổ áo xếp ly** (~600 tam giác). Dáng: **đĩa tròn gợn sóng** quanh cổ, phẳng ngang như cái đĩa. Đây là món duy nhất xoè ngang ở tầm cổ.
- Lớp dưới: `RingGeometry(0.07s, 0.15s, 42, 2)` nằm ngang ở K.neckY − 0.015s. `warp`: y += 0.018s·sign(sin 21a)·(r − 0.07s)/0.08s, tạo 21 nếp. `kind: 'shell'`, màu `flowerWhite`.
- Lớp trên: `RingGeometry(0.07s, 0.07s + 0.08s/φ, 26, 1)` cao hơn 0.012s, 13 nếp, so le với lớp dưới. Màu `stoneCreamL`.
- Mép ren: `TorusGeometry(0.15s, 0.004s, 3, 42)` chạy theo sóng của lớp dưới (warp cùng hàm), màu `flowerPink`.

#### GIÀY (xương `footL/footR`, dùng `pair()`, ẩn giày VRM)

**shoe-to-ong · Dép tổ ong** (~830 tam giác/đôi). Dáng: dép nhựa **mũi tròn bầu, hở gót**, quai hậu vòng sau gót chân, mặt trên đục lỗ lục giác. Guốc mộc đợt 1 là khối gỗ vuông, dép tổ ong là khối tròn mềm.
- Thân: `SphereGeometry(0.058s, 12, 8)` scale (0.9, 0.75, 1.9) tại (f.x, g0 + 0.05s, f.z + 0.06s). Chỉ giữ nửa trước: cắt bằng `phiLength`, hoặc dời tâm về trước để gót hở. Màu `mix('shutter', 'flowerWhite', 0.382)`.
- Đế: `BoxGeometry(0.1s, 0.026s, 0.25s)` tại g0 + 0.013s, màu `sh('shutter', 0.618)` sau khi pha (`mix(...).multiplyScalar(0.618)`).
- 5 lỗ: `CylinderGeometry(0.009s, 0.009s, 0.004s, 6)` úp theo mặt bầu (xoay theo pháp tuyến), xếp 3 + 2. Màu `shutterD`.
- Quai hậu: `TorusGeometry(0.045s, 0.007s, 3, 9, π)` đứng sau gót, màu như thân.

**shoe-bata · Giày vải bata** (~860 tam giác/đôi). Dáng: giày vải **cổ cao trùm mắt cá** (thấp hơn ủng vịt nhiều), đế mỏng phẳng, mũi bọc cao su tròn trắng, dây buộc 5 nấc. Giày Cánh Gió đợt 1 thì đế dày, cổ thấp, có cánh.
- Đế: `BoxGeometry(0.1s, 0.014s, 0.245s)` tại g0 + 0.007s, màu `flowerWhite`. Viền đế: `BoxGeometry(0.102s, 0.005s, 0.247s)` tại g0 + 0.016s, màu `rubikB` (một đường chỉ xanh).
- Thân vải: `SphereGeometry(0.056s, 12, 8)` scale (0.88, 0.8, 1.9), màu `stoneCream`.
- Cổ giày: `CylinderGeometry(0.05s, 0.054s, 0.06s, 12)` từ f.y − 0.02s lên f.y + 0.04s, màu `stoneCream`.
- Mũi cao su: `SphereGeometry(0.05s, 10, 6, 0, 2π, 0, π/2)` úp nghiêng ở mũi giày, màu `flowerWhite`.
- Dây: 5 `BoxGeometry(0.04s, 0.004s, 0.008s)` dọc mu chân, màu `woodD`.
- Tem tròn mắt cá phía ngoài: `CircleGeometry(0.014s, 10)` màu `rubikR`.

#### BA LÔ (xương `chest`, phía lưng, đặt z như `bag-cam`)

**bag-rubik · Ba lô Khối Rubik** (~450 tam giác). Dáng: **khối lập phương** cạnh 0.21s, mặt sau và hai bên có ô màu như khối Rubik đang xoay dở. Biểu tượng của cả game.
- Thân: `BoxGeometry(a, a, a)` với a = 0.21s, y = K.chestY − 0.1s, z = K.chestZ − (K.back || 0) − 0.14s − a/2. Màu `ink` (khe giữa các ô).
- Ô màu: mỗi mặt nhìn thấy (sau, trái, phải, trên = 4 mặt) có 9 ô `BoxGeometry(a/3·0.86, a/3·0.86, 0.006s)`. Ô giữa mỗi mặt mang màu của mặt đó (sau `rubikR`, trái `rubikG`, phải `rubikB`, trên `rubikW`). 8 ô còn lại lấy theo một bảng xáo trộn cố định (hạt giống 21) trong 6 màu `rubikR/G/B/Y/O/W`. Không dùng `Math.random` khi chạy, để người chơi khác thấy giống hệt.
- Quai: 2 `rod` lên `strapTo(K, ±1)` rồi xuống ngực, giống `bag-cam`, màu `iron`.

**bag-phi-hanh 💎 · Bình dưỡng khí Phi Hành Gia** (~820 tam giác). Dáng: **hai bình trụ đứng song song**, nắp tròn, có ống dẫn khí vòng qua vai ra trước ngực, giữa hai bình là hộp điều khiển có 3 đèn, trên đỉnh có ăng-ten nhỏ phát sáng.
- 2 bình: `CylinderGeometry(0.05s, 0.05s, 0.3s, 13)` tại x = ±0.055s, y = K.chestY − 0.12s, z như `bag-cam`. Mỗi bình có 2 nắp `SphereGeometry(0.05s, 13, 4, …, 0, π/2)` trên và dưới. Màu `stoneCreamL`.
- Đai giữa bình: `TorusGeometry(0.052s, 0.008s, 3, 13)`, màu `rubikO`.
- Hộp điều khiển: `BoxGeometry(0.05s, 0.08s, 0.03s)` giữa hai bình, màu `iron`. Ba đèn `IcosahedronGeometry(0.008s, 0)` màu `rubikR`, `rubikG`, `lampGlow`, `kind: 'glow'`.
- Ống khí: 8 đoạn `rod` r 0.009s cong từ đỉnh bình trái qua `strapTo(K, 1)` xuống tới (0.05s, K.chestY, K.chestZ + 0.1s). Màu `rubikB`.
- Ăng-ten: `rod` dài 0.089s từ đỉnh bình phải, đầu có `IcosahedronGeometry(0.01s, 0)` màu `lampGlow`, `kind: 'glow'`.
- 2 quai vai như `bag-cam`, màu `iron`.

### 1c. Kiểm tra trùng dáng với đợt 1

| ô | đợt 1 | đợt 2 | nét bóng phân biệt |
|---|---|---|---|
| cape | 7 áo choàng mở trước | áo dài (thân kín + 2 tà phẳng), Chim Lạc (34 lông xoè) | tà phẳng hở hông · lông vũ |
| hat | chóp gập, nón lá chóp, mũ len bông | khăn đóng (vành nếp chồng, chữ nhân), quai thao (mâm phẳng + tua), mỏ quạ (chóp nhọn trán) | thấp tròn · phẳng rộng · gai trước trán |
| glasses | tròn mảnh, phi công 2 cốc | kính lặn 1 mặt + ống J, kính sao | ống thở cao quá đầu · 2 ngôi sao |
| scarf | khăn len sọc, khăn rằn | vòng hoa hạt, cổ xếp đĩa | hạt tròn · đĩa ngang |
| shoes | giày đế dày có cánh, guốc khối, ủng cao | dép bầu hở gót, giày vải cổ cao đế mỏng | hở gót · cổ trùm mắt cá |
| pack | cặp ngang, gùi nón cụt, ốc xoắn | lập phương Rubik, 2 bình trụ | khối vuông · 2 trụ đôi |

Ngân sách nặng nhất của đợt 2 (Chim Lạc + quai thao + kính lặn + cổ xếp + bata + bình khí) ≈ 820 + 650 + 400 + 600 + 860 + 820 = **4.150 tam giác**. Vẫn dưới mức nặng nhất của đợt 1 (4.860).

Để dành cho đợt 3 (đã cân nhắc nhưng chưa đưa vào): túi cói, giày patin (bánh xe nằm dưới đế nên nhân vật phải nâng lên 0.055s mới không lún đất), mũ nồi hoạ sĩ, kính bơi (dáng quá gần kính lặn). Không làm mũ cối, vì mũ cối gắn với hình ảnh quân phục.

---

## 2. Thú cưng mới: 8 con (model CC0 có sẵn ở `models/wild/`)

Giấy phép: đã kiểm `client/assets/CREDITS.txt`. Cả 8 model nằm trong mục "models/wild/*.glb … TẤT CẢ CC0 1.0". Không cần tải thêm, không cần ghi thêm nguồn. Tên động tác lấy đúng theo file `wild-anims.txt` và khớp bảng `ANIM` trong `wild/wildlife.js`.
`size` là **chiều cao** sau khi thu nhỏ (spawnPet chia theo chiều cao hộp bao). Chụp ảnh kiểm tra lại cùng mèo (0,5).

| id | tên | model | size (m) | walk | run | idle | fly | giá | mô tả (1 điều học được) | nguồn (CREDITS) |
|---|---|---|---|---|---|---|---|---|---|---|
| pet-tho | Thỏ trắng | wild/rabbit | 0.34 | Jump | Running | Sitting.000 | false | 🪙 21 | Răng cửa của thỏ mọc dài suốt đời, nên thỏ phải gặm cỏ, cà rốt liên tục cho răng mòn bớt. | OpenGameArt "rabbit-0" |
| pet-soc | Sóc nâu | wild/squirrel | 0.28 | walk | walk | idle | false | 🪙 21 | Sóc giấu hạt rồi quên, hạt mọc thành cây. Vậy là sóc đang "trồng rừng"! | Retro World 64 |
| pet-rua | Rùa núi vàng | wild/tortoise | 0.16 | Walking-loop | Walking-loop | Walking-loop (dừng ở khung đầu) | false | 🪙 21 | Rùa núi vàng sống trong rừng Việt Nam. Mai rùa chính là xương sườn và xương sống dính liền nhau. | OpenGameArt "turtle-0" |
| pet-cut | Chim cánh cụt | wild/penguin | 0.42 | walk | walk | idle | false | 🪙 34 | Chim cánh cụt bố ấp trứng trên mu bàn chân suốt mùa đông lạnh giá ở Nam Cực. | Retro World 64 |
| pet-de | Dê con | wild/goat | 0.5 | goat_walk | goat_run | goat_idle | false | 🪙 21 | Đồng tử mắt dê hình chữ nhật nằm ngang, giúp dê nhìn rộng gần 340°. | OpenGameArt "3d-goat-animation" |
| pet-cua | Cua đá | wild/redcrab | 0.12 | walk | walk | idle | false | 🪙 13 | Cua đi ngang vì các khớp chân gập sang hai bên. | OpenGameArt "crab-low-poly" |
| pet-ngua | Ngựa lùn | wild/horse | 0.78 | Walk | Run | Idle | false | 🪙 55 | Ngựa ngủ đứng được nhờ khớp chân tự "khoá" lại. | Quaternius Farm Animals |
| pet-buom | Bướm phượng xanh | wild/butterfly | 0.14 | Flying | Flying | Flying | **true** | 🪙 34 | Bướm nếm vị bằng chân: đậu lên hoa là biết hoa có mật hay không. | OpenGameArt "butterfly-animated" |

Thêm vào `PETS` (academy/wear.js), cùng dạng các dòng cũ, ví dụ: `{ id: 'pet-tho', name: 'Thỏ trắng', model: 'wild/rabbit', size: 0.34, walk: 'Jump', run: 'Running', idle: 'Sitting.000' }`. Bướm thêm `fly: true, col: PAL.shutter.hex`.

Các sửa nhỏ mà thợ code phải làm kèm (không làm thì thú cưng trông sai):
1. **Hướng mũi `ry`.** `spawnPet` hiện chưa xoay model. Trong `wildlife.js` có bảng `RY` ghi `chick` và `duckling` lệch −π/2, nên **Gà con và Vịt con đang bán có thể đi ngang**. Thêm trường `ry` vào PETS (`pet-ga`, `pet-vit`: −π/2), rồi đặt `model.rotation.y = P.ry || 0` trước khi đo hộp bao. Cua đá cố ý đặt `ry: π/2` để **bò ngang** (đúng với điều học được). Nếu chụp ảnh thấy đã ngang sẵn thì dùng 0.
2. **Thú bay có animation.** Hiện `fly: true` thì tải bằng `loadModel` (không có animation), dùng cho cú tĩnh. Sửa lại: con nào có `walk` thì dùng `loadAnimated`, sau đó vẫn đi theo nhánh lượn trên vai. Bướm lượn thấp hơn cú: pp.y + 1.45, biên độ nhấp nhô 0.08.
3. **Tốc độ tối đa `sp`.** Thêm trường tuỳ chọn, mặc định 6 m/s. Rùa `sp: 2.6`, cua `sp: 3.4`. Khi xa quá 21 m thì dịch chuyển như hiện nay, để rùa chậm mà không lạc.
4. **Idle một động tác (rùa).** Khi đứng yên thì dừng animation (`timeScale = 0`), không lặp bước đi.

Đã loại (ghi lại để khỏi bàn lại): pug, husky, sói (trùng loài chó / dáng săn mồi) · ếch cây, vịt trời, gà mái, gà trống (trùng loài đã bán) · ong, ong bắp cày, nhện, rắn, cá sấu, dơi (trẻ dễ sợ) · cừu, lạc đà không bướu (chỉ có Idle và Jump, lúc thả trên đảo phải mượn động tác của bò) · voi (không có động tác đi) · quạ, đại bàng (để làm chim hoang dã, không hợp làm thú cưng) · vượn cáo (để dành đợt sau) · các model tĩnh.

---

## 3. Nhân vật anime: mở thêm mẫu nào

Đã xem ảnh `docs/shots/wear/bases.png` và `base-*.png`. Cả 4 mẫu là VRoid **CC0** (meta `licenseName: "CC0"`, `docs/vrm-preview/LICENSES.md`), có sẵn bản full và mobile.

| id | quyết định | tên hiện trong ô "Mẫu" | lý do / lưu ý |
|---|---|---|---|
| shibu | **Mở** | 👧 Nữ đồng phục | Áo len gile, nơ đỏ, váy xếp ly, tất cao. Rất hợp trường học. |
| hair-f | **Mở** | 👧 Nữ tóc hai bím | Váy trắng kín, giày trắng. Tóc hai bím có chỏm như tai mèo, trẻ em thích. |
| dshibu | **Mở, đổi tên** | 👧 Nữ váy hoa tím | Tên gốc "Darkness Shibu" **không hiện ra** trong game. Bộ váy hoa tím xanh, quần tất đen, kín đáo, không có chi tiết đáng sợ. Chỉ dùng id kỹ thuật `dshibu`. |
| vita | **Chưa mở** | (giữ làm mẫu cho tóc) | Bộ đồ bó kiểu "cyber" có dây chéo, quần rất ngắn, tất đùi, mặt có hình dán. Mặc áo đồng phục thì ổn. Nhưng khi mua áo choàng ngắn (Múa Lân, Poncho) thì áo đồng phục bị tháo ra, lộ bộ đồ bó. Chỉ mở khi `vrm-outfit` có **áo lót đồng phục luôn mặc bên trong** cho mẫu này. Ghi `cover: true` trong BASES để làm sau. |

Cách làm:
- `vrm-core.js` BASES: thêm `name` cho 3 mẫu trên và bỏ `donor` khỏi chúng. Vẫn giữ chúng làm nguồn tóc cho `vrm-hair.js` (donor chỉ là cờ, tóc vẫn lấy được).
- `creator.js` dòng chip "Mẫu": thêm 3 chip `['shibu', '👧 Nữ đồng phục'], ['hair-f', '👧 Nữ tóc hai bím'], ['dshibu', '👧 Nữ váy hoa tím']`. Chiều cao như các mẫu nữ khác (1,56).
- Mẫu mới vẫn mặc áo đồng phục nhà và mặc được mọi đồ đợt 1 và đợt 2. Trước khi mở cho người chơi, chụp 3 mẫu × (trước/sau) với áo dài, Chim Lạc, quai thao, cổ xếp ly, để chắc vạt áo không xuyên váy xoè của `hair-f` và `dshibu`.
- Mở miễn phí, không bán. Nhân vật là chính em, không phải món hàng.
- **Lệch giới tính:** sau đợt này có 6 mẫu nữ, 1 mẫu nam. Đợt sau nên tìm thêm mẫu nam CC0 (bộ VRoid mẫu CC0 còn lại chủ yếu là nữ). Từ nay tới lúc đó, bù cho bạn nam bằng các kiểu tóc nam trong `HAIRS`.
- Không tải nhân vật Genshin hay của game khác (bản quyền). `sample-a` (giấy phép "Other") và `seed-san` (bắt buộc ghi tên, dáng không phải anime) vẫn chưa dùng.

---

## 4. Thứ tự dựng gợi ý

1. Hai việc nhỏ ở mục 0, thú cưng (chỉ là dữ liệu + 4 sửa nhỏ), mở 3 mẫu nhân vật.
2. Mũ 3 → kính 2 → khăn 2 (nhẹ, gắn đầu/ngực).
3. Giày 2 → ba lô 2.
4. Áo dài → Chim Lạc (cần chụp kỹ với váy xoè).
5. Mỗi bước: chạy `lab` như đợt 1 (trước / sau / 3/4), đo `renderer.info`, cập nhật `docs/shots/wear/lab-*.png`.
