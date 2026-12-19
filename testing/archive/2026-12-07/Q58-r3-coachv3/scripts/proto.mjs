import {createRequire} from 'node:module'; const require=createRequire(import.meta.url); const {chromium}=require('playwright');
export const PROTO='file:///tmp/claude-0/s/934626150196/scratchpad/r3/q58-proto-copy.html';
export const SH='/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q58/testing/2026-12-07/Q58-r3-coachv3/screenshots/';
export async function open(browser,{size=[390,844]}={}){ const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN'}); const p=await ctx.newPage(); await p.goto(PROTO); await p.waitForTimeout(800); return {ctx,p}; }
export async function to(p,view,arg=''){ await p.evaluate(([v,a])=>{ const P=window.__P; P.S.session=true; P.S.role='Owner'; P.S.stack=[]; P.nav(v,a); P.draw(); },[view,arg]); await p.waitForTimeout(500); }
export async function shot(p,id,step){ await p.screenshot({path:`${SH}${id}--${step}.png`}); }
