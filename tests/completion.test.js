const assert = require('node:assert/strict');
const path = require('node:path');
const repoPath = require.resolve('../server/src/repositories/room.repository');
const landlordPath = require.resolve('../server/src/repositories/landlord.repository');
const servicePath = require.resolve('../server/src/services/room.service');
const dbPath = require.resolve('../server/src/config/db');
let found = {id:12,owner_id:5,status:'available'};
let updates = [];
require.cache[repoPath] = {id:repoPath,filename:repoPath,loaded:true,exports:{
  findById:async()=>found,
  update:async(id,data)=>{updates.push(['update',id,data]);return {...found,...data};},
  updateStatus:async(id,status)=>{updates.push(['status',id,status]);return {...found,status};},
  remove:async(id)=>{updates.push(['delete',id]);return true;},
  findMine:async(id)=>[{owner_id:id}],
}};
require.cache[landlordPath] = {id:landlordPath,filename:landlordPath,loaded:true,exports:{findByUserId:async()=>null}};
const service = require(servicePath);
const data = {title:'Phòng mẫu hoàn chỉnh',description:'Mô tả',price:3000000,area:25,address:'123 đường ABC',district:'Cầu Giấy',status:'available',amenity_ids:[1,2]};
const owner={id:5,role:'landlord'}, other={id:8,role:'landlord'}, admin={id:9,role:'admin'};
(async()=>{
 await assert.rejects(()=>service.updateRoom(other,12,data),e=>e.statusCode===403);
 await assert.rejects(()=>service.changeStatus(other,12,'rented'),e=>e.statusCode===403);
 await assert.rejects(()=>service.deleteRoom(other,12),e=>e.statusCode===403);
 assert.equal(updates.length,0,'No unauthorized writes');
 await service.updateRoom(owner,12,data);
 await service.changeStatus(owner,12,'rented');
 await service.deleteRoom(admin,12);
 assert.deepEqual(updates.map(x=>x[0]),['update','status','delete']);
 assert.deepEqual(await service.myRooms(owner),[{owner_id:5}]);
 found=null;
 await assert.rejects(()=>service.updateRoom(owner,12,data),e=>e.statusCode===404);
 console.log('PASS ownership, admin override, update/status/delete, missing room');
 // Saved-room SQL uses both user and room identifiers to scope changes.
 const savedDb = {query:async(sql,params)=>{
   if(sql.includes('INSERT INTO saved_rooms'))return {rowCount:1,rows:[{id:1}]};
   if(sql.includes('FROM saved_rooms sr'))return {rows:[{id:12}]};
   if(sql.includes('DELETE FROM saved_rooms'))return {rowCount:1};
   return {rowCount:0,rows:[]};
 }};
 require.cache[dbPath] = {id:dbPath,filename:dbPath,loaded:true,exports:savedDb};
 const saved=require('../server/src/repositories/saved-room.repository');
 assert.deepEqual(await saved.findForUser(5),[{id:12}]);
 assert.deepEqual(await saved.save(5,12),{created:true});
 await saved.remove(5,12);
 console.log('PASS saved room repository paths');
})().catch(error=>{console.error(error);process.exitCode=1;});
