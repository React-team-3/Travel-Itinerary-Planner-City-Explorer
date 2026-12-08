import {describe,it,expect} from 'vitest';
import request from 'supertest';
import {makeApp,testEnv} from './helpers.js';
import {signToken} from '../src/modules/authCrypto.js';
const owner='c3d00233-2f1f-49eb-abea-b82156e546bf',id='3ed7bcf4-ef69-4cc8-8a50-c6b27d4c58d9';
const env=testEnv({ JWT_SECRET: "intelligence-test-secret-not-for-production" }),token=signToken({id:owner},env.JWT_SECRET,'session');
function stub(){return {user:{findUnique:async()=>({id:owner})},refreshToken:{findFirst:async()=>({id:'session'})},trip:{findFirst:async({where})=>where.userId===owner&&where.id===id?{id,userId:owner,title:'Demo',startDate:new Date('2026-12-06'),endDate:new Date('2026-12-08'),budget:100,currency:'USD',updatedAt:new Date('2026-12-01'),activities:[],expenses:[],workspace:null}:null}};}
describe('intelligence authorization and envelopes',()=>{
 it('requires an authenticated session',async()=>{const r=await request(makeApp({env,prisma:stub()})).get('/api/v1/intelligence/'+id);expect(r.status).toBe(401);});
 it('returns only an owned trip, without invented provider metrics',async()=>{const r=await request(makeApp({env,prisma:stub()})).get('/api/v1/intelligence/'+id).set('Authorization','Bearer '+token);expect(r.status).toBe(200);expect(r.body.data.metrics.find(m=>m.key==='route').score).toBeNull();});
 it('does not disclose a different trip',async()=>{const r=await request(makeApp({env,prisma:stub()})).get('/api/v1/intelligence/c3d00233-2f1f-49eb-abea-b82156e546bf').set('Authorization','Bearer '+token);expect(r.status).toBe(404);});
});
