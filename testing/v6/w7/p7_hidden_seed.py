"""Lane P7X (P307), #899: one academy for p7q-rows.probe.ts with hidden forms and own forms. python3 p7_hidden_seed.py <name> writes near<name>.json"""
import svc_run,sys
from rva_kit import *
n=sys.argv[1]; O=coach('hid'+n,'Kavita Rao'); b=batch(O,'Beginners'); k={}
for name,w in (('Sumit Shah','सुमित शाह'),('Sumeet Rao','सुमीत राव'),('Nisha Rao',None),('Ishaan Shah','ईशान शाह'),('Isha Rao','ईशा राव'),('Devika Shah','देविका शाह'),('Devi Rao','देवी राव'),('Sumit Kiran Das','सुमित किरण दास'),('Kiran Rao','किरण राव')):
    k[name]=kid(O,name,[b]); w and must(spell(O,k[name],name,'devanagari',w))
rows=[['Sumit Shah','सुमितने','own name'],['Sumit Shah','सुमितसाठी','own name'],['Ishaan Shah','ईशाननेही','own name'],['Sumit Shah','निशानेही','Nisha Rao'],['Ishaan Shah','ईशानेही','Isha Rao'],['Devika Shah','देवीका','Devi Rao'],['Sumit Shah','सुमीतनेही','Sumeet Rao'],['Sumit Shah','निशाननेही','the word flag'],['Devika Shah','देवीकाही','Devi Rao'],['Sumit Kiran Das','किरणही','Kiran Rao'],['Sumit Kiran Das','किरणमुळे','Kiran Rao']]
sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); cls(O,b,'70 min'); cls(O,b,'1 day')
for i,x in enumerate(('Sumit Shah','Ishaan Shah','Devika Shah','Nisha Rao','Sumit Kiran Das')): parent(O,[(k[x],x.split()[0])],f'hidp{n}{i}')
json.dump(dict(owner=O.email,ac=O.ac,coach='',pm='',kids=k,b=b,a=b,rows=rows),open(f'/tmp/w7/sxa/near{n}.json','w'),ensure_ascii=False); print(O.email)
