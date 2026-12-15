"""Direct Christmas four-fruit draws: no stock, no trial mode, no badge cap."""
from __future__ import annotations
import json
import re
import secrets
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

LABELS = [["玫瑰花碎", "山楂碎"], ["红豆", "椰果"],
          ["葡萄干", "爆爆珠", "芋圆"], ["芒果", "哈密瓜", "菠萝"]]
LUCK = ["圣诞好运", "快乐加满", "好事成双", "好运常伴"]
CATALOG_VERSION = "four-fruit-direct-v3-unlimited"
MIN_GAP, MAX_GAP = 3, 5
ODDS = 200 // (MIN_GAP + MAX_GAP)  # long-run percentage, not a per-draw probability

def event_config():
    return {"odds": ODDS, "badgeInterval": [MIN_GAP, MAX_GAP]}

def badge_due(draws, randbelow=secrets.randbelow):
    """Choose uniformly among the remaining eligible gaps, under the event lock.

    Conditional chances for draws 3, 4, 5 are 1/3, 1/2, 1.
    Each gap therefore has probability 1/3 and the mean gap is four draws.
    Reading the last four results also handles restarts and the old event history.
    """
    gap = 1
    for previous in reversed(draws[-(MAX_GAP - 1):]):
        if previous.get("win"):
            break
        gap += 1
    if gap < MIN_GAP:
        return False
    if gap >= MAX_GAP:
        return True
    return randbelow(MAX_GAP - gap + 1) == 0


class GameError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status

def now():
    return datetime.now(timezone.utc).isoformat()

def initial_state():
    return {"catalogVersion": CATALOG_VERSION, "config": event_config(), "draws": [], "audit": []}

def migrate_catalog(state):
    if state.get("catalogVersion") == CATALOG_VERSION and state.get("config") == event_config():
        return False
    state["catalogVersion"] = CATALOG_VERSION
    state["config"] = event_config()
    state.setdefault("draws", [])
    state["audit"] = [{"time": now(), "action": "全场每 3～5 次抽取送出一枚徽章，长期平均中奖率 25%，徽章不限量"}, *state.get("audit", [])][:300]
    return True

def pick_draw(number, draw_id, *, win, rng=None):
    rng = rng or (lambda: secrets.randbelow(2**53) / 2**53)
    ingredients = [group[min(len(group)-1, int(rng()*len(group)))] for group in LABELS]
    patterns = [min(4, int(rng()*5)) for _ in range(5)]
    if win:
        patterns = [patterns[0]]*5
    elif len(set(patterns)) == 1:
        patterns[4] = (patterns[0]+1+min(3, int(rng()*4)))%5
    return {"id": draw_id, "number": number, "time": now(), "ingredients": ingredients,
            "luck": LUCK[min(len(LUCK)-1,int(rng()*len(LUCK)))], "patterns": patterns, "win": bool(win),
            "drinkClaimed": False, "badgeClaimed": False, "menuVersion": CATALOG_VERSION}

class Store:
    def __init__(self, path=".runtime/event.sqlite3", database_url="", event_key="christmas2026"):
        self.path, self.database_url, self.event_key = str(path), database_url, event_key
        self.persistent = bool(database_url)
        self._initialized = False
        self._init_lock = threading.Lock()

    def connect(self):
        if self.database_url:
            import psycopg
            return psycopg.connect(self.database_url, connect_timeout=10)
        Path(self.path).parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(self.path, timeout=15)
        connection.execute("PRAGMA busy_timeout=15000")
        return connection

    def initialize(self):
        with self._init_lock:
            if self._initialized:
                return
            with self.connect() as connection:
                connection.execute("CREATE TABLE IF NOT EXISTS clinico_event_state (event_key TEXT PRIMARY KEY, revision BIGINT NOT NULL, payload TEXT NOT NULL)")
                sql = "INSERT INTO clinico_event_state(event_key, revision, payload) VALUES(?, 1, ?) ON CONFLICT(event_key) DO NOTHING"
                if self.database_url:
                    sql = sql.replace("?", "%s")
                connection.execute(sql, (self.event_key, json.dumps(initial_state(), ensure_ascii=False)))
                connection.commit()
            self._initialized = True

    @contextmanager
    def transaction(self):
        self.initialize()
        connection = self.connect()
        try:
            if not self.database_url:
                connection.execute("BEGIN IMMEDIATE")
            placeholder = "%s" if self.database_url else "?"
            sql = f"SELECT revision, payload FROM clinico_event_state WHERE event_key={placeholder}"
            if self.database_url:
                sql += " FOR UPDATE"
            row = connection.execute(sql, (self.event_key,)).fetchone()
            if not row:
                raise RuntimeError("event state missing")
            revision, encoded = row
            state = json.loads(encoded)
            original = json.dumps(state, sort_keys=True, ensure_ascii=False)
            migrated = migrate_catalog(state)
            yield revision + int(migrated), state
            if json.dumps(state, sort_keys=True, ensure_ascii=False) != original:
                sql = f"UPDATE clinico_event_state SET revision={placeholder}, payload={placeholder} WHERE event_key={placeholder}"
                connection.execute(sql, (revision + 1, json.dumps(state, ensure_ascii=False), self.event_key))
            connection.commit()
        except BaseException:
            connection.rollback()
            raise
        finally:
            connection.close()

class GameService:
    def __init__(self, store, rng=None, badge_randbelow=secrets.randbelow):
        self.badge_randbelow = badge_randbelow
        self.store, self.rng = store, rng

    def handle(self, action, data, session=None):
        try:
            if not isinstance(data, dict):
                raise GameError("请求格式不正确")
            if action not in ("status", "draw"):
                raise GameError("页面已更新，请刷新后直接拉霸。")
            with self.store.transaction() as (revision, state):
                if action == "status":
                    result = {"ready": True, "count": len(state["draws"]),
                              "awarded": sum(bool(d.get("win")) for d in state["draws"]), "odds": ODDS,
                              "badgeInterval": [MIN_GAP, MAX_GAP],
                              "labels": LABELS, "menuVersion": CATALOG_VERSION}
                else:
                    draw_id = data.get("id", "")
                    if not isinstance(draw_id, str) or not re.fullmatch(r"[A-Za-z0-9-]{20,80}",draw_id):
                        raise GameError("抽取编号无效")
                    draw = next((d for d in state["draws"] if d["id"] == draw_id),None)
                    if draw is None:
                        win = badge_due(state["draws"], self.badge_randbelow)
                        draw = pick_draw(len(state["draws"])+1, draw_id, win=win, rng=self.rng)
                        state["draws"].append(draw)
                    result = {"draw": draw, "menuVersion": CATALOG_VERSION}
            return 200, result
        except GameError as error:
            return error.status,{"error": str(error)}
        except Exception:
            return 503,{"error":"连接暂时中断，请点击恢复本次结果，避免重复抽取。"}
