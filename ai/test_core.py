import sys
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import Mock, patch

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from langchain_core.messages import HumanMessage

from ai.app import (
    agent_node,
    book_appointment,
    check_availability,
    classify_confirmation,
    extract_appointment_node,
    get_conversation_context,
)


class CoreBehaviorTests(unittest.TestCase):

    def test_affirmative_confirmation(self):
        self.assertTrue(classify_confirmation("Sim"))
        self.assertTrue(classify_confirmation("Pode confirmar"))
        self.assertTrue(classify_confirmation("Ok"))
        self.assertTrue(classify_confirmation("Confirmar"))

    def test_negative_confirmation(self):
        self.assertIs(classify_confirmation("Não"), False)
        self.assertIs(classify_confirmation("Cancelar"), False)

    def test_negated_cancellation_is_ambiguous(self):
        self.assertIsNone(classify_confirmation("Não cancelar"))

    def test_ambiguous_confirmation(self):
        self.assertIsNone(classify_confirmation("Talvez"))

    def test_extracts_brazilian_date_and_time(self):
        state = {
            "intent": "agendamento",
            "messages": [
                HumanMessage(
                    content="Quero agendar dia 15/12/2026 às 14h30"
                )
            ],
            "confirm_status": None,
        }

        updates = extract_appointment_node(state)

        self.assertEqual(updates["date"], "2026-12-15")
        self.assertEqual(updates["time"], "14:30")
        self.assertIsNone(updates["extraction_error"])

    def test_extracts_iso_date_and_colon_time(self):
        state = {
            "intent": "agendamento",
            "messages": [
                HumanMessage(content="2026-12-15 às 09:00")
            ],
            "confirm_status": None,
        }

        updates = extract_appointment_node(state)

        self.assertEqual(updates["date"], "2026-12-15")
        self.assertEqual(updates["time"], "09:00")

    def test_rejects_invalid_date(self):
        state = {
            "intent": "agendamento",
            "messages": [
                HumanMessage(content="Dia 31/02/2026 às 10h")
            ],
            "confirm_status": None,
        }

        updates = extract_appointment_node(state)

        self.assertIn("data", updates["extraction_error"].lower())

    def test_rejects_invalid_time_and_clears_pending_confirmation(self):
        state = {
            "intent": "agendamento",
            "messages": [
                HumanMessage(content="Quero agendar às 25h")
            ],
            "confirm_status": "pendente",
            "time": "14:00",
        }

        updates = extract_appointment_node(state)

        self.assertIsNone(updates["time"])
        self.assertIsNone(updates["confirm_status"])
        self.assertIn("horário", updates["extraction_error"].lower())

    def test_availability_ignores_cancelled_appointments(self):
        class FakeCursor:
            def __init__(self):
                self.queries = []

            def __enter__(self):
                return self

            def __exit__(self, *_):
                return None

            def execute(self, query, params):
                self.queries.append(query)

            def fetchone(self):
                return None

        class FakeConnection:
            def __init__(self):
                self.fake_cursor = FakeCursor()
                self.closed = False

            def cursor(self):
                return self.fake_cursor

            def close(self):
                self.closed = True

        connection = FakeConnection()
        days_until_monday = (7 - datetime.now().weekday()) % 7 or 7
        future_monday = datetime.now().date() + timedelta(
            days=days_until_monday
        )

        with patch("ai.app.get_connection", return_value=connection):
            result = check_availability.invoke({
                "date": future_monday.isoformat(),
                "time": "10:00",
                "dentist_id": 1,
                "patient_id": 1,
                "duration": 30,
            })

        self.assertIsInstance(result, dict)
        self.assertTrue(result["disponivel"])
        self.assertEqual(len(connection.fake_cursor.queries), 2)
        for query in connection.fake_cursor.queries:
            self.assertIn("UPPER(COALESCE(status, ''))", query)
            self.assertIn("'CANCELADO'", query)
        self.assertTrue(connection.closed)

    def test_booking_rechecks_conflicts_and_commits_confirmed_appointment(self):
        class FakeCursor:
            def __init__(self):
                self.queries = []
                self.rows = iter([
                    {"id": 1},
                    {"id": 1},
                    {"id": 1, "duracao": 30},
                    {"id": 1},
                    None,
                    None,
                ])
                self.lastrowid = 42

            def __enter__(self):
                return self

            def __exit__(self, *_):
                return None

            def execute(self, query, params):
                self.queries.append(query)

            def fetchone(self):
                return next(self.rows)

        class FakeConnection:
            def __init__(self):
                self.fake_cursor = FakeCursor()
                self.committed = False
                self.rolled_back = False
                self.closed = False

            def begin(self):
                pass

            def cursor(self):
                return self.fake_cursor

            def commit(self):
                self.committed = True

            def rollback(self):
                self.rolled_back = True

            def close(self):
                self.closed = True

        connection = FakeConnection()
        days_until_monday = (7 - datetime.now().weekday()) % 7 or 7
        future_monday = datetime.now().date() + timedelta(
            days=days_until_monday
        )

        with patch("ai.app.get_connection", return_value=connection):
            result = book_appointment.invoke({
                "date": future_monday.isoformat(),
                "time": "10:00",
                "duration": 30,
                "dentist_id": 1,
                "patient_id": 1,
                "attendance_id": 1,
                "conversation_id": 1,
            })

        conflict_queries = [
            query
            for query in connection.fake_cursor.queries
            if "FROM agendamentos" in query
        ]
        self.assertEqual(len(conflict_queries), 2)
        for query in conflict_queries:
            self.assertIn("UPPER(COALESCE(status, ''))", query)
            self.assertIn("'CANCELADO'", query)
        conversation_query = next(
            query
            for query in connection.fake_cursor.queries
            if "FROM conversas AS c" in query
        )
        self.assertIn("c.status = 'ATIVA'", conversation_query)
        self.assertIn("a.ativo = 1", conversation_query)
        self.assertEqual(result["agendamento"], 42)
        self.assertTrue(connection.committed)
        self.assertFalse(connection.rolled_back)
        self.assertTrue(connection.closed)

    def test_conversation_context_only_returns_active_matching_owner(self):
        class FakeCursor:
            query = ""

            def __enter__(self):
                return self

            def __exit__(self, *_):
                return None

            def execute(self, query, params):
                self.query = query

            def fetchone(self):
                return None

        class FakeConnection:
            def __init__(self):
                self.fake_cursor = FakeCursor()
                self.closed = False

            def cursor(self):
                return self.fake_cursor

            def close(self):
                self.closed = True

        connection = FakeConnection()

        with patch("ai.app.get_connection", return_value=connection):
            result = get_conversation_context("prototype-session")

        self.assertIsNone(result)
        self.assertIn("c.status = 'ATIVA'", connection.fake_cursor.query)
        self.assertIn("a.ativo = 1", connection.fake_cursor.query)
        self.assertIn("c.dentista_id IS NULL", connection.fake_cursor.query)
        self.assertIn("c.dentista_id = a.dentista_id", connection.fake_cursor.query)
        self.assertTrue(connection.closed)

    def test_booking_happens_only_after_explicit_confirmation(self):
        state = {
            "messages": [HumanMessage(content="Sim")],
            "date": "2026-12-15",
            "time": "14:00",
            "intent": "agendamento",
            "confirm_status": "pendente",
            "conversation_id": 1,
            "dentist_id": 1,
            "patient_id": 1,
            "attendance_id": 1,
            "attendance_name": "Consulta",
            "duration": 30,
        }

        booking = Mock(return_value={
            "agendamento": 12,
            "data": "15/12/2026",
            "hora": "14:00",
            "hora_final": "14:30",
            "duracao": 30,
        })
        booking_tool = Mock(invoke=booking)

        with patch("ai.app.book_appointment", booking_tool):
            result = agent_node(state)

        booking.assert_called_once()
        self.assertEqual(result["confirm_status"], "confirmado")

    def test_negative_confirmation_never_books(self):
        state = {
            "messages": [HumanMessage(content="Não")],
            "date": "2026-12-15",
            "time": "14:00",
            "intent": "agendamento",
            "confirm_status": "pendente",
            "conversation_id": 1,
            "dentist_id": 1,
            "patient_id": 1,
            "attendance_id": 1,
            "attendance_name": "Consulta",
            "duration": 30,
        }

        booking = Mock()
        booking_tool = Mock(invoke=booking)

        with patch("ai.app.book_appointment", booking_tool):
            result = agent_node(state)

        booking.assert_not_called()
        self.assertEqual(result["confirm_status"], "cancelado")

    def test_changes_pending_proposal(self):
        state = {
            "intent": "agendamento",
            "messages": [
                HumanMessage(content="Quero dia 16/12/2026 às 11h")
            ],
            "confirm_status": "pendente",
        }

        updates = extract_appointment_node(state)

        self.assertEqual(updates["date"], "2026-12-16")
        self.assertEqual(updates["time"], "11:00")
        self.assertIsNone(updates["confirm_status"])


if __name__ == "__main__":
    unittest.main()
