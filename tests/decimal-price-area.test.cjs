'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { hasAtMostTwoDecimals } = require('../server/src/validators/decimal.validator');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

(async () => {
  const client = await import(pathToFileURL(path.join(__dirname, '../client/src/utils/decimalValues.js')).href);
  for (const val of ['25', '25.5', '25.75', '25.00', '3500000', '3500000.5', '3500000.75']) {
    assert.equal(hasAtMostTwoDecimals(val), true, `server valid: ${val}`);
    assert.equal(client.isValidDecimal(val), true, `client valid: ${val}`);
  }
  for (const val of ['0', '-1', '', 'abc', '25.123', '3500000.505', 'Infinity', 'NaN', '1e3']) {
    assert.equal(hasAtMostTwoDecimals(val), false, `server rejects: ${val}`);
    assert.equal(client.isValidDecimal(val), false, `client rejects: ${val}`);
  }
  assert.equal(client.isValidDecimal('3500000', 100000), true);
  assert.equal(client.isValidDecimal('3500000.75', 100000), true);
  assert.equal(client.isValidDecimal('25', 5, 1000), true);
  assert.equal(client.isValidDecimal('25.75', 5, 1000), true);
  assert.equal(client.isValidDecimal('4.99', 5, 1000), false);
  assert.equal(client.isValidDecimal('1001', 5, 1000), false);
  assert.equal(hasAtMostTwoDecimals('1000.01', {max:1000}), false);
  assert.equal(client.formatArea(25.75), '25,75');
  assert.equal(client.formatArea(25), '25');

  const post = read('client/src/pages/rooms/PostRoomPage.jsx');
  const edit = read('client/src/pages/rooms/EditRoomPage.jsx');
  const roommate = read('client/src/pages/rooms/RoommatePage.jsx');
  assert.match(post, /step="any"/);
  assert.match(edit, /step=\{type==='number'\?'any'/);
  assert.match(roommate, /step="any"/);
  assert.match(post, /isValidDecimal\(form.price/);
  assert.match(edit, /isValidDecimal\(form.price/);
  assert.match(roommate, /isValidDecimal\(form.price/);

  for (const filename of ['server/src/repositories/room.repository.js', 'server/src/repositories/roommate.repository.js', 'server/src/repositories/saved-room.repository.js']) {
    const source = read(filename);
    assert.doesNotMatch(source, /price::bigint/i, `${filename} must not round price`);
    assert.match(source, /price::float8/i);
  }
  const schema = read('database/RoomieFinderDB.sql');
  assert.equal((schema.match(/price numeric\(14,2\)/g) || []).length, 2);
  const migration = read('database/migrations/20261214_decimal_price.sql');
  assert.match(migration, /ALTER TABLE public.rooms/);
  assert.match(migration, /ALTER TABLE public.roommate_posts/);
  console.log('PASS decimal inputs: integer + one/two decimals, invalid values, display, SQL and Create/Edit parity');
})().catch(error => {console.error(error); process.exitCode = 1;});
