import csv,os,sys
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHA='cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0'
H=['row_id','plan_ref','persona','phase','surface','expected_before_run','steps','actual','status','reason_if_not_pass','evidence','severity_guess','build_sha']
def rec(rid,plan,persona,phase,surface,exp,steps,actual,status,reason='',ev='',sev=''):
    p=os.path.join(D,'RESULTS.csv'); new=not os.path.exists(p) or os.path.getsize(p)==0
    with open(p,'a',newline='') as f:
        w=csv.writer(f,quoting=csv.QUOTE_ALL)
        if new: w.writerow(H)
        w.writerow([rid,plan,persona,phase,surface,exp,steps,actual,status,reason,ev,sev,SHA])
