import test from "node:test";
import assert from "node:assert/strict";
import {allowPublicRequest,rateLimitResponse} from "../src/lib/public-rate-limit.ts";
const req=(ip)=>new Request("https://gvbtech.in/api/chat",{headers:{"x-vercel-forwarded-for":ip}});
test("contact throttles repeated requests and resets after the window",()=>{let t=100000;for(let n=0;n<6;n++)assert(allowPublicRequest(req("192.0.2.1"),"contact",t));assert.equal(allowPublicRequest(req("192.0.2.1"),"contact",t),false);assert(allowPublicRequest(req("192.0.2.2"),"contact",t));assert(allowPublicRequest(req("192.0.2.1"),"contact",t+600001));});
test("chat has independent quota",()=>{for(let n=0;n<18;n++)assert(allowPublicRequest(req("192.0.2.3"),"chat",800000));assert.equal(allowPublicRequest(req("192.0.2.3"),"chat",800000),false);assert.equal(rateLimitResponse().status,429);assert.equal(rateLimitResponse().headers.get("retry-after"),"600");});
