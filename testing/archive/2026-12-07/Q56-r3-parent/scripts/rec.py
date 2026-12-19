#!/usr/bin/env python3
"""rec.py: record row outcomes into logs/res.json. usage in python: from rec import R; R(ids,status,reason,actual,evidence,issue)"""
import json,os,sys
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','logs','res.json')
def load(): return json.load(open(F)) if os.path.exists(F) else {}
def R(ids,status,reason,actual,evidence='',issue=''):
    d=load()
    if isinstance(ids,str): ids=[ids]
    for i in ids:
        d[i]={'status':status,'reason':reason,'actual':actual,'evidence':evidence,'issue':issue}
    json.dump(d,open(F,'w'),indent=1)
FD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','logs','defects.json'); FM=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','logs','remarks.json')
def D(**k):
    d=json.load(open(FD)) if os.path.exists(FD) else []; d.append(k); json.dump(d,open(FD,'w'),indent=1)
def M(test_id,screen,cat,remark,suggestion,impact,effort,evidence=''):
    d=json.load(open(FM)) if os.path.exists(FM) else []; d.append(dict(test_id=test_id,screen=screen,remark_category=cat,remark=remark,suggestion=suggestion,impact=impact,effort=effort,remark_evidence=evidence,remark_by='Claude Code Q56')); json.dump(d,open(FM,'w'),indent=1)
