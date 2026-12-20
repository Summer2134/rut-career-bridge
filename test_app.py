import io
import tempfile
import unittest
from unittest.mock import patch
import app as bridge


def api(c, url, **data):
    return c.post("/api/" + url, data=data, headers={"X-Bridge": "1"})


class TestBridge(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        bridge.app.config.update(TESTING=True, DATABASE=tmp.name + "/test.db")
        with bridge.app.app_context():
            bridge.init_db()
        self.guest = bridge.app.test_client()
        self.cli = bridge.app.test_cli_runner()

    def approve(self, table, num):
        r = self.cli.invoke(args=["decide", table, str(num), "approved"])
        self.assertEqual(r.exit_code, 0, r.output)
        self.assertIn("1", r.output)

    def register(self, role, approve=True):
        c = bridge.app.test_client()
        r = api(
            c,
            "register",
            role=role,
            name=role,
            info="РУТ",
            consent="on",
            login=role,
            password="Test-password",
        )
        self.assertEqual(r.json["me"]["status"], "pending")
        if approve:
            self.approve("users", r.json["me"]["id"])
        return c

    def test_auth(self):
        self.assertIn(b"app.js", self.guest.get("/").data)
        c = self.register("student", False)
        self.assertFalse(api(self.guest, "state").json["students"])
        self.assertEqual(c.post("/api/logout").status_code, 403)
        self.assertIsNone(api(c, "logout").json["me"])
        self.assertEqual(
            api(c, "login", login="STUDENT", password="bad-password").status_code,
            400,
        )
        self.assertEqual(
            api(c, "login", login="STUDENT", password="Test-password").json["me"][
                "role"
            ],
            "student",
        )

    def test_workflow(self):
        s = self.register("student")
        t = self.register("teacher")
        e = self.register("employer")
        other = bridge.app.test_client()
        api(
            other,
            "register",
            role="employer",
            name="Другой",
            info="Тест",
            consent="on",
            login="other",
            password="Test-password",
        )
        self.approve("users", 4)
        text = "Демонстрационное описание для проверки"
        self.assertEqual(api(s, "post", text=text, student=1).status_code, 400)
        self.assertEqual(
            api(t, "post", text=text, student=1).json["mine"][0]["status"], "pending"
        )
        api(
            e,
            "post",
            title="Инженер",
            city="Москва",
            salary="100 000 ₽",
            type="Стажировка",
            format="Офис",
            exp="Без опыта",
            text=text,
        )
        self.assertFalse(api(self.guest, "state").json["jobs"])
        self.assertFalse(api(self.guest, "state").json["reviews"])
        self.assertEqual(
            api(s, "apply", job=2, text=text, email="student@example.org").status_code,
            400,
        )
        self.approve("posts", 1)
        self.approve("posts", 2)
        r = api(self.guest, "state").json
        self.assertEqual(r["reviews"][0]["author"], "teacher")
        self.assertEqual(r["jobs"][0]["title"], "Инженер")
        self.assertNotIn("email", r["students"][0])
        self.assertEqual(
            api(s, "apply", job=2, text=text, email="student@example.org").status_code,
            200,
        )
        self.assertEqual(
            api(s, "apply", job=2, text=text, email="student@example.org").status_code,
            409,
        )
        self.assertEqual(
            api(e, "state").json["apps"][0]["email"], "student@example.org"
        )
        self.assertFalse(api(t, "state").json["apps"])
        self.assertFalse(api(other, "state").json["apps"])
        self.assertTrue(api(t, "withdraw", id=2).json["jobs"])
        self.assertFalse(api(e, "withdraw", id=2).json["jobs"])

    def test_file(self):
        s = self.register("student")
        t = self.register("teacher")
        pdf = b"%PDF-1.4\n%%EOF"
        self.assertEqual(
            api(s, "upload", file=(io.BytesIO(b"bad"), "a.pdf")).status_code, 400
        )
        self.assertTrue(
            api(s, "upload", file=(io.BytesIO(pdf), "a.pdf")).json["me"]["file"]
        )
        self.assertEqual(s.get("/transcript").data, pdf)
        self.assertEqual(t.get("/transcript").status_code, 404)
        self.assertEqual(self.guest.get("/transcript").status_code, 404)
        api(s, "delete")
        self.assertEqual(s.get("/transcript").status_code, 404)

    def test_review(self):
        s = self.register("student", False)
        with patch.object(bridge, "model", "stub"), patch.object(
            bridge, "urlopen"
        ) as call:
            call.return_value.__enter__.return_value = io.BytesIO(
                b'{"message":{"content":"{\\"note\\":\\"ok\\"}"}}'
            )
            r = self.cli.invoke(args=["review"])
            self.assertEqual(r.exit_code, 0, r.output)
            self.assertNotIn(b"@example.org", call.call_args.args[0].data)
        self.assertEqual(api(s, "state").json["me"]["status"], "manual")
        self.assertFalse(api(self.guest, "state").json["students"])
