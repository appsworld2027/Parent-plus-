import csv,sys,json
# addrow.py JSON  (keys: row_id plan_ref phase expected steps actual status reason evidence sev persona surface)
d=json.loads(sys.argv[1])
H=['row_id','plan_ref','persona','phase','surface','expected_before_run','steps','actual','status','reason_if_not_pass','evidence','severity_guess','build_sha']
d.setdefault('persona','Academy owner');d.setdefault('surface','V4');d['build_sha']='cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0'
d['expected_before_run']=d.pop('expected');d['reason_if_not_pass']=d.pop('reason','');d['severity_guess']=d.pop('sev','')
w=csv.writer(open('RESULTS.csv','a',newline=''));w.writerow([d.get(h,'') for h in H]);print('added',d['row_id'])
