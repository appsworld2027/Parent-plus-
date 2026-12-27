import React, {createContext,useCallback,useContext,useEffect,useRef,useState} from 'react';
import { Platform, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { prototypeColors as c } from './prototypeTheme';
import { clampToViewport } from './viewportClamp';

const ModalFrame=createContext<ViewStyle>({});
// RN Modal portals preserve React context but leave the phone's DOM subtree.
// Constrain desktop overlays to its measured inner screen, as in the HTML.
export function usePrototypeModalStyle(){return useContext(ModalFrame);}

// The HTML references remove their presentation frame at <=530px. Keep the
// product full-bleed on phones and use those literal dimensions on desktop.
export function PrototypeFrame({variant,children}:{variant:'coach'|'parent';children:React.ReactNode}) {
  const {width,height}=useWindowDimensions();
  const desktop=Platform.OS==='web'&&width>530;
  const coach=variant==='coach';
  // The phone is as high as the references draw it, or as the window allows, so its bottom bar is in sight on a laptop; V6 does the same (max-height, QA-DEF-13202). A very low window scrolls.
  const frame=Math.min(coach?882:900,Math.max(LOW,height-2*AROUND)),inner=frame-(coach?22:20);
  const phone=useRef<React.ComponentRef<typeof View>>(null);
  const [bounds,setBounds]=useState<ViewStyle>({});
  const measure=useCallback(()=>{
    if(!desktop)return;
    phone.current?.measureInWindow((x,y,pw,ph)=>{
      const {left,top,width:w,height:h}=Platform.OS==='web'?clampToViewport({left:x,top:y,width:pw,height:ph},window.innerWidth,window.innerHeight):{left:x,top:y,width:pw,height:ph};
      setBounds(current=>current.left===left&&current.top===top&&current.width===w&&current.height===h?current:
        {position:'absolute',left,top,width:w,height:h,borderRadius:coach?42:43,overflow:'hidden'});
    });
  },[desktop,coach]);
  useEffect(()=>{
    measure();
    if(Platform.OS!=='web')return;
    window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);
    return()=>{window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true);};
  },[measure,width,height]);
  return <ModalFrame.Provider value={desktop?bounds:{}}>{Platform.OS==='web'&&React.createElement('style',null,webRules)}<View testID="prototype-stage" nativeID={`prototype-${variant}-stage`} style={[s.stage,desktop&&s.desktop,desktop&&{minHeight:frame+2*AROUND},desktop&&webStage]}>
    <View style={[s.frame,desktop&&{flexBasis:'auto',flexGrow:0,flexShrink:0,height:frame,width:coach?410:430,padding:coach?11:10,borderRadius:52},desktop&&webFrame]}>
      <View ref={phone} onLayout={measure} testID="prototype-phone" style={[s.phone,desktop&&{height:inner,flexBasis:'auto',flexGrow:0,flexShrink:0,borderRadius:coach?42:43}]}>{children}</View>
    </View>
  </View></ModalFrame.Provider>;
}
const AROUND=28,LOW=480;
const webStage={backgroundColor:'#080c17',backgroundImage:'radial-gradient(900px 500px at 10% -9%,#28315782,transparent 70%),radial-gradient(600px 520px at 100% 0%,#183e5470,transparent 68%)'};
const webFrame={backgroundColor:'#0b121b',backgroundImage:'linear-gradient(145deg,#3a4656,#0b121b 40%,#283545 95%)',boxShadow:'0 30px 70px #000b,0 0 0 1px #34465a'};
// A CSS variable preserves the reference's EF alpha: RN Web's hex conversion
// otherwise rounds it to two decimals. The page itself scrolls where a window is
// lower than the lowest phone.
const webRules=`:root{--parentplus-coach-nav:#141417ef}
@media(min-width:531px){html,body{overflow:auto}#root{height:auto;min-height:100vh}}
 :is(button,input,textarea,select,[tabindex]):focus-visible{outline:2px solid #FFD23F;outline-offset:2px}
#prototype-coach-stage{-webkit-font-smoothing:antialiased}
body:has(#prototype-parent-stage) :is(button,input,textarea,select,[tabindex]):focus-visible{outline-color:#3ABEFF;outline-offset:3px}`;
const s=StyleSheet.create({stage:{flex:1,backgroundColor:c.background},desktop:{paddingVertical:AROUND,paddingHorizontal:16,alignItems:'center',justifyContent:'center'},frame:{flex:1,width:'100%'},phone:{flex:1,width:'100%',backgroundColor:c.background,overflow:'hidden'}});
