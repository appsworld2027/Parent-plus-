"""Lane SXB: the doors of rva_doors.py with the 45 fresh names of sxb_fresh.py, or ("more") with the 62 of svc_fresh.py and every tenth of round19-names.py and round23-names.py. EXPECTED as there: refused or asked at every door, the child's own three sent."""
import sxb_run,runpy,sys,rva_names,sxb_fresh
rva_names.ALL=sxb_fresh.V.ALL+sxb_fresh.older('round19-names.py')[::10]+sxb_fresh.older('round23-names.py')[::10] if 'more' in sys.argv else sxb_fresh.ALL
runpy.run_path(sxb_run.H+'rva_doors.py',run_name='__main__')
