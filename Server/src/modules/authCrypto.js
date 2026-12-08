import { randomBytes,createHash,createHmac,timingSafeEqual,scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { AppError } from '../utils/AppError.js';
const scrypt=promisify(scryptCallback); export const hash=x=>createHash('sha256').update(x).digest('hex');
const same=(a,b)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
export async function passwordHash(p){const salt=randomBytes(16).toString('hex');return `${salt}:${(await scrypt(p,salt,64)).toString('hex')}`;}
export async function verifyPassword(p,h){const [salt,key]=h.split(':');return !!key&&same((await scrypt(p,salt,64)).toString('hex'),key);}
export function publicUser(u){const {passwordHash,passwordChangedAt,...safe}=u;return safe;}
const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
export function signToken(u,secret,familyId){const body=enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub:u.id,sid:familyId,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+900});return body+'.'+createHmac('sha256',secret).update(body).digest('base64url');}
export function verifyToken(token,secret){try{const [a,b,c,...rest]=token.split('.');if(rest.length||!same(c,createHmac('sha256',secret).update(a+'.'+b).digest('base64url')))throw Error();const p=JSON.parse(Buffer.from(b,'base64url'));if(!p.sub||!p.sid||!Number.isFinite(p.exp)||p.exp<=Date.now()/1000)throw Error();return p;}catch{throw AppError.unauthorized('Session expired or invalid');}}
