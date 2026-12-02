"""Regression gates for the test-pack generator; run with python -m unittest discover -s scripts/tests."""
import importlib.util
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('test_pack', Path(__file__).parents[1]/'build-test-pack.py')
pack = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pack)

class Preservation(unittest.TestCase):
    def test_existing_evidence_and_manual_not_run_rows_are_immutable(self):
        old = [dict(test_id='a-X-001', steps='edited', status='NOT RUN'),
               dict(test_id='a-X-002', steps='tested', status='PASS', evidence='sentinel')]
        new = [dict(test_id='', steps='generated', status='NOT RUN'),
               dict(test_id='', steps='tested', status='NOT RUN')]
        merged = pack.merge_rows(old,new,'test_id','a-X-',3,('steps',))
        self.assertEqual(merged[:2],old)
        self.assertEqual(merged[2]['test_id'],'a-X-003')
        self.assertEqual(pack.merge_rows(merged,new,'test_id','a-X-',3,('steps',)),merged)

    def test_manual_data_and_legacy_ids_survive(self):
        old = [dict(data_id='legacy-D-01', input_value='manual'),
               dict(data_id='a-D-50', input_value='edited')]
        generated = [dict(data_id='a-D-01', input_value='new')]
        merged = pack.merge_rows(old,generated,'data_id','a-D-',2,('input_value',))
        self.assertEqual(merged[:2],old)
        self.assertEqual(merged[2]['data_id'],'a-D-51')
        self.assertEqual(pack.merge_rows(merged,generated,'data_id','a-D-',2,('input_value',)),merged)

    def test_unknown_feature_fails_before_any_write(self):
        cwd = os.getcwd()
        with tempfile.TemporaryDirectory() as d:
            try:
                os.chdir(d)
                p = Path('docs/product/unknown/SCENARIOS.csv')
                p.parent.mkdir(parents=True)
                p.write_text('sentinel')
                with patch.object(pack,'writecsv') as write:
                    with self.assertRaisesRegex(ValueError,'not in catalogue'):
                        pack.build()
                    write.assert_not_called()
                self.assertEqual(p.read_text(),'sentinel')
            finally:
                os.chdir(cwd)

    def test_full_build_preserves_rows_and_workbook_evidence(self):
        import openpyxl
        cwd = os.getcwd()
        with tempfile.TemporaryDirectory() as d:
            try:
                os.chdir(d)
                feature = next(f for f in pack.FEATURES if f['slug']=='core-roster').copy()
                folder = Path('docs/product/core-roster')
                folder.mkdir(parents=True)
                scenario = dict.fromkeys(pack.COLS,'')
                scenario.update(test_id='core-roster-X-001',steps='manual sentinel',status='PASS',evidence='recorded evidence')
                datum = dict.fromkeys(pack.DCOLS,'')
                datum.update(data_id='core-roster-D-01',input_value='manual data sentinel')
                pack.writecsv(folder/'SCENARIOS.csv',pack.COLS,[scenario])
                pack.writecsv(folder/'TEST_DATA.csv',pack.DCOLS,[datum])
                Path('testing/test-pack').mkdir(parents=True)
                Path('testing/test-pack/README.md').write_text('# Test pack')
                Path('testing/qa-scenarios.csv').write_text('scenario,expected\nlegacy,legacy\n')
                with patch.object(pack,'FEATURES',[feature]):
                    pack.build()
                    first = [(folder/name).read_bytes() for name in ('SCENARIOS.csv','TEST_DATA.csv')]
                    master = pack.readcsv('testing/test-pack/scenarios.csv',pack.MC,'test_id')
                    master[0].update(tester_status='FAIL',tester_evidence='fresh sentinel')
                    pack.writecsv('testing/test-pack/scenarios.csv',pack.MC,master)
                    pack.build()
                    self.assertEqual(first,[(folder/name).read_bytes() for name in ('SCENARIOS.csv','TEST_DATA.csv')])
                self.assertEqual(pack.readcsv(folder/'SCENARIOS.csv',pack.COLS,'test_id')[0],scenario)
                self.assertEqual(pack.readcsv(folder/'TEST_DATA.csv',pack.DCOLS,'data_id')[0],datum)
                with open('testing/test-pack/scenarios.csv',newline='') as fh:
                    import csv
                    row = next(csv.DictReader(fh))
                self.assertEqual(row['prior_recorded_status'],'PASS')
                self.assertEqual(row['prior_evidence'],'recorded evidence')
                self.assertEqual(row['tester_status'],'FAIL')
                self.assertEqual(row['tester_evidence'],'fresh sentinel')
                wb = openpyxl.load_workbook('testing/test-pack/Coach_Plus_Test_Pack.xlsx')
                self.assertEqual(wb['Scenarios']['A2'].value,scenario['test_id'])
                wb.close()
            finally:
                os.chdir(cwd)

    def test_duplicate_ids_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p = str(Path(d)/'duplicate.csv')
            pack.writecsv(p,['id'],[{'id':'duplicate'},{'id':'duplicate'}])
            with self.assertRaisesRegex(ValueError,'duplicate'):
                pack.readcsv(p,['id'],'id')

    def test_fixture_generation_not_capped(self):
        feature = next(f for f in pack.FEATURES if f['slug']=='provider-listing-publish')
        self.assertGreater(len(pack.test_data(feature)),50)

if __name__ == '__main__':
    unittest.main()
