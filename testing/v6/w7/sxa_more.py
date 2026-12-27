"""Lane SXA: an enquiry from a parent for the owner of sxa_seed.py. Local only."""
import json
from rtj_kit import *
m=json.load(open('/tmp/w7/sxa/main.json'))
class W(V):
    def __init__(s,email): super().__init__(email,False)
O=W(m['owner']); print(O.email, O.id); draft(O); print(TXT(publish(O))[:120])
sql(f"insert into visitor_requests(coach_user_id,child_name,parent_first_name,guardian_phone,note,child_age) values((select id from auth.users where email='{m['owner']}'),'Aarav','Priya','9000000001','Is there a trial class?',7)")
print(sql(f"select parent_first_name,status from visitor_requests where coach_user_id=(select id from auth.users where email='{m['owner']}')"))
