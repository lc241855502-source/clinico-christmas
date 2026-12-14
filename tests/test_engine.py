import concurrent.futures
import json
import tempfile
import unittest
from pathlib import Path
from engine import CATALOG_VERSION, LABELS, GameService, Store, pick_draw

class EngineTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.path=Path(self.tmp.name)/'event.db'
        self.service=GameService(Store(self.path),rng=lambda:0.1)
    def tearDown(self): self.tmp.cleanup()
    def draw(self,i): return self.service.handle('draw',{'id':f'request-number-{i:012d}'})
    def test_exact_menu(self):
        self.assertEqual(LABELS,[['玫瑰花碎','山楂碎'],['红豆','椰果'],['葡萄干','爆爆珠','芋圆'],['芒果','哈密瓜','菠萝']])
    def test_probability_boundary_and_symbols(self):
        for probability,win in [(0.249999,True),(0.25,False),(0.99,False)]:
            values=iter([0,0,0,0,probability]+[0]*10)
            d=pick_draw(1,'test',lambda:next(values))
            self.assertEqual(d['win'],win)
            self.assertEqual(len(set(d['patterns']))==1,win)
    def test_unlimited_badges_and_idempotency(self):
        for i in range(60):
            status,data=self.draw(i)
            self.assertEqual(status,200)
            self.assertTrue(data['draw']['win'])
            self.assertEqual(data['draw']['menuVersion'],CATALOG_VERSION)
        self.draw(59)
        status,state=self.service.handle('status',{})
        self.assertEqual((state['count'],state['awarded']),(60,60))
        self.assertNotIn('cap',state)
        restarted=GameService(Store(self.path))
        self.assertEqual(restarted.handle('status',{})[1]['awarded'],60)
    def test_legacy_state_migration(self):
        store=self.service.store
        store.initialize()
        old={'config':{'stock':[[0]],'cap':20,'paused':True},'draws':[{'id':'old','win':True,'ingredients':['气泡水']}],'catalogVersion':'old'}
        with store.connect() as c:
            c.execute('UPDATE clinico_event_state SET payload=?',(json.dumps(old),))
            c.commit()
        status,data=self.draw(1)
        self.assertEqual(status,200)
        self.assertEqual(data['draw']['ingredients'][0],'玫瑰花碎')
        with store.transaction() as (_,state):
            self.assertEqual(state['config'],{'odds':25})
            self.assertEqual(len(state['draws']),2)
    def test_concurrent_direct_draws(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            results=list(pool.map(self.draw,range(24)))
        self.assertTrue(all(s==200 for s,d in results))
        self.assertEqual(self.service.handle('status',{})[1]['count'],24)
    def test_removed_trial_and_invalid_id(self):
        self.assertEqual(self.service.handle('demo',{})[0],400)
        self.assertEqual(self.service.handle('draw',{'id':'x'})[0],400)

if __name__=='__main__': unittest.main()
