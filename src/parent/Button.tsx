// The parent app's own button.
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';

export function Button({title,action,disabled=false,soft=false}:{title:string;action:()=>void;disabled?:boolean;soft?:boolean}) {return <Pressable accessibilityRole="button" disabled={disabled} onPress={action} style={[s.button,soft&&s.soft,disabled&&s.disabled]}><Text style={[s.buttonText,soft&&s.ink]}>{title}</Text></Pressable>;}
const s = StyleSheet.create({
  button:{minHeight:44,padding:14,borderRadius:16,backgroundColor:c.white,alignItems:'center',justifyContent:'center'},soft:{backgroundColor:c.raised,borderWidth:1,borderColor:c.outline},disabled:{opacity:.45},
  buttonText:{fontSize:13,lineHeight:18.2,fontWeight:prototypeWeight(830),color:c.black},ink:{color:c.text},
});
