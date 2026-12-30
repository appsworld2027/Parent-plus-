-- P436: speed with 200 and 500 children (fictional names). Run on the base and on the new database.
\set ON_ERROR_STOP 1
begin;
create temp table names as select i, (array['Rehan','Aarav','Vihaan','Diya','Ishaan','Meera','Kabir','Anaya','Rohan','Neel','Sara','Dev','Tara','Priya','Arjun','Zoya','Veer','Jeet','Noor','Heena'])[1+i%20]||(array['','a','u','esh','ika'])[1+(i/20)%5]||' '||(array['Khan','Shah','Rao','Patel','Das','Sen','Bose','Nair','Iyer','Mehta'])[1+(i/7)%10] n from generate_series(1,500) i;
create temp table txt as select 'short 70' k, 'Today we danced and Mira kept the beat very nicely, well done to her.' s union all select 'long 1000', left(repeat('Today we danced with scarves and Mira kept a steady beat. She listened, tried twice and smiled. ',30),1000) union all select 'long 2000', left(repeat('Today we danced with scarves and Mira kept a steady beat. She listened, tried twice and smiled. ',30),2000)
 union all select 'varied 10000', (select left(string_agg(chr(97+i%26)||chr(97+(i*7)%26)||'ee'||chr(97+(i*11)%26)||'aan',' ' order by i),10000) from generate_series(1,1600) i);
create function pg_temp.ms(kids int, s text) returns numeric language plpgsql as $$ declare a timestamptz; best numeric := 1e9; o text[]; begin select array_agg(n) into o from names where i<=kids; for k in 1..3 loop a:=clock_timestamp(); perform * from coach_private.name_check(s,o,array['Mira Shah']); best:=least(best,extract(epoch from clock_timestamp()-a)*1000); exit when best>4000; end loop; return round(best); end $$;
select kids, k, pg_temp.ms(kids,s)||' ms' from txt, (values (200),(500)) v(kids) order by 1,2;
rollback;
