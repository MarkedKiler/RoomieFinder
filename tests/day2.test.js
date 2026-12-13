const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
const root = path.resolve(__dirname, '../server/src');
const repoFile = path.join(root, 'repositories/room.repository.js');
const repoOriginalLoad = Module._load;
let calls = [];
const fakeDb = {
  query: async (sql, params) => {
    calls.push({ sql, params: [...(params || [])] });
    if (/COUNT\(\*\)::int AS total\s+FROM rooms/.test(sql)) return {rows:[{total:17}]};
    return {rows:[{id:101,title:'Demo room'}]};
  }
};
Module._load = function (request, parent, isMain) {
  if (request === '../config/db' && parent?.filename === repoFile) return fakeDb;
  return repoOriginalLoad.apply(this,arguments);
};
const repository = require(repoFile);
Module._load = repoOriginalLoad;
const ApiError = require(path.join(root, 'utils/ApiError.js'));
const serviceFile = path.join(root, 'services/room.service.js');
Module._load = function (request, parent, isMain) {
  if (parent?.filename === serviceFile && request === '../repositories/room.repository') return repository;
  if (parent?.filename === serviceFile && request === '../repositories/landlord.repository') return {};
  return repoOriginalLoad.apply(this,arguments);
};
const service = require(serviceFile);
Module._load = repoOriginalLoad;
(async () => {
  const result = await service.listRooms({
    page:'2',limit:'12',keyword:'cầu giấy',district:'Cầu Giấy',
    minPrice:'2000000',maxPrice:'4000000',minArea:'20',maxArea:'40',
    status:'available',amenities:'1,2,2',sort:'price_asc'
  });
  assert.equal(result.pagination.total,17);
  assert.equal(result.pagination.totalPages,2);
  assert.equal(result.pagination.page,2);
  assert.equal(calls.length,3); // count, rows, stats
  const listQuery = calls.find(c => c.sql.includes('ORDER BY r.price ASC'));
  const countQuery = calls.find(c => c.sql.includes('COUNT(*)::int AS total FROM rooms'));
  assert.match(countQuery.sql,/COUNT\(DISTINCT ra.amenity_id\)/);
  assert.match(listQuery.sql,/LIMIT \$9 OFFSET \$10/);
  assert.deepEqual(listQuery.params[7],[1,2]);
  assert.equal(listQuery.params.at(-1),12);
  for (const bad of [
    {sort:'r.price; DROP TABLE rooms'}, {status:'pending'},
    {minPrice:'NaN'}, {minPrice:'5',maxPrice:'2'},
    {minArea:'40',maxArea:'20'}, {amenities:'one'}, {page:'-1'},
  ]) {
    await assert.rejects(()=>service.listRooms(bad), e => e instanceof ApiError && e.statusCode===400);
  }
  calls=[];
  await service.listRooms({keyword:'a_%\\b',sort:'newest'});
  assert.equal(calls.find(c => c.params.length && c.params[0].startsWith('%')).params[0],'%a\\_\\%\\\\b%');
  assert.ok(calls.some(c => c.sql.includes('ORDER BY r.created_at DESC')));
  console.log('PASS: query filters, parameter safety, sorts, pagination, bad inputs, wildcard escaping');
})().catch(e=>{ console.error(e);process.exitCode=1; });
