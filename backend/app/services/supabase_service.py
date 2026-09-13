import os
import uuid
import logging
from datetime import datetime, timezone
from typing import Dict, Any, Optional, List
import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)

# Resilient in-memory fallback store when Supabase is not configured or in testing
_local_db: Dict[str, Dict[str, List[Dict[str, Any]]]] = {}

def _get_local_table(uid: str, table_name: str) -> List[Dict[str, Any]]:
    user_store = _local_db.setdefault(uid, {})
    return user_store.setdefault(table_name, [])

class SupabaseDatabaseService:
    """
    Unified Supabase PostgreSQL Service.
    Consolidates Tasks, Goals, Chat, Telemetry, and Checkpoints into a single
    PostgreSQL backend via PostgREST, with transparent in-memory fallback.
    """

    def __init__(self):
        self.supabase_url = settings.SUPABASE_URL.rstrip("/") if settings.SUPABASE_URL else ""
        self.service_role_key = settings.SUPABASE_SERVICE_ROLE_KEY or ""
        is_valid_url = bool(
            self.supabase_url
            and self.supabase_url.startswith("https://")
            and "example" not in self.supabase_url
            and "supabase.co" in self.supabase_url
        )
        self.is_configured = bool(is_valid_url and self.service_role_key)

    def _headers(self) -> Dict[str, str]:
        return {
            "apikey": self.service_role_key,
            "Authorization": f"Bearer {self.service_role_key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    # =========================================================================
    # TASKS
    # =========================================================================
    def get_user_tasks(self, uid: str) -> List[Dict[str, Any]]:
        if self.is_configured:
            try:
                url = f"{self.supabase_url}/rest/v1/tasks?user_id=eq.{uid}&order=created_at.desc"
                with httpx.Client(timeout=5.0) as client:
                    resp = client.get(url, headers=self._headers())
                    if resp.status_code == 200:
                        data = resp.json()
                        return [
                            {
                                "id": r["id"],
                                "title": r["title"],
                                "category": r.get("category", "General"),
                                "priority": r.get("priority", "Medium"),
                                "energyRequired": r.get("energy_required", "Medium"),
                                "estimatedDuration": r.get("estimated_duration", 30),
                                "deadline": r.get("deadline"),
                                "postponeCount": r.get("postpone_count", 0),
                                "status": r.get("status", "pending"),
                                "aiSummary": r.get("ai_summary"),
                                "createdAt": r.get("created_at"),
                            }
                            for r in data
                        ]
            except Exception as e:
                logger.warning(f"Supabase get_user_tasks error ({e}), reading from resilient local cache.")

        # In-memory fallback
        return list(_get_local_table(uid, "tasks"))

    def create_task_direct(
        self,
        uid: str,
        title: str,
        category: str = "General",
        energy_required: str = "Medium",
        estimated_duration: int = 30,
        deadline: Optional[str] = None,
        priority: str = "Medium",
    ) -> Dict[str, Any]:
        task_id = f"task_{uuid.uuid4().hex[:8]}"
        now_iso = datetime.now(timezone.utc).isoformat()

        record = {
            "id": task_id,
            "user_id": uid,
            "title": title,
            "category": category,
            "priority": priority,
            "energy_required": energy_required,
            "estimated_duration": estimated_duration,
            "deadline": deadline,
            "postpone_count": 0,
            "status": "pending",
            "created_at": now_iso,
            "updated_at": now_iso,
        }

        if self.is_configured:
            try:
                url = f"{self.supabase_url}/rest/v1/tasks"
                with httpx.Client(timeout=5.0) as client:
                    resp = client.post(url, headers=self._headers(), json=record)
                    if resp.status_code in (200, 201):
                        logger.info(f"Task {task_id} created in Supabase.")
            except Exception as e:
                logger.warning(f"Supabase create_task_direct error ({e}), persisting locally.")

        # Local cache update
        task_item = {
            "id": task_id,
            "title": title,
            "category": category,
            "priority": priority,
            "energyRequired": energy_required,
            "estimatedDuration": estimated_duration,
            "deadline": deadline,
            "postponeCount": 0,
            "status": "pending",
            "createdAt": now_iso,
        }
        _get_local_table(uid, "tasks").append(task_item)
        return task_item

    def update_task_status(self, uid: str, task_id: str, status: str) -> None:
        now_iso = datetime.now(timezone.utc).isoformat()
        if self.is_configured:
            try:
                url = f"{self.supabase_url}/rest/v1/tasks?user_id=eq.{uid}&id=eq.{task_id}"
                with httpx.Client(timeout=5.0) as client:
                    client.patch(url, headers=self._headers(), json={"status": status, "updated_at": now_iso})
            except Exception as e:
                logger.warning(f"Supabase update_task_status error: {e}")

        for t in _get_local_table(uid, "tasks"):
            if t["id"] == task_id:
                t["status"] = status
                break

    # =========================================================================
    # GOALS
    # =========================================================================
    def get_user_goals(self, uid: str) -> List[Dict[str, Any]]:
        if self.is_configured:
            try:
                url = f"{self.supabase_url}/rest/v1/goals?user_id=eq.{uid}&order=created_at.desc"
                with httpx.Client(timeout=5.0) as client:
                    resp = client.get(url, headers=self._headers())
                    if resp.status_code == 200:
                        return resp.json()
            except Exception as e:
                logger.warning(f"Supabase get_user_goals error: {e}")

        return list(_get_local_table(uid, "goals"))

    # =========================================================================
    # CHAT HISTORY
    # =========================================================================
    def save_chat_message(
        self,
        uid: str,
        role: str,
        content: str,
        context_snapshot: Optional[Dict[str, Any]] = None
    ) -> None:
        msg_id = f"msg_{uuid.uuid4().hex[:10]}"
        now_iso = datetime.now(timezone.utc).isoformat()
        payload = {
            "id": msg_id,
            "user_id": uid,
            "role": role,
            "content": content,
            "context_snapshot": context_snapshot or {},
            "created_at": now_iso,
        }

        if self.is_configured:
            try:
                url = f"{self.supabase_url}/rest/v1/chat_history"
                with httpx.Client(timeout=5.0) as client:
                    client.post(url, headers=self._headers(), json=payload)
            except Exception as e:
                logger.warning(f"Supabase save_chat_message error: {e}")

        _get_local_table(uid, "chat_history").append(payload)

    def get_chat_history(self, uid: str, limit: int = 10) -> List[Dict[str, Any]]:
        if self.is_configured:
            try:
                url = f"{self.supabase_url}/rest/v1/chat_history?user_id=eq.{uid}&order=created_at.asc&limit={limit}"
                with httpx.Client(timeout=5.0) as client:
                    resp = client.get(url, headers=self._headers())
                    if resp.status_code == 200:
                        return resp.json()
            except Exception as e:
                logger.warning(f"Supabase get_chat_history error: {e}")

        history = _get_local_table(uid, "chat_history")
        return history[-limit:]

    # =========================================================================
    # TELEMETRY & ANALYTICS
    # =========================================================================
    def save_telemetry_batch(self, uid: str, events: List[Dict[str, Any]]) -> None:
        if not events:
            return

        now_iso = datetime.now(timezone.utc).isoformat()
        rows = [
            {
                "id": evt.get("id") or f"evt_{uuid.uuid4().hex[:10]}",
                "user_id": uid,
                "event_type": evt.get("eventType", "unknown"),
                "payload": evt,
                "created_at": evt.get("timestamp") or now_iso,
            }
            for evt in events
        ]

        if self.is_configured:
            try:
                url = f"{self.supabase_url}/rest/v1/telemetry_events"
                with httpx.Client(timeout=5.0) as client:
                    client.post(url, headers=self._headers(), json=rows)
            except Exception as e:
                logger.warning(f"Supabase save_telemetry_batch error: {e}")

        _get_local_table(uid, "telemetry_events").extend(rows)

    # =========================================================================
    # BRAIN DUMP CHECKPOINTS
    # =========================================================================
    def save_checkpoint_doc(
        self,
        checkpoint_id: str,
        uid: str,
        stage: str,
        raw_transcript: Optional[str] = None,
        extracted_tasks: Optional[List[Dict[str, Any]]] = None,
        audio_checksum: Optional[str] = None,
        error_code: Optional[str] = None,
        error_message: Optional[str] = None,
    ) -> None:
        now_iso = datetime.now(timezone.utc).isoformat()
        record = {
            "id": checkpoint_id,
            "user_id": uid,
            "stage": stage,
            "raw_transcript": raw_transcript,
            "extracted_tasks": extracted_tasks or [],
            "audio_checksum": audio_checksum,
            "error_code": error_code,
            "error_message": error_message,
            "created_at": now_iso,
            "updated_at": now_iso,
        }

        if self.is_configured:
            try:
                url = f"{self.supabase_url}/rest/v1/brain_dump_checkpoints"
                headers = self._headers()
                headers["Prefer"] = "resolution=merge-duplicates"
                with httpx.Client(timeout=5.0) as client:
                    client.post(url, headers=headers, json=record)
            except Exception as e:
                logger.warning(f"Supabase save_checkpoint_doc error: {e}")

        # In-memory storage
        checkpoints = _get_local_table(uid, "checkpoints")
        existing = next((c for c in checkpoints if c["id"] == checkpoint_id), None)
        if existing:
            existing.update(record)
        else:
            checkpoints.append(record)

    def get_checkpoint_doc(self, uid: str, checkpoint_id: str) -> Optional[Dict[str, Any]]:
        if self.is_configured:
            try:
                url = f"{self.supabase_url}/rest/v1/brain_dump_checkpoints?user_id=eq.{uid}&id=eq.{checkpoint_id}&limit=1"
                with httpx.Client(timeout=5.0) as client:
                    resp = client.get(url, headers=self._headers())
                    if resp.status_code == 200:
                        items = resp.json()
                        if items:
                            r = items[0]
                            return {
                                "id": r["id"],
                                "stage": r.get("stage"),
                                "rawTranscript": r.get("raw_transcript"),
                                "extractedTasks": r.get("extracted_tasks", []),
                                "audioChecksum": r.get("audio_checksum"),
                                "errorCode": r.get("error_code"),
                                "errorMessage": r.get("error_message"),
                            }
            except Exception as e:
                logger.warning(f"Supabase get_checkpoint_doc error: {e}")

        checkpoints = _get_local_table(uid, "checkpoints")
        cp = next((c for c in checkpoints if c["id"] == checkpoint_id), None)
        if cp:
            return {
                "id": cp["id"],
                "stage": cp.get("stage"),
                "rawTranscript": cp.get("raw_transcript"),
                "extractedTasks": cp.get("extracted_tasks", []),
                "audioChecksum": cp.get("audio_checksum"),
                "errorCode": cp.get("error_code"),
                "errorMessage": cp.get("error_message"),
            }
        return None

    def save_brain_dump_doc(self, uid: str, raw_transcript: str, task_ids: List[str]) -> str:
        bd_id = f"bd_{uuid.uuid4().hex[:12]}"
        self.save_checkpoint_doc(
            checkpoint_id=bd_id,
            uid=uid,
            stage="synced",
            raw_transcript=raw_transcript,
            extracted_tasks=[{"id": tid} for tid in task_ids],
        )
        return bd_id


# Export singleton instance
supabase_db = SupabaseDatabaseService()
