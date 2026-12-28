import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).find(x=>x.includes('swapstay-intro-seen'));
assert.ok(script,'entry script exists');
function scenario(seen=false,click=false){
 let callback,removed=false,revealed=false,stored=false,listener;
 const intro={remove(){removed=true},addEventListener(type,fn){if(type==='click')listener=fn}};
 const app={classList:{remove(name){assert.equal(name,'hidden');revealed=true}}};
 const ctx={document:{getElementById(id){return id==='brandIntro'?intro:id==='app'?app:null}},sessionStorage:{getItem(){return seen?'1':null},setItem(){stored=true}},window:{setTimeout(fn,ms){assert.ok(ms<=1500);callback=fn;return 1}},clearTimeout(){}};
 vm.runInNewContext(script,ctx);
 if(click)listener();else if(!seen)callback();
 assert.ok(removed&&revealed&&stored,'entry must reveal app without waiting for load or audio');
}
scenario();scenario(true);scenario(false,true);
console.log('SwapStay brand entry: timed entry, returning session and skip click passed.');
