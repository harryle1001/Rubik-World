const assert = require('node:assert/strict');
const setup = require('../server/economy.js');
const routes = {};
const api = { get(p, ...h) { routes[p] = h.at(-1); }, post(p, ...h) { routes[p] = h.at(-1); } };
setup(api, { auth() {}, save() {}, user() {} });
function buy(promo) {
  const user = { wallet: { gold: 1000, gems: 0, own: [], cap: 10, earn: [], log: [] } };
  const res = { status(n) { this.code = n; return this; }, json(v) { this.value = v; return this; } };
  routes['/wallet/buy']({ user, body: { id: 'bike-9', cur: 'gold', ...(promo ? { promo: 'cart' } : {}) } }, res);
  return { user, res };
}
const normal = buy(false), forged = buy(true);
assert.equal(normal.res.code || 200, 200);
assert.equal(normal.user.wallet.gold, 945);
assert.equal(forged.res.code, 409);
assert.equal(forged.user.wallet.gold, 1000);
assert.equal(forged.user.wallet.own.length, 0);
console.log('Kiểm tra mua thường và yêu cầu ưu đãi giả: đạt');
