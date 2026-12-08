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
        self.assertEqual(sum(v["stock"] for v in status["config"]["groups"][0]), 2950)
        self.assertTrue(all(status == 200 for status, _ in values))
        self.assertTrue(all(len(set(d["patterns"])) > 1 for d in status["draws"][20:]))
        config = status["config"]
        config["badgeStock"] = 1
        self.assertEqual(self.call("save", {"config": config, "revision": status["revision"]})[0], 400)
    def test_exhausted_strawberry_keeps_other_syrups(self):
        status = self.call("status")[1]
        config = status["config"]
        config["groups"][2][0]["stock"] = 0
        config["groups"][2][1]["stock"] = 10
        self.call("save", {"config": config, "revision": status["revision"]})
        drinks = [self.call("draw", {"id": secrets.token_hex(20)})[1]["draw"] for _ in range(11)]
        self.assertTrue(all(d["ingredients"][2] == "草莓糖浆" for d in drinks[:10]))
        self.assertEqual(drinks[10]["ingredients"][2], "香草糖浆")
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
        config["blocked"] = ["牛奶|草莓糖浆"]
        self.assertFalse(any(combo[0] == 2 and combo[2] == 1 for combo, _ in combinations(config)))
        status = self.call("status")[1]
        config["groups"][0][0]["stock"] = -1
        self.assertEqual(self.call("save", {"config": config, "revision": status["revision"]})[0], 400)
    def test_login_rate_limit_is_committed(self):
        for _ in range(5):
            self.assertEqual(self.call("login", {"password": "bad"}, {})[0], 401)
        self.assertEqual(self.call("login", {"password": "qa-password-2026"}, {})[0], 429)

if __name__ == "__main__":
    unittest.main()
