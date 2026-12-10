// Hằng số φ dùng chung (ES module): import { PHI, SP, FS, T } from './phi.js'
export const PHI = 1.618033988749895;
export const BIG = 1 / PHI, SMALL = 1 - 1 / PHI;     // 0.618 · 0.382
export const SP = Object.freeze([6, 10, 16, 26, 42, 68, 110]);   // khoảng cách px
export const FS = Object.freeze([10, 16, 26, 42, 68]);           // cỡ chữ px
export const T  = Object.freeze([0.162, 0.262, 0.424, 0.686, 1.11]); // thời lượng giây
export const split = (n) => [n * BIG, n * SMALL];
