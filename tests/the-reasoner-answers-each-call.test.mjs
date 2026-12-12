import test,{mock} from 'node:test';
import assert from 'node:assert/strict';

/** THE REASONER ANSWERS EACH CALL (the independent review of 2026-12-02, worker-9 and worker-8). One worker served every
 *  call through one `onmessage`, reassigned by each: a second call before the first was answered took the handler, so
 *  the first waited out its 45 s (a timeout removed 2026-12-12) and then stopped the worker under the second. Not reachable today, steps running one
 *  at a time. And a reply that could not be read (`messageerror`) left the call waiting. */
class FakeReasoner{
  static made=0;
  constructor(){FakeReasoner.made++;this.asked=[];}
  postMessage(message){this.asked.push(message);}
  answer(id,quads){this.onmessage?.({data:{id,quads}});}
  terminate(){this.stopped=true;}
}
const settled=p=>{const s={};p.then(v=>{s.value=v;},e=>{s.error=e.message;});return s;};

test('two calls in flight are each answered with their own reply, by one worker',async()=>{
  const {reasoner}=await import('../build/reasoner-client.js');
  let w;const reason=reasoner(()=>(w=new FakeReasoner()));
  const a=settled(reason('a')),b=settled(reason('b'));
  w.answer(w.asked[0].id,['for a']);w.answer(w.asked[1].id,['for b']);
  await new Promise(r=>setImmediate(r));
  assert.deepEqual([a,b],[{value:['for a']},{value:['for b']}]);
  assert.equal(w.stopped,undefined,'the worker is kept, and EYE in it');
});

test('a reply that cannot be read fails the calls waiting, and the next call starts a new worker',async()=>{
  const {reasoner}=await import('../build/reasoner-client.js');
  const made=[];const reason=reasoner(()=>{const w=new FakeReasoner();made.push(w);return w;});
  const a=settled(reason('a'));
  made[0].onmessageerror?.({});
  await new Promise(r=>setImmediate(r));
  assert.match(a.error??'',/could not be read/);
  settled(reason('b'));assert.equal(made.length,2);made[1].answer(made[1].asked[0].id,[]);
});

// NO TIMEOUT (0.228, 2026-12-12): 45 s stopped the reasoner and told the practitioner to reduce the dataset, added by the
// review's fixes of 2026-12-04 with no decision behind it. The practitioner removed it; the person running stops it.
test('a call is not stopped by the clock, however long it takes',async()=>{
  mock.timers.enable({apis:['setTimeout']});
  try{
    const {reasoner}=await import('../build/reasoner-client.js');
    let w;const reason=reasoner(()=>(w=new FakeReasoner()));
    const a=settled(reason('a'));
    mock.timers.tick(600000);await new Promise(r=>setImmediate(r));
    assert.deepEqual(a,{},'still waiting after ten minutes');assert.equal(w.stopped,undefined);
    w.answer(w.asked[0].id,['late']);await new Promise(r=>setImmediate(r));
    assert.deepEqual(a,{value:['late']});
  }finally{mock.timers.reset();}
});

test('Stop ends the reasoner, tells the call waiting, and says when it is busy',async()=>{
  const {reasoner}=await import('../build/reasoner-client.js');
  const busy=[],made=[];
  const reason=reasoner(()=>{const w=new FakeReasoner();made.push(w);return w;},b=>busy.push(b));
  const a=settled(reason('a'));
  assert.deepEqual(busy,[true]);
  reason.stop();await new Promise(r=>setImmediate(r));
  assert.match(a.error??'',/Stopped before the reasoner answered/);
  assert.equal(made[0].stopped,true);assert.deepEqual(busy,[true,false]);
  settled(reason('b'));assert.equal(made.length,2,'the next call starts a new worker');
});
