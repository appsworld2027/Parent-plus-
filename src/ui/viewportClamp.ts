// QA-DEF-502: keep overlays inside the visible window. On a short laptop screen the phone frame runs past the
// window bottom, and a bottom sheet anchored to it would put its Save button off-screen.
export function clampToViewport(r:{left:number;top:number;width:number;height:number},vw:number,vh:number){
  const top=Math.max(r.top,0),bottom=Math.min(r.top+r.height,vh);
  return {left:r.left,top,width:Math.min(r.width,vw),height:Math.max(0,bottom-top)};
}
