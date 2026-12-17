import {upiLink,validVpa} from '../../../../src/fees/upiLink.ts';
const cases=[['qaq80@okbank','QA Q80 Payee',75000,'Batch 2026-12'],['qaq80@okbank','A&pa=evil@x',75000,'Batch'],['QAQ80@OKBANK','Payee',100,'n&am=999'],['qaq80@okbank&am=1','P',100,'n'],['qa@q80@okbank','P',100,'n'],['qaq80@okbank','P',0,'n'],['qaq80@okbank','P',10_000_000_000,'n']];
for(const c of cases)console.log(JSON.stringify(c),'=>',upiLink({vpa:c[0],payee:c[1],amountPaise:c[2],note:c[3]}));
