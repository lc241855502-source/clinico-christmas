"""Entry point: streamlit run streamlit_app.py"""
from pathlib import Path
import hashlib
import os
import re
import sys
import types

import streamlit as st
import streamlit.components.v1 as components

ROOT=Path(__file__).resolve().parent
st.set_page_config(page_title="圣诞四果汤盲盒 · 科林集团",page_icon="🎄",layout="wide",initial_sidebar_state="collapsed")
st.markdown('''<style>
header[data-testid="stHeader"],[data-testid="stToolbar"],footer{display:none!important}
.block-container,[data-testid="stMainBlockContainer"]{padding:0!important;max-width:100%!important}
[data-testid="stVerticalBlock"]{gap:0!important}
html,body,[data-testid="stAppViewContainer"],[data-testid="stMain"]{overflow:hidden!important}
[data-testid="stElementContainer"]:has(iframe){margin:0!important}
[data-testid="stElementContainer"] div:has(> iframe){line-height:0!important}
iframe{border:0;display:block!important;vertical-align:top}
</style>''',unsafe_allow_html=True)

def setting(name,default=""):
    try:return st.secrets.get(name,os.environ.get(name,default))
    except (FileNotFoundError,st.errors.StreamlitSecretNotFoundError):return os.environ.get(name,default)

@st.cache_resource(show_spinner=False)
def engine_module(engine_revision):
    # Load from current source rather than a stale `from engine import ...` module object.
    name="clinico_engine_"+engine_revision
    module=types.ModuleType(name)
    module.__file__=str(ROOT/"engine.py")
    sys.modules[name]=module
    exec(compile((ROOT/"engine.py").read_text(),module.__file__,"exec"),module.__dict__)
    return module

@st.cache_resource(show_spinner=False)
def make_service(database_url,data_path,event_key,engine_revision):
    module=engine_module(engine_revision)
    return module.GameService(module.Store(data_path,database_url,event_key))

@st.cache_resource(show_spinner=False)
def component_definition(asset_revision):
    # A new component URL forces iframe/JS/CSS refresh after a GitHub deployment.
    return components.declare_component("clinico_four_fruit_"+asset_revision[:16],path=str(ROOT/"frontend"))

engine_revision=hashlib.sha256((ROOT/"engine.py").read_bytes()).hexdigest()
asset_files=["index.html","app.js","style.css","bridge.js","clinico-brand.png","clinico-logo.png"]
asset_revision=hashlib.sha256(b"".join((ROOT/"frontend"/name).read_bytes() for name in asset_files)).hexdigest()
service=make_service(str(setting("DATABASE_URL")),str(setting("DATA_PATH",ROOT/".runtime/event.sqlite3")),str(setting("EVENT_KEY","clinico-christmas-2026")),engine_revision)
widget_key="clinico_game_ui_"+asset_revision[:16]
st.session_state["clinico_ui_widget_key"]=widget_key
responses=st.session_state.setdefault("clinico_responses_"+engine_revision[:16],{})
request=st.session_state.get(widget_key)
response=None
if isinstance(request,dict):
    request_id=request.get("rpc_id","")
    if isinstance(request_id,str) and re.fullmatch(r"[A-Za-z0-9-]{20,80}",request_id):
        if request_id not in responses:
            status,data=service.handle(request.get("action","status"),request.get("data",{}))
            responses[request_id]={"id":request_id,"status":status,"data":data}
            while len(responses)>30:del responses[next(iter(responses))]
        response=responses[request_id]
st.session_state["clinico_latest_response"]=response
component_definition(asset_revision)(response=response,key=widget_key,default=None)
