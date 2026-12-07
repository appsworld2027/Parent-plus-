#!/usr/bin/env python3
"""Build the master test pack from every canonical feature SCENARIOS.csv and TEST_DATA.csv.

This command never rewrites feature sources or generates replacement scenario IDs.
Historical source results remain in the master as prior evidence, not current PASS.
"""
from pathlib import Path
import collections
import csv
import re

import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parent.parent
PACK = ROOT / 'testing/test-pack'
PRODUCT = ROOT / 'docs/product'
MC = ['test_id','area','feature','test_type','priority','source','expected_basis','preconditions','steps','input','expected_result','prior_recorded_status','prior_evidence','tester_status','actual_result','tester_evidence','issue_id','environment','commit_sha','date','remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by']
# Expert quality remarks (founder 5 Dec 2026): sortable, separate from tester_status, never change PASS/FAIL.
REMARKS = ['remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by']
REMARK_CATEGORIES = ['Usability and flow','Visual and prototype parity','Content and wording','Accessibility','Performance and reliability','Trust, privacy and safety']
IMPACT = ['High','Medium','Low']
EFFORT = ['Small','Medium','Large']
DC = ['data_id','feature','category','field','input_value','how_to_build_value','expected_handling','persona','setup']
ST = ['PASS','FAIL','BLOCKED','NOT RUN','NOT APPLICABLE']
ALIASES = {'coach-plus-child-card':'child-card','coach-plus-trial-waitlist':'trial-requests'}

def read(path):
    with path.open(encoding='utf-8-sig', newline='') as handle:
        return list(csv.DictReader(handle))

def write(path, cols, rows):
    with path.open('w', encoding='utf-8', newline='') as handle:
        writer = csv.DictWriter(handle, fieldnames=cols, lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)

def unique(rows, key):
    ids = [r[key] for r in rows]
    if not all(ids) or len(set(ids)) != len(ids):
        raise ValueError(f'Missing or duplicate {key}: {[(i,n) for i,n in collections.Counter(ids).items() if n > 1]}')

def build_rows(previous, product=PRODUCT):
    unique(previous,'test_id')
    old = {r['test_id']:r for r in previous}
    if any(r['tester_status'] not in ('','NOT RUN') or r['actual_result'] or r['tester_evidence'] or any(r.get(k) for k in REMARKS) for r in previous):
        raise ValueError('Archive dated tester results before rebuilding the NOT RUN master template.')
    area_by_feature = {ALIASES.get(r['feature'],r['feature']):r['area'] for r in previous}
    scenarios, data, historic, features = [], [], [], []
    for p in sorted(product.glob('*/SCENARIOS.csv')):
        feature = p.parent.name
        source = read(p)
        dpath = p.parent / 'TEST_DATA.csv'
        if not dpath.exists():
            raise ValueError(f'{feature} has no dedicated TEST_DATA.csv')
        fixtures = read(dpath)
        for fixture in fixtures:
            if ALIASES.get(fixture['feature'],fixture['feature']) != feature:
                raise ValueError(f"Unexpected fixture owner {fixture['feature']} in {feature}")
            data.append(dict(fixture,feature=feature))
        areas = []
        for r in source:
            prior = old.get(r['test_id'], {})
            area = area_by_feature.get(feature) or r['feature_hierarchy'].split('>')[1].strip() if '>' in r['feature_hierarchy'] else area_by_feature.get(feature,'Product')
            areas.append(area)
            priority = re.search(r'\[(P[012])\]',r['preconditions'])
            basis = re.search(r'\[Basis:\s*(.*?)\]',r['preconditions'])
            # Existing source expectations are authoritative. Existing metadata is retained when applicable.
            if r['status'] not in ST:
                raise ValueError(f"Invalid status: {r['test_id']} {r['status']}")
            prior_status = r['status'] if r['status'] != 'NOT RUN' else prior.get('prior_recorded_status','')
            prior_evidence = r['evidence'] or prior.get('prior_evidence','')
            scenarios.append(dict(test_id=r['test_id'],area=area,feature=feature,test_type=r['test_type'],
                priority=priority.group(1) if priority else (prior.get('priority') or 'P1'),
                source=prior.get('source') or 'Canonical feature source',expected_basis=basis.group(1) if basis else prior.get('expected_basis','Existing'),
                preconditions=r['preconditions'],steps=r['steps'],input=r['input'],expected_result=r['expected_result'],
                prior_recorded_status=prior_status,prior_evidence=prior_evidence,tester_status='NOT RUN',
                actual_result='',tester_evidence='',issue_id='',environment='',commit_sha='',date='',**{k:'' for k in REMARKS}))
            if r['status'] != 'NOT RUN' or r['evidence'] or r['actual_result']:
                historic.append(dict(feature=feature,**r))
        features.append(dict(feature=feature,area=areas[0] if areas else area_by_feature.get(feature,'Product'),
            scenario_count=len(source),test_data_records=len(fixtures),
            prior_recorded_pass=sum(r['status']=='PASS' for r in source),
            source_path=str(p.relative_to(product.parent.parent))))
    unique(scenarios,'test_id')
    unique(data,'data_id')
    missing=set(old)-{r['test_id'] for r in scenarios}
    if missing:
        raise ValueError(f'Would lose prior canonical IDs: {sorted(missing)}')
    return scenarios,data,historic,features

