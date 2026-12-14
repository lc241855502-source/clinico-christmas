"""Entry point: streamlit run streamlit_app.py"""
from pathlib import Path
import os
import hashlib
import re

import streamlit as st
import streamlit.components.v1 as components

from engine import GameService, Store

ROOT = Path(__file__).resolve().parent
st.set_page_config(page_title="圣诞四果汤盲盒 · 科林集团", page_icon="🎄", layout="wide", initial_sidebar_state="collapsed")
st.markdown("""<style>
header[data-testid="stHeader"], [data-testid="stToolbar"], footer {display:none!important;}
.block-container {padding:0!important;max-width:100%!important;}
[data-testid="stVerticalBlock"] {gap:0!important;}
[data-testid="stAppViewContainer"] {overflow:hidden;}
[data-testid="stMainBlockContainer"] {padding:0!important;max-width:100%!important;}
[data-testid="stElementContainer"]:has(iframe) {margin:0!important;}
iframe[title="clinico_christmas"] {border:0;display:block;}
</style>""", unsafe_allow_html=True)

def setting(name, default=""):
    try:
        return st.secrets.get(name, os.environ.get(name, default))
    except (FileNotFoundError, st.errors.StreamlitSecretNotFoundError):
        return os.environ.get(name, default)

@st.cache_resource(show_spinner=False)
def make_service(database_url, data_path, event_key, password, allow_local, engine_revision):
    # A code update must not reuse a cached service instance running the old engine.
    return GameService(Store(data_path, database_url, event_key), password, allow_local)

@st.cache_resource(show_spinner=False)
def component_definition():
    return components.declare_component("clinico_christmas", path=str(ROOT / "frontend"))

allow_local = str(setting("ALLOW_LOCAL_STORAGE", False)).lower() in ("true", "1", "yes")
service = make_service(str(setting("DATABASE_URL")), str(setting("DATA_PATH", ROOT / ".runtime/event.sqlite3")),
                       str(setting("EVENT_KEY", "clinico-christmas-2026")), str(setting("ADMIN_PASSWORD")), allow_local,
                       hashlib.sha256((ROOT / "engine.py").read_bytes()).hexdigest())
session = st.session_state.setdefault("clinico_auth", {})
responses = st.session_state.setdefault("clinico_responses", {})
request = st.session_state.get("clinico_game_ui")
response = None
if isinstance(request, dict):
    request_id = request.get("rpc_id", "")
    if isinstance(request_id, str) and re.fullmatch(r"[A-Za-z0-9-]{20,80}", request_id):
        if request_id not in responses:
            status, data = service.handle(request.get("action", "status"), request.get("data", {}), session)
            responses[request_id] = {"id": request_id, "status": status, "data": data}
            while len(responses) > 30:
                del responses[next(iter(responses))]
        response = responses[request_id]

component_definition()(response=response, key="clinico_game_ui", default=None)
