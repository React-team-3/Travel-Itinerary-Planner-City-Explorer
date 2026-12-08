import {describe,it,expect} from 'vitest';
import request from 'supertest';
import {makeApp,testEnv} from './helpers.js';
import {signToken} from '../src/modules/authCrypto.js';
const secret='test-secret-only-'.repeat(3), user={id:'11111111-1111-4111-8111-111111111111'}, session='22222222-2222-4222-8222-222222222222';
const env=testEnv({JWT_SECRET:secret});
const token=signToken(user,secret,session);
describe('feature endpoints',()=>{
 it('publishes the catalog',async()=>{const r=await request(makeApp({env})).get('/api/v1/destinations');expect(r.status).toBe(200);expect(r.body.data.length).toBeGreaterThan(0);});
 it('rejects anonymous trip access',async()=>{const r=await request(makeApp({env})).get('/api/v1/trips');expect(r.status).toBe(401);});
 it('rejects invalid login body before database access',async()=>{const r=await request(makeApp({env})).post('/api/v1/auth/login').send({email:'invalid'});expect(r.status).toBe(400);});
 it('scopes trip lookup to the authenticated owner',async()=>{const id='33333333-3333-4333-8333-333333333333';let where;const prisma={user:{findUnique:async()=>user},refreshToken:{findFirst:async()=>({id:session})},trip:{findFirst:async args=>{where=args.where;return null;}}};const r=await request(makeApp({env,prisma})).get('/api/v1/trips/'+id).set('Authorization','Bearer '+token);expect(r.status).toBe(404);expect(where).toEqual({id,userId:user.id});});
 it('rejects revoked sessions',async()=>{const prisma={user:{findUnique:async()=>user},refreshToken:{findFirst:async()=>null}};const r=await request(makeApp({env,prisma})).get('/api/v1/trips').set('Authorization','Bearer '+token);expect(r.status).toBe(401);});
});
