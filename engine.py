"""Authoritative event engine. Every mutation is committed atomically before a result is sent."""
from __future__ import annotations
import copy
import itertools
import json
import math
import re
import secrets
import sqlite3
import threading
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

LABELS = [["玫瑰花碎", "山楂碎"], ["红豆", "椰果"],
          ["葡萄干", "爆爆珠"], ["芋圆", "芒果", "哈密瓜", "菠萝"]]
LUCK = ["圣诞好运", "快乐加满", "好事成双", "好运常伴"]
CATALOG_VERSION = "four-fruit-soup-v1"
BADGE_LIMIT = 20
ODDS = 20

class GameError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status

def now():
    return datetime.now(timezone.utc).isoformat()

def initial_state():
    return {"catalogVersion": CATALOG_VERSION, "config": {"groups": [[{"name": name, "stock": 0, "weight": 1, "enabled": True} for name in group] for group in LABELS],
                       "badgeStock": 20, "odds": 20, "paused": True, "limit": 200, "blocked": []},
            "draws": [], "audit": [], "failures": 0, "lockedUntil": 0}

def available_awards(state):
    return max(0, BADGE_LIMIT - sum(bool(d["win"]) for d in state["draws"]))

def audit(state, text):
    state["audit"] = [{"time": now(), "action": text}, *state["audit"]][:300]

def combinations(config):
    eligible = [[i for i, value in enumerate(group) if value["enabled"] and value["stock"] > 0 and value["weight"] > 0] for group in config["groups"]]
    result = []
    for indices in itertools.product(*eligible):
        names = {config["groups"][g][i]["name"] for g, i in enumerate(indices)}
        if any(set(pair.split("|")).issubset(names) for pair in config["blocked"]):
            continue
        weight = math.prod(config["groups"][g][i]["weight"] for g, i in enumerate(indices))
        result.append((indices, weight))
    return result

def pick_draw(config, number, draw_id, rng=None):
    rng = rng or (lambda: secrets.randbelow(2**53) / 2**53)
    choices = combinations(config)
    if not choices:
        raise GameError("一类配料已用完或没有可用搭配，请联系工作人员补货。本次未扣库存。", 409)
    point = rng() * sum(weight for _, weight in choices)
    chosen = choices[-1][0]
    for indices, weight in choices:
        point -= weight
        if point < 0:
            chosen = indices
            break
    win = config["badgeStock"] > 0 and rng() * 100 < config["odds"]
    patterns = [min(4, int(rng() * 5)) for _ in range(5)]
    if win:
        patterns = [patterns[0]] * 5
    elif len(set(patterns)) == 1:
        patterns[4] = (patterns[0] + 1 + min(3, int(rng() * 4))) % 5
    return {"id": draw_id, "number": number, "time": now(),
            "ingredients": [config["groups"][g][i]["name"] for g, i in enumerate(chosen)],
            "luck": LUCK[min(3, int(rng() * len(LUCK)))], "patterns": patterns, "win": bool(win),
            "drinkClaimed": False, "badgeClaimed": False}

def validate_config(raw, state):
    if not isinstance(raw, dict) or not isinstance(raw.get("groups"), list) or len(raw["groups"]) != 4:
        raise GameError("配料类别不完整")
    integer = lambda n, high: type(n) is int and 0 <= n <= high
    groups = []
    for names, group in zip(LABELS, raw["groups"]):
        if not isinstance(group, list) or len(group) != len(names):
            raise GameError("配料数量不匹配")
        row = []
        for name, item in zip(names, group):
            if not isinstance(item, dict) or item.get("name") != name or not integer(item.get("stock"), 100000) or not integer(item.get("weight"), 100) or type(item.get("enabled")) is not bool:
                raise GameError("库存应为0–100000的整数，权重为0–100的整数")
            row.append({key: item[key] for key in ("name", "stock", "weight", "enabled")})
        groups.append(row)
    if not integer(raw.get("badgeStock"), available_awards(state)):
        raise GameError(f"本场累计最多20枚，剩余最多可设置{available_awards(state)}枚")
    if type(raw.get("odds")) not in (int, float) or raw["odds"] != 20:
        raise GameError("中奖概率固定为20%")
    if not integer(raw.get("limit"), 2000) or raw["limit"] < max(1, len(state["draws"])) or type(raw.get("paused")) is not bool:
        raise GameError("杯数应为1–2000，且不能少于已抽杯数")
    blocked = raw.get("blocked")
    if not isinstance(blocked, list) or len(blocked) > 100:
        raise GameError("搭配限制格式不正确")
    all_names = set(sum(LABELS, []))
    for pair in blocked:
        if not isinstance(pair, str) or len(pair.split("|")) != 2 or not set(pair.split("|")).issubset(all_names):
            raise GameError("搭配限制包含未知配料")
    return {"groups": groups, "badgeStock": raw["badgeStock"], "odds": 20, "limit": raw["limit"],
            "paused": raw["paused"], "blocked": list(dict.fromkeys(blocked))}

