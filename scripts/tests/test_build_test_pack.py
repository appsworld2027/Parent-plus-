"""Preserve the current source-driven QA inventory without promoting historical evidence."""
import csv
import importlib.util
from pathlib import Path
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location('test_pack', Path(__file__).parents[1] / 'build-test-pack.py')
PACK = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PACK)


class TestPackPreservation(unittest.TestCase):
    def test_duplicates_and_missing_ids_fail_closed(self):
        for ids in (['same', 'same'], ['']):
            with self.subTest(ids=ids), self.assertRaisesRegex(ValueError, 'Missing or duplicate test_id'):
                PACK.unique([{'test_id': k} for k in ids], 'test_id')

    def test_master_with_current_evidence_must_be_archived_before_rebuild(self):
        original = dict(test_id='sample-1', tester_status='PASS', actual_result='result', tester_evidence='receipt')
        with self.assertRaisesRegex(ValueError, 'Archive dated tester results'):
            PACK.build_rows([original])
        self.assertEqual(original['tester_evidence'], 'receipt')

    def test_source_and_prior_evidence_survive_an_idempotent_rebuild(self):
        with tempfile.TemporaryDirectory() as root:
            feature = Path(root) / 'docs' / 'product' / 'sample'
            feature.mkdir(parents=True)
            scenario = dict(test_id='sample-1', feature_hierarchy='Coach > Roster', test_type='Functional',
                            preconditions='[P0]', steps='manual editorial steps', input='synthetic input',
                            expected_result='the expected outcome', status='PASS', evidence='historical receipt',
                            actual_result='prior result')
            fixture = dict(data_id='sample-f1', feature='sample', input_value='fictional fixture')
            for name, row in [('SCENARIOS.csv', scenario), ('TEST_DATA.csv', fixture)]:
                with (feature / name).open('w', newline='') as handle:
                    writer = csv.DictWriter(handle, fieldnames=list(row))
                    writer.writeheader()
                    writer.writerow(row)
            paths = [feature / 'SCENARIOS.csv', feature / 'TEST_DATA.csv']
            before = [item.read_bytes() for item in paths]
            rows, data, history, features = PACK.build_rows([], feature.parent)
            self.assertEqual(PACK.build_rows(rows, feature.parent), (rows, data, history, features))
            self.assertEqual([item.read_bytes() for item in paths], before)
            self.assertEqual(rows[0]['steps'], 'manual editorial steps')
            self.assertEqual(rows[0]['prior_recorded_status'], 'PASS')
            self.assertEqual(rows[0]['prior_evidence'], 'historical receipt')
            self.assertEqual(rows[0]['tester_status'], 'NOT RUN')
            self.assertEqual(rows[0]['tester_evidence'], '')
            self.assertEqual(data, [fixture])
            lost = dict(rows[0], test_id='not-in-source')
            with self.assertRaisesRegex(ValueError, 'Would lose prior canonical IDs'):
                PACK.build_rows(rows + [lost], feature.parent)


def test_every_feature_with_scenarios_has_test_data():
    """Q1 QA-DEF-001: build-test-pack.py fails when a feature lacks TEST_DATA.csv."""
    from pathlib import Path
    product = Path(__file__).resolve().parents[2] / 'docs/product'
    missing = [p.parent.name for p in product.glob('*/SCENARIOS.csv') if not (p.parent / 'TEST_DATA.csv').exists()]
    assert missing == [], f'features without TEST_DATA.csv: {missing}'


def test_quality_remark_columns_are_separate_from_status():
    """Founder 5 Dec 20:49: expert remarks sit in their own sortable columns and never change tester_status."""
    import importlib.util
    from pathlib import Path
    spec = importlib.util.spec_from_file_location('pack', Path(__file__).resolve().parents[1] / 'build-test-pack.py')
    pack = importlib.util.module_from_spec(spec); spec.loader.exec_module(pack)
    remark_cols = ['remark_category', 'remark', 'suggestion', 'impact', 'effort', 'remark_evidence', 'remark_by']
    assert pack.MC[-len(remark_cols):] == remark_cols
    assert pack.MC.index('tester_status') < pack.MC.index('remark_category')
    assert pack.REMARK_CATEGORIES == ['Usability and flow', 'Visual and prototype parity', 'Content and wording',
                                      'Accessibility', 'Performance and reliability', 'Trust, privacy and safety']
    assert pack.IMPACT == ['High', 'Medium', 'Low'] and pack.EFFORT == ['Small', 'Medium', 'Large']


def test_rebuild_refuses_to_discard_unarchived_remarks():
    import importlib.util
    from pathlib import Path
    import pytest
    spec = importlib.util.spec_from_file_location('pack', Path(__file__).resolve().parents[1] / 'build-test-pack.py')
    pack = importlib.util.module_from_spec(spec); spec.loader.exec_module(pack)
    row = dict(test_id='x-1', tester_status='NOT RUN', actual_result='', tester_evidence='', remark='Eye icon inside the field')
    with pytest.raises(ValueError, match='Archive dated tester results'):
        pack.build_rows([row])