def sheet(ws, cols, rows, widths):
    ws.append(cols)
    for row_number, r in enumerate(rows, start=2):
        ws.append([r.get(c,'') for c in cols])
        for column_number in range(1, len(cols) + 1):
            c = ws.cell(row_number, column_number)
            if isinstance(c.value,str): c.data_type='s'
            c.font=Font(name='Arial',size=10)
            c.alignment=Alignment(wrap_text=True,vertical='top')
    for c in ws[1]:
        c.font=Font(name='Arial',bold=True,color='FFFFFF')
        c.fill=PatternFill('solid',fgColor='1F3864')
        c.alignment=Alignment(wrap_text=True)
    for i,name in enumerate(cols,1):
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width=widths.get(name,16)
    ws.freeze_panes='B2'
    ws.auto_filter.ref=ws.dimensions

def main():
    mrows,data,historic,features=build_rows(read(PACK/'scenarios.csv'))
    old_data=read(PACK/'test_data.csv')
    if set(r['data_id'] for r in old_data)-set(r['data_id'] for r in data):
        raise ValueError('Rebuild would discard prior fixture IDs')
    wb=openpyxl.Workbook()
    rd=wb.active; rd.title='Read_Me'
    for line in (PACK/'README.md').read_text(encoding='utf-8').splitlines():
        rd.append([line]); c=rd.cell(rd.max_row,1); c.data_type='s'; c.alignment=Alignment(wrap_text=True,vertical='top')
    rd.column_dimensions['A'].width=120
    summary=wb.create_sheet('Summary')
    sc=wb.create_sheet('Scenarios')
    sheet(sc,MC,mrows,{'test_id':30,'feature':26,'test_type':20,'preconditions':44,'steps':56,'expected_result':52,'prior_evidence':24,'actual_result':30,'tester_evidence':24})
    n=len(mrows)+1; col={c:openpyxl.utils.get_column_letter(i) for i,c in enumerate(MC,1)}
    dv=DataValidation(type='list',formula1='"PASS,FAIL,BLOCKED,NOT RUN,NOT APPLICABLE"'); sc.add_data_validation(dv); dv.add(f"{col['tester_status']}2:{col['tester_status']}{n}")
    for name,vals in (('remark_category',REMARK_CATEGORIES),('impact',IMPACT),('effort',EFFORT)):
        v=DataValidation(type='list',formula1='"'+','.join(vals)+'"',allow_blank=True); sc.add_data_validation(v); v.add(f"{col[name]}2:{col[name]}{n}")
    rng=lambda c:f"Scenarios!${col[c]}$2:${col[c]}${n}"
    def table(title,key,keys):
        summary.append([title,'Total']+ST)
        for c in summary[summary.max_row]: c.font=Font(bold=True)
        for k in keys:
            row=summary.max_row+1
            summary.append([k,f'=COUNTIF({rng(key)},$A{row})']+[f'=COUNTIFS({rng(key)},$A{row},{rng("tester_status")},"{s}")' for s in ST])
        summary.append([])
    summary.append(['Live results from Scenarios (tester_status only); prior evidence is historical.'])
    summary.append(['All scenarios',f'=COUNTA({rng("test_id")})']); summary.append([])
    table('By feature','feature',[f['feature'] for f in features])
    summary.append(['Quality remarks by category (separate from status)','Remarks','High impact'])
    for c in summary[summary.max_row]: c.font=Font(bold=True)
    for cat in REMARK_CATEGORIES:
        row=summary.max_row+1
        summary.append([cat,f'=COUNTIF({rng("remark_category")},$A{row})',f'=COUNTIFS({rng("remark_category")},$A{row},{rng("impact")},"High")'])
    summary.append([])
    types=sorted({r['test_type'] for r in mrows})
    table('By test type','test_type',types)
    summary.column_dimensions['A'].width=38
    for colname in 'BCDEFG': summary.column_dimensions[colname].width=15
    sheet(wb.create_sheet('Test_Data'),DC,data,{'data_id':32,'feature':30,'field':38,'input_value':50,'how_to_build_value':58,'expected_handling':60,'setup':60})
    sheet(wb.create_sheet('Features'),list(features[0]),features,{'feature':36,'area':30,'source_path':65})
    guide={'Smoke':'Screen opens','Functional':'Intended behavior','Validation':'Invalid input','Boundary':'Limits','Regression':'Existing behavior','Accessibility':'Keyboard, screen reader, contrast, scaling','Concurrency':'Simultaneous/repeated operations','Performance':'Scale and speed','Authorization/Security':'Access control'}
    sheet(wb.create_sheet('Test_Type_Guide'),['test_type','meaning','scenarios'],[dict(test_type=t,meaning=guide.get(t,'See scenario and feature specification'),scenarios=sum(r['test_type']==t for r in mrows)) for t in types],{'test_type':40,'meaning':60})
    legacy=read(ROOT/'testing/qa-scenarios.csv')
    sheet(wb.create_sheet('Earlier_QA_Audit'),list(legacy[0]),legacy,{'scenario':60,'expected':50,'evidence':36,'product_area':30,'discipline_type':30,'notes':30})
    if historic:
        sheet(wb.create_sheet('Earlier_Source_Results'),list(historic[0]),historic,{'test_id':32,'feature':32,'steps':60,'expected_result':45,'evidence':42,'actual_result':38})
    wb.save(PACK/'Coach_Plus_Test_Pack.xlsx')
    write(PACK/'scenarios.csv',MC,mrows)
    write(PACK/'test_data.csv',DC,data)
    print(f'{len(features)} features, {len(mrows)} scenarios, {len(data)} fixture templates, {len(historic)} historical source results; current result NOT RUN')

if __name__ == '__main__':
    main()
