import csv,sys
ids=set(sys.argv[1:]);rows=list(csv.reader(open('RESULTS.csv')));h=rows[0]
out=[r for r in rows if r[0] not in ids]
csv.writer(open('RESULTS.csv','w',newline='')).writerows(out);print('removed',len(rows)-len(out))
