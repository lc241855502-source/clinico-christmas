import concurrent.futures
import tempfile
import unittest
from pathlib import Path

from engine import CATALOG_VERSION, LABELS, GameService, Store, pick_draw, public_draw


class EngineTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / 'event.db'
        self.service = GameService(Store(self.path), rng=lambda: 0, randbelow=lambda n: 0)

    def request(self, number, action='draw', **data):
        return self.service.handle(action, {'id': f'request-number-{number:012d}', **data})

    def choose(self, number, choice):
        return self.request(number, 'choose', choice=choice)

    def status(self):
        status, data = self.service.handle('status', {})
        self.assertEqual(status, 200)
        return data['count'], data['awarded']

    def test_exact_menu(self):
        self.assertEqual(LABELS, [['玫瑰花碎','山楂碎'], ['红豆','椰果'],
                                  ['葡萄干','爆爆珠','芋圆'], ['芒果','哈密瓜','菠萝']])

    def test_trigger_boundary_and_symbols(self):
        triggered = 0
        for value in range(100):
            rolls = iter([value, 3, 4])
            draw = pick_draw(1, 'test', rng=lambda: 0, randbelow=lambda n: next(rolls))
            self.assertEqual(draw['round'] is not None, value < 30)
            self.assertEqual(len(set(draw['patterns'])) == 1, value < 30)
            self.assertFalse(draw['win'])
            if draw['round']:
                triggered += 1
                self.assertEqual(public_draw(draw)['round'], {'kind': 3})
                self.assertEqual(draw['round']['blank'], 4)
        self.assertEqual(triggered, 30)

    def test_all_games_and_choices(self):
        number = 0
        for kind in range(4):
            for blank in range(5):
                winners = 0
                for choice in range(5):
                    number += 1
                    rolls = iter([29, kind, blank])
                    self.service.randbelow = lambda n: next(rolls)
                    status, outcome = self.request(number)
                    self.assertEqual(status, 200)
                    self.assertEqual(outcome['draw']['round'], {'kind': kind})
                    self.assertFalse(outcome['draw']['win'])
                    status, result = self.choose(number, choice)
                    self.assertEqual(status, 200)
                    self.assertEqual(result['draw']['win'], choice != blank)
                    self.assertEqual(result['draw']['round']['choice'], choice)
                    self.assertEqual(result['draw']['round']['blank'], blank)
                    winners += result['draw']['win']
                self.assertEqual(winners, 4)
        self.assertEqual(self.status(), (100, 80))

    def test_first_choice_survives_restart_and_retries(self):
        before = self.request(1)
        self.assertEqual(self.request(1), before)
        self.assertEqual(self.status(), (1, 0))
        self.service = GameService(Store(self.path))
        first = self.choose(1, 0)
        self.assertFalse(first[1]['draw']['win'])
        self.assertEqual(self.choose(1, 4), first)
        self.assertEqual(self.request(1), first)
        self.assertEqual(self.status(), (1, 0))

    def test_concurrent_draw_and_choice_are_idempotent(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            draws = list(pool.map(self.request, [1]*8))
            results = list(pool.map(lambda i: self.choose(1, i), [1, 2, 3, 4]*3))
        self.assertTrue(all(r == draws[0] for r in draws))
        self.assertTrue(all(r == results[0] for r in results))
        self.assertEqual(self.status(), (1, 1))
        self.service = GameService(Store(self.path))
        self.assertEqual(self.choose(1, 0), results[0])

    def test_no_invalid_awards(self):
        self.assertEqual(self.service.handle('demo', {})[0], 400)
        self.assertEqual(self.service.handle('draw', {'id': 'x'})[0], 400)
        self.assertEqual(self.choose(1, 1)[0], 404)
        self.request(1, win=True, blank=3)
        for bad in (-1, 5, 2.3, True, '2', None):
            self.assertEqual(self.choose(1, bad)[0], 400)
        self.service.randbelow = lambda n: n-1
        self.assertIsNone(self.request(2)[1]['draw']['round'])
        self.assertEqual(self.choose(2, 1)[0], 404)
        self.assertEqual(self.status(), (2, 0))

    def test_old_event_migration_preserves_awards(self):
        with self.service.store.transaction() as (_, state):
            state.update(catalogVersion='four-fruit-direct-v3-unlimited',
                         config={'odds': 25, 'badgeInterval': [3, 5]},
                         draws=[{'id': 'old', 'win': True}])
        self.assertEqual(self.status(), (1, 1))
        data = self.request(2)[1]['draw']
        self.assertEqual(data['menuVersion'], CATALOG_VERSION)
        self.assertEqual(data['number'], 2)
        self.assertEqual(self.status(), (2, 1))


if __name__ == '__main__':
    unittest.main()