def migrate_catalog(state):
    """Keep historical receipts/awards; move surviving ingredients by name, never invent stock."""
    if state.get("catalogVersion") == CATALOG_VERSION:
        return False
    config = state["config"]
    aliases = {"玫瑰碎": "玫瑰花碎"}
    old = {aliases.get(value["name"], value["name"]): value
           for group in config["groups"] for value in group}
    groups = []
    for names in LABELS:
        group = []
        for name in names:
            previous = old.get(name, {})
            group.append({"name": name, "stock": previous.get("stock", 0),
                          "weight": previous.get("weight", 1), "enabled": previous.get("enabled", True)})
        groups.append(group)
    config["groups"] = groups
    valid_names = set(sum(LABELS, []))
    blocked = []
    for pair in config.get("blocked", []):
        names = [aliases.get(name, name) for name in pair.split("|")]
        if len(names) == 2 and len(set(names)) == 2 and set(names).issubset(valid_names):
            blocked.append("|".join(names))
    config["blocked"] = list(dict.fromkeys(blocked))
    config["paused"] = True
    config["odds"] = ODDS
    config["badgeStock"] = min(config["badgeStock"], available_awards(state))
    state["catalogVersion"] = CATALOG_VERSION
    audit(state, "更新为圣诞四果汤配料；保留历史记录和奖池，新增配料库存为0，请核对库存后开放活动")
    return True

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
    def __init__(self, store, admin_password="", allow_local=False, rng=None):
        self.store = store
        self.password = admin_password
        self.allow_local = allow_local
        self.rng = rng

    @property
    def formal_enabled(self):
        return self.store.persistent or self.allow_local

    def handle(self, action, data, session):
        try:
            if not isinstance(data, dict):
                raise GameError("请求格式不正确")
            if action == "demo":
                config = initial_state()["config"]
                for group in config["groups"]:
                    for item in group:
                        item["stock"] = 100
                config["odds"] = 100 if data.get("win") is True else ODDS
                return 200, {"draw": pick_draw(config, 1, secrets.token_hex(20), self.rng), "demo": True}
            with self.store.transaction() as (revision, state):
                result, status = self._action(action, data, session, revision, state)
            return status, result
        except GameError as error:
            return error.status, {"error": str(error)}
        except Exception:
            # Do not expose connection URLs, secrets or database diagnostics to a visitor.
            return 503, {"error": "暂时无法连接活动数据，请稍后重试；请勿另开一笔抽取。"}

    def _action(self, action, data, session, revision, state):
        stamp = time.time()
        admin = session.get("admin_until", 0) > stamp
        kiosk = session.get("kiosk_until", 0) > stamp
        config = state["config"]
        if action == "status":
            reason = ""
            if not self.formal_enabled:
                reason = "当前可试玩；正式活动需配置持久数据库，避免重启后库存重置。"
            elif not self.password or len(self.password) < 8:
                reason = "请先配置后台管理密码。"
            elif config["paused"]:
                reason = "活动暂未开放"
            elif len(state["draws"]) >= config["limit"]:
                reason = "本场四果汤已全部抽完"
            elif not combinations(config):
                reason = "一类配料已用完或搭配受限，请联系工作人员补货"
            result = {"setup": False, "admin": admin, "kiosk": kiosk, "ready": not reason, "reason": reason,
                      "count": len(state["draws"]), "limit": config["limit"], "badges": config["badgeStock"],
                      "storagePersistent": self.store.persistent, "formalEnabled": self.formal_enabled}
            if admin:
                result.update(config=copy.deepcopy(config), revision=revision,
                              draws=copy.deepcopy(state["draws"]), audit=copy.deepcopy(state["audit"]))
            return result, 200
        if action in ("setup", "password"):
            raise GameError("请在 Streamlit 的 Secrets 中设置或修改 ADMIN_PASSWORD，至少8位。")
        if action == "login":
            if len(self.password) < 8:
                raise GameError("请先在 Streamlit Secrets 设置 ADMIN_PASSWORD（至少8位）。", 503)
            if state["lockedUntil"] > stamp:
                raise GameError("尝试过于频繁，请一分钟后重试", 429)
            provided = data.get("password", "")
            if not isinstance(provided, str) or len(provided) > 128 or not secrets.compare_digest(provided.encode(), self.password.encode()):
                state["failures"] += 1
                if state["failures"] >= 5:
                    state["lockedUntil"] = stamp + 60
                    state["failures"] = 0
                # Return instead of raising so the rate-limit mutation is committed.
                return {"error": "管理密码不正确"}, 401
            state["failures"] = 0
            state["lockedUntil"] = 0
            session["admin_until"] = stamp + 43200
            return {"ok": True}, 200
        if action == "draw":
            if not (admin or kiosk):
                raise GameError("请由工作人员在后台开启本机抽奖", 403)
            draw_id = data.get("id", "")
            if not isinstance(draw_id, str) or not re.fullmatch(r"[A-Za-z0-9-]{20,80}", draw_id):
                raise GameError("抽奖编号无效")
            previous = next((draw for draw in state["draws"] if draw["id"] == draw_id), None)
            if previous:
                return {"draw": copy.deepcopy(previous)}, 200
            if not self.formal_enabled:
                raise GameError("正式抽取尚未开放：请在 Secrets 配置 DATABASE_URL。", 409)
            if config["paused"]:
                raise GameError("活动已暂停，本次未扣库存", 409)
            if len(state["draws"]) >= min(2000, config["limit"]):
                raise GameError("本场抽取名额已用完", 409)
            config["odds"] = 20
            config["badgeStock"] = min(config["badgeStock"], available_awards(state))
            draw = pick_draw(config, len(state["draws"]) + 1, draw_id, self.rng)
            for group, name in zip(config["groups"], draw["ingredients"]):
                next(value for value in group if value["name"] == name)["stock"] -= 1
            if draw["win"]:
                config["badgeStock"] -= 1
            state["draws"].append(draw)
            return {"draw": copy.deepcopy(draw)}, 200
        if not admin:
            raise GameError("请先登录管理后台", 401)
        if action == "save":
            if data.get("revision") != revision:
                raise GameError("库存已更新，请刷新后台后重新设置，避免覆盖已扣减库存", 409)
            state["config"] = validate_config(data.get("config"), state)
            audit(state, "更新库存、奖池与活动设置")
        elif action == "pause":
            config["paused"] = bool(data.get("paused"))
            audit(state, "暂停活动" if config["paused"] else "开放活动")
        elif action == "kiosk":
            session["kiosk_until"] = stamp + 43200
        elif action == "logout":
            session.pop("admin_until", None)
        elif action == "claim":
            draw = next((value for value in state["draws"] if value["id"] == data.get("id")), None)
            if not draw:
                raise GameError("没有找到记录", 404)
            kind = data.get("kind")
            if kind == "drink":
                draw["drinkClaimed"] = True
            elif kind == "badge" and draw["win"]:
                draw["badgeClaimed"] = True
            else:
                raise GameError("核销项目无效")
            audit(state, f"核销 #{draw['number']:03d} {'饮品' if kind == 'drink' else '徽章'}")
        else:
            raise GameError("不支持的操作")
        return {"ok": True}, 200
