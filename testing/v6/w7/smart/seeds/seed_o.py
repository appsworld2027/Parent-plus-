exec(open('/home/user/Parent-plus-/testing/v6/w7/smart/seeds/seed_f.py').read().split("full('yoga','Yara'")[0])
o = coach('rep', 'Rekha', 'craft'); b = group(o, 'Clay Club', [1, 3], '16:00'); kids(o, [b], 2)
o = coach('hol', 'Hina', 'craft'); b = group(o, 'Clay Club', [1, 2, 3, 4, 5, 6, 7], '23:15', 30); kids(o, [b], 2)
o = coach('nam', 'Nisha', 'drawing'); b = group(o, 'Art Club', [1, 2, 3, 4, 5, 6, 7], '23:15', 30)
for name in ['Rohan Test', 'সুজিৎ Test', 'આશા Test']:
    must(o.rpc('save_student', target_academy=o.ac, target_student=nid(), student_name=name, age_years=7, guardian_name='G', guardian_email='', guardian_phone='+919800000001', batch_ids=[b]))
json.dump(OUT, open(sys.argv[1], 'w')); print(len(OUT))
