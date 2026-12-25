"""Lane SVC: the doors of rva_doors.py with the 62 fresh names of svc_fresh.py. EXPECTED as there: refused or asked at every door, the child's own three sent."""
import svc_run,runpy,rva_names,svc_fresh
rva_names.ALL=svc_fresh.ALL
runpy.run_path(svc_run.H+'rva_doors.py',run_name='__main__')
