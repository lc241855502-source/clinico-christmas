import concurrent.futures
import json
import tempfile
import unittest
from pathlib import Path
from engine import CATALOG_VERSION, LABELS, GameService, Store, badge_due, pick_draw

class EngineTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.path=Path(self.tmp.name)/'event.db'
        self.service=GameService(Store(self.path),rng=lambda:0.1, badge_randbelow=lambda n:0)
    def tearDown(self): self.tmp.cleanup()
    def draw(self,i): return self.service.handle('draw',{'id':f'request-number-{i:012d}'})
    def test_exact_menu(self):
        self.assertEqual(LABELS,[['玫瑰花碎','山楂碎'],['红豆','椰果'],['葡萄干','爆爆珠','芋圆'],['芒果','哈密瓜','菠萝']])
    def test_conditional_probability_and_symbols(self):
        miss = {'win': False}
        for losses, remaining in [(0,None),(1,None),(2,3),(3,2),(4,None),(7,None)]:
            for choice in range(remaining or 1):
                def choose(n):
                    self.assertEqual(n,remaining)
                    return choice
                win = badge_due([{'win':True}]+[miss]*losses,choose)
                self.assertEqual(win,losses>=4 or (losses>=2 and choice==0))
                d=pick_draw(1,'test',win=win,rng=lambda:0)
                self.assertEqual(len(set(d['patterns']))==1,win)

    def test_unlimited_badges_and_idempotency(self):
        for i in range(75):
            status,data=self.draw(i)
            self.assertEqual(status,200)
            self.assertEqual(data['draw']['win'],(i+1)%3==0)
            self.assertEqual(data['draw']['menuVersion'],CATALOG_VERSION)
        self.assertEqual(self.draw(74),(status,data))
        status,state=self.service.handle('status',{})
        self.assertEqual((state['count'],state['awarded']),(75,25))
        self.assertEqual(state['badgeInterval'],[3,5])
        self.assertEqual(state['odds'],25)
        self.assertNotIn('cap',state)
        restarted=GameService(Store(self.path))
        self.assertEqual(restarted.handle('status',{})[1]['awarded'],25)

    def test_mixed_gaps_restart_and_retries(self):
        choices=iter([0,1,0,1,1])  # awards at draws 3, 7, 12
        winners=[]
        for i in range(1,13):
            self.service=GameService(Store(self.path),badge_randbelow=lambda n:next(choices))
            status,data=self.draw(i)
            self.assertEqual(status,200)
            self.assertEqual(self.draw(i),(status,data))
            if data['draw']['win']: winners.append(i)
        self.assertEqual(winners,[3,7,12])

    def test_old_streak_resumes(self):
        store=self.service.store
        with store.transaction() as (_,state):
            state['config']={'odds':25}
            state['draws']=[{'id':str(i),'win':i==0} for i in range(9)]
        self.assertTrue(self.draw(10)[1]['draw']['win'])
        self.assertFalse(self.draw(11)[1]['draw']['win'])
        self.assertEqual(self.service.handle('status',{})[1]['count'],11)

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
            self.assertEqual(state['config'],{'odds':25,'badgeInterval':[3,5]})
            self.assertEqual(len(state['draws']),2)
    def test_concurrent_direct_draws(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            results=list(pool.map(self.draw,range(24)))
        self.assertTrue(all(s==200 for s,d in results))
        self.assertEqual(self.service.handle('status',{})[1]['count'],24)
        self.assertEqual(sorted(d['draw']['number'] for _,d in results if d['draw']['win']),list(range(3,25,3)))
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            duplicate=list(pool.map(self.draw,[25]*8))
        self.assertTrue(all(r==duplicate[0] for r in duplicate))
        self.assertEqual(self.service.handle('status',{})[1]['count'],25)
    def test_removed_trial_and_invalid_id(self):
        self.assertEqual(self.service.handle('demo',{})[0],400)
        self.assertEqual(self.service.handle('draw',{'id':'x'})[0],400)

if __name__=='__main__': unittest.main()
