import concurrent.futures
import copy
import secrets
import tempfile
import unittest
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import GameService, Store, available_awards, combinations, initial_state, pick_draw

class GameTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.store = Store(Path(self.tmp.name) / "state.db")
        self.service = GameService(self.store, "qa-password-2026", allow_local=True, rng=lambda: 0)
        self.session = {}
        self.assertEqual(self.call("login", {"password": "qa-password-2026"})[0], 200)
        status = self.call("status")[1]
        self.config = status["config"]
        for group in self.config["groups"]:
            for value in group:
                value["stock"] = 1000
        self.config["paused"] = False
        self.config["limit"] = 2000
        self.assertEqual(self.call("save", {"config": self.config, "revision": status["revision"]})[0], 200)
    def tearDown(self):
        self.tmp.cleanup()
    def call(self, action, data=None, session=None):
        return self.service.handle(action, data or {}, self.session if session is None else session)
    def test_duplicates_and_concurrent_cap(self):
        draw_id = secrets.token_hex(20)
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            values = list(pool.map(lambda _: self.call("draw", {"id": draw_id}), range(8)))
        self.assertTrue(all(status == 200 and body["draw"]["number"] == 1 for status, body in values))
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            values = list(pool.map(lambda _: self.call("draw", {"id": secrets.token_hex(20)}), range(49)))
        status = self.call("status")[1]
        self.assertEqual(status["count"], 50)
        self.assertEqual(sum(d["win"] for d in status["draws"]), 20)
        self.assertEqual(status["badges"], 0)
        self.assertEqual(sum(v["stock"] for v in status["config"]["groups"][0]), 1950)
        self.assertTrue(all(status == 200 for status, _ in values))
        self.assertTrue(all(len(set(d["patterns"])) > 1 for d in status["draws"][20:]))
        config = status["config"]
        config["badgeStock"] = 1
        self.assertEqual(self.call("save", {"config": config, "revision": status["revision"]})[0], 400)
    def test_exhausted_raisins_keeps_popping_boba(self):
        status = self.call("status")[1]
        config = status["config"]
        config["groups"][2][0]["stock"] = 10
        self.call("save", {"config": config, "revision": status["revision"]})
        drinks = [self.call("draw", {"id": secrets.token_hex(20)})[1]["draw"] for _ in range(11)]
        self.assertTrue(all(d["ingredients"][2] == "葡萄干" for d in drinks[:10]))
        self.assertEqual(drinks[10]["ingredients"][2], "爆爆珠")
    def test_demo_and_claim_do_not_double_debit(self):
        before = self.call("status")[1]
        self.assertTrue(self.call("demo", {"win": True}, {})[1]["draw"]["win"])
        self.assertEqual(before["config"], self.call("status")[1]["config"])
        draw = self.call("draw", {"id": secrets.token_hex(20)})[1]["draw"]
        for _ in range(2):
            self.assertEqual(self.call("claim", {"id": draw["id"], "kind": "badge"})[0], 200)
        self.assertEqual(self.call("status")[1]["badges"], 19)
    def test_normal_demo_has_twenty_percent_odds_and_no_debit(self):
        before = self.call("status")[1]
        for payload in ({}, {"win": False}):
            self.service.rng = lambda: .199999
            status, response = self.call("demo", payload, {})
            self.assertEqual(status, 200)
            self.assertTrue(response["draw"]["win"])
            self.assertEqual(len(set(response["draw"]["patterns"])), 1)
            self.service.rng = lambda: .2
            status, response = self.call("demo", payload, {})
            self.assertEqual(status, 200)
            self.assertFalse(response["draw"]["win"])
            self.assertGreater(len(set(response["draw"]["patterns"])), 1)
        self.service.rng = lambda: .9999
        self.assertTrue(self.call("demo", {"win": True}, {})[1]["draw"]["win"])
        after = self.call("status")[1]
        self.assertEqual(before["config"], after["config"])
        self.assertEqual(before["draws"], after["draws"])
        self.assertEqual(before["revision"], after["revision"])

    def test_authorization_and_stale_save(self):
        self.assertEqual(self.call("save", {"config": self.config, "revision": 0}, {})[0], 401)
        status = self.call("status")[1]
        self.call("draw", {"id": secrets.token_hex(20)})
        self.assertEqual(self.call("save", {"config": status["config"], "revision": status["revision"]})[0], 409)
        self.call("kiosk")
        self.call("logout")
        snapshot = self.call("status")[1]
        self.assertFalse(snapshot["admin"])
        self.assertTrue(snapshot["kiosk"])
        self.assertNotIn("config", snapshot)
        self.assertEqual(self.call("pause", {"paused": True})[0], 401)
    def test_restart_remembers_stock_and_awards(self):
        self.call("draw", {"id": secrets.token_hex(20)})
        service = GameService(Store(self.store.path), "qa-password-2026", True)
        snapshot = service.handle("status", {}, self.session)[1]
        self.assertEqual(snapshot["count"], 1)
        self.assertEqual(snapshot["badges"], 19)
    def test_twenty_percent_boundary(self):
        config = self.config
        self.assertTrue(pick_draw(config, 1, "x", lambda: .199999)["win"])
        self.assertFalse(pick_draw(config, 1, "x", lambda: .2)["win"])
    def test_cloud_without_durable_storage_fails_closed(self):
        self.service.allow_local = False
        self.assertFalse(self.call("status")[1]["ready"])
        self.assertEqual(self.call("draw", {"id": secrets.token_hex(20)})[0], 409)
        self.assertEqual(self.call("demo")[0], 200)
    def test_no_password_no_takeover(self):
        self.service.password = ""
        self.assertEqual(self.call("setup", {"password": "attacker-password"}, {})[0], 400)
        self.assertEqual(self.call("login", {"password": "attacker-password"}, {})[0], 503)
    def test_bans_and_validation(self):
        config = copy.deepcopy(self.config)
        config["blocked"] = ["玫瑰花碎|芒果"]
        self.assertFalse(any(combo[0] == 0 and combo[3] == 1 for combo, _ in combinations(config)))
        status = self.call("status")[1]
        config["groups"][0][0]["stock"] = -1
        self.assertEqual(self.call("save", {"config": config, "revision": status["revision"]})[0], 400)
    def test_legacy_menu_migrates_without_refilling_badges_or_losing_receipts(self):
        legacy_groups = [["气泡水", "矿泉水", "牛奶"], ["珍珠", "椰果", "红豆"],
                         ["薄荷糖浆", "草莓糖浆", "香草糖浆", "太妃糖浆"], ["玫瑰碎", "可可粉"]]
        with self.store.transaction() as (_, state):
            state.pop("catalogVersion", None)
            state["config"]["groups"] = [[{"name": name, "stock": 17, "weight": 2, "enabled": True} for name in row] for row in legacy_groups]
            state["config"]["paused"] = False
            state["config"]["badgeStock"] = 13
            state["config"]["blocked"] = ["玫瑰碎|红豆", "牛奶|草莓糖浆"]
            state["draws"] = [{"id": f"legacy-receipt-{i:020d}", "number": i+1, "win": True,
                               "ingredients": ["牛奶", "红豆", "香草糖浆", "可可粉"],
                               "drinkClaimed": i == 0, "badgeClaimed": False} for i in range(5)]
        before_revision = self.store.connect().execute("SELECT revision FROM clinico_event_state").fetchone()[0]
        snapshot = self.call("status")[1]
        self.assertEqual(snapshot["revision"], before_revision + 1)
        self.assertEqual(len(snapshot["draws"]), 5)
        self.assertTrue(snapshot["draws"][0]["drinkClaimed"])
        self.assertEqual(snapshot["badges"], 13)
        self.assertTrue(snapshot["config"]["paused"])
        self.assertEqual([[v["name"] for v in row] for row in snapshot["config"]["groups"]],
                         [["玫瑰花碎", "山楂碎"], ["红豆", "椰果"], ["葡萄干", "爆爆珠"], ["芋圆", "芒果", "哈密瓜", "菠萝"]])
        self.assertEqual(snapshot["config"]["groups"][0][0]["stock"], 17)
        self.assertEqual(snapshot["config"]["groups"][1][0]["stock"], 17)
        self.assertEqual(snapshot["config"]["groups"][2][0]["stock"], 0)
        self.assertEqual(snapshot["config"]["blocked"], ["玫瑰花碎|红豆"])
        again = self.call("status")[1]
        self.assertEqual(again["revision"], snapshot["revision"])
        self.assertEqual(again["badges"], 13)
        self.assertEqual(self.call("save", {"config": again["config"], "revision": again["revision"]})[0], 200)

    def test_four_fruit_menu_has_exactly_32_recipes(self):
        values = combinations(self.config)
        self.assertEqual(len(values), 32)
        result = self.call("demo", {}, {})[1]["draw"]
        self.assertEqual(result["ingredients"], ["玫瑰花碎", "红豆", "葡萄干", "芋圆"])

    def test_login_rate_limit_is_committed(self):
        for _ in range(5):
            self.assertEqual(self.call("login", {"password": "bad"}, {})[0], 401)
        self.assertEqual(self.call("login", {"password": "qa-password-2026"}, {})[0], 429)

if __name__ == "__main__":
    unittest.main()
