#!/usr/bin/env bash
# P316: 202612254300 (forty connections at once) and 202612254320 on a disposable PostgreSQL. Fictional names only. Usage: questions-staff-attack.sh <port>
P="psql -X -h /tmp -p $1 -U postgres -qAt"; O=00000000-0000-0000-0000-0000000d0001; C=00000000-0000-0000-0000-0000000d0002; A=00000000-0000-0000-0000-0000000d0003; B1=00000000-0000-0000-0000-0000000d0011; B2=00000000-0000-0000-0000-0000000d0012; T=00000000-0000-0000-0000-0000000d0021
N=(Aarav Vihaan Zoya Kabir Rohan Zarina Farhan Imran Neelam Yashika Dhruv Kiaan Zubin Simran Harpreet Kavin Nisha Pooja Tanvi Navya Saraswati Myra Diya Kavya Rohit Tejas Vedant Arush Lakshmi Oviya Falguni Ganesh Hemant Ishita Jignesh Ketan Lalita Mohini Nikhil Omkar)
$P <<S
insert into auth.users(id,email,email_confirmed_at) values ('$O','own@example.test',now()),('$C','inv@example.test',now()); insert into public.profiles(id,display_name) values ('$O','Fictional Owner'),('$C','Fictional Coach') on conflict do nothing;
insert into public.academies(id,owner_id,name) values ('$A','$O','Fictional House'); insert into public.batches(id,academy_id,name) values ('$B1','$A','Beginners'),('$B2','$A','Weekend batch');
insert into public.academy_staff(id,academy_id,user_id,role,batch_ids,granted_by) values ('$T','$A','$C','coach','{$B1}','$O');
$(for n in "${N[@]}"; do echo "with s as (insert into public.students(id,academy_id,name) values (gen_random_uuid(),'$A','$n') returning id) insert into public.enrolments(academy_id,student_id,batch_id,starts_on) select '$A',id,'$B2','2020-01-01' from s;"; done)
S
ask() { $P -c "set request.jwt.claim.sub='$C'; set role authenticated; select 'told '||coalesce(array_to_string(public.v6_words_to_ask('$B1',null,'$1'),','),'nothing')" 2>&1 | grep -E "told|ERROR"; }
D=$(mktemp -d); for n in "${N[@]}"; do ask "${n}qz ran" > "$D/$n" & done; wait; cat "$D"/* | sed 's/told .*qz$/told a name/' | sort | uniq -c
echo "ten minutes later:"; $P -c "update coach_private.name_questions set asked_at = asked_at - interval '11 minutes'"; for n in "${N[@]}"; do ask "${n}qz ran"; done | sed 's/told .*qz$/told a name/' | sort | uniq -c
echo "names told in all: $($P -c "select count(distinct w) from coach_private.name_questions, unnest(words) w")"
own() { $P -c "set request.jwt.claim.sub='$1'; set role authenticated; select 'ok '||(public.set_staff_role('$T','$2',$3) is not null)" 2>&1 | grep -E "ok|ERROR"; $P -c "select '   now: '||role||' '||batch_ids::text from public.academy_staff where user_id='$C' and revoked_at is null"; }
for x in "$O coach '{}'" "$O coach '{$B1,$B2}'" "$O coach '{$B1,$B1}'" "$O coach '{NULL}'" "$O coach '{$O}'" "$C coach '{$B2}'" "$O coach NULL"; do set -- $x; echo "$2 $3"; own "$1" "$2" "$3"; done
echo "a coach without a class:"; $P -c "set request.jwt.claim.sub='$C'; set role authenticated; select 'students '||count(*) from public.students; select 'batches '||count(*) from public.batches; select 'sessions '||count(*) from public.class_sessions; select 'enrolments '||count(*) from public.enrolments;"; ask "Aaravqz ran"
