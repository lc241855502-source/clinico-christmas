import os
import tempfile
import types
import unittest
from pathlib import Path
from unittest.mock import patch
from streamlit.testing.v1 import AppTest

class StreamlitTests(unittest.TestCase):
    def test_current_engine_and_direct_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            env={'DATA_PATH':str(Path(tmp)/'state.db'),'DATABASE_URL':''}
            stale=types.ModuleType('engine')
            stale.LABELS=[['气泡水']]
            with patch.dict(os.environ,env),patch.dict('sys.modules',{'engine':stale}):
                app=AppTest.from_file(str(Path(__file__).resolve().parents[1]/'streamlit_app.py')).run(timeout=30)
                self.assertFalse(app.exception)
                key=app.session_state['clinico_ui_widget_key']
                self.assertTrue(key.startswith('clinico_game_ui_'))
                for action,data in [('status',{}),('draw',{'id':'direct-request-000000000001'})]:
                    app.session_state[key]={'rpc_id':action+'-request-000000000001','action':action,'data':data}
                    app.run(timeout=30)
                    self.assertFalse(app.exception)
                    response=app.session_state['clinico_latest_response']
                    self.assertEqual(response['status'],200)
                    self.assertEqual(response['data']['menuVersion'],'four-fruit-direct-v3-unlimited')
                    if action=='draw':self.assertIn(response['data']['draw']['ingredients'][0],['玫瑰花碎','山楂碎'])

if __name__=='__main__':unittest.main()
