import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from streamlit.testing.v1 import AppTest

class StreamlitTests(unittest.TestCase):
    def test_initial_mount_and_rpc_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            env={"DATA_PATH":str(Path(tmp)/"state.db"),"ADMIN_PASSWORD":"qa-password-2026","ALLOW_LOCAL_STORAGE":"true","DATABASE_URL":""}
            with patch.dict(os.environ,env):
                app=AppTest.from_file(str(Path(__file__).resolve().parents[1]/"streamlit_app.py")).run(timeout=30)
                self.assertFalse(app.exception)
                request={"rpc_id":"status-request-0000000001","action":"status","data":{}}
                app.session_state["clinico_game_ui"]=request
                app.run(timeout=30)
                self.assertFalse(app.exception)
                response=app.session_state["clinico_responses"][request["rpc_id"]]
                self.assertEqual(response["status"],200)
                self.assertEqual(response["data"]["count"],0)
                app.session_state["clinico_game_ui"]={"rpc_id":"demo-request-00000000001","action":"demo","data":{"win":True}}
                app.run(timeout=30)
                self.assertFalse(app.exception)
                response=app.session_state["clinico_responses"]["demo-request-00000000001"]
                self.assertTrue(response["data"]["draw"]["win"])

if __name__=="__main__":unittest.main()
