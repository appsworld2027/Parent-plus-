// The way into the Parent app: its own session, and sign-in. The workspace behind it is fetched meanwhile (QA-DEF-1101).
import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthGate } from '../auth/AuthGate';
import { AuthProvider } from '../auth/AuthProvider';
import { ErrorBoundary } from '../ErrorBoundary';
import { later } from '../start/Later';
import { PARENT_HOME } from '../start/parts';
import { ParentArriving } from '../start/Arriving';
import { FeedbackProvider } from '../ui/ActionFeedback';
import { takeInviteFromUrl } from './inviteLink';

const Workspace = later(PARENT_HOME, m => m.ParentWorkspace, ParentArriving);
export default function ParentStart(){
  // QA-PC-011: take a tapped invite out of the address bar before sign-in renders, so it never sits in history.
  useState(()=>{if(Platform.OS==='web'){try{takeInviteFromUrl(globalThis.location,globalThis.history,globalThis.sessionStorage);}catch{}}return null;});
  useEffect(()=>{
    if(Platform.OS!=='web')return;
    const title=document.title,scheme=document.documentElement.style.colorScheme;
    document.title='Parent Plus — Family space';document.documentElement.style.colorScheme='dark';
    return()=>{document.title=title;document.documentElement.style.colorScheme=scheme;};
  },[]);
  return <SafeAreaProvider><ErrorBoundary><FeedbackProvider><AuthProvider module="parent"><AuthGate render={exit=> <Workspace onExitPreview={exit} />} /></AuthProvider></FeedbackProvider></ErrorBoundary></SafeAreaProvider>;}
