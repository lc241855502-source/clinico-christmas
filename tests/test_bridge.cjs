const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const outbound=[];const listeners={};const timers=new Map();let id=0;
const parent={innerHeight:900,postMessage:(message)=>outbound.push(message),addEventListener(){}};
const window={parent,addEventListener:(type,fn)=>listeners[type]=fn};
const context={window,screen:{availHeight:1000},crypto:require('node:crypto').webcrypto,setTimeout:(fn)=>{timers.set(++id,fn);return id},clearTimeout:(n)=>timers.delete(n),Error,console};
vm.runInNewContext(fs.readFileSync('frontend/bridge.js','utf8'),context);
assert(outbound.some(x=>x.type==='streamlit:componentReady'));
async function test(){
 const one=window.clinicoRPC('status',{});const two=window.clinicoRPC('demo',{win:true});
 assert.equal(outbound.filter(x=>x.type==='streamlit:setComponentValue').length,0);
 listeners.message({source:parent,data:{type:'streamlit:render',args:{}}});
 let request=outbound.filter(x=>x.type==='streamlit:setComponentValue').at(-1).value;
 assert.equal(request.action,'status');
 listeners.message({source:parent,data:{type:'streamlit:render',args:{response:{id:request.rpc_id,status:200,data:{count:0}}}}});
 assert.equal((await one).count,0);
 request=outbound.filter(x=>x.type==='streamlit:setComponentValue').at(-1).value;
 assert.equal(request.action,'demo');
 listeners.message({source:parent,data:{type:'streamlit:render',args:{response:{id:request.rpc_id,status:200,data:{win:true}}}}});
 assert.equal((await two).win,true);
 const denied=window.clinicoRPC('save',{});request=outbound.filter(x=>x.type==='streamlit:setComponentValue').at(-1).value;
 listeners.message({source:parent,data:{type:'streamlit:render',args:{response:{id:request.rpc_id,status:401,data:{error:'login required'}}}}});
 await assert.rejects(denied,e=>e.status===401);
 assert.equal(timers.size,0);
 console.log('PASS: Streamlit readiness, serialized concurrent RPC, response matching, rejection status, timer cleanup');
}
test().catch(e=>{console.error(e);process.exitCode=1});
