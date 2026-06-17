"""Constants and data types shared by the workflow, activities, worker, and API."""
from __future__ import annotations

from dataclasses import dataclass, field

TASK_QUEUE = "quarantine-task-queue"
TEMPORAL_TARGET = "localhost:7233"
WEB_UI_BASE = "http://localhost:8233/namespaces/default/workflows"


def workflow_id(group_id: str) -> str:
    return f"quarantine-{group_id}"


@dataclass
class Resource:
    id: str
    name: str
    type: str
    region: str


@dataclass
class QuarantineInput:
    group_id: str
    group_name: str
    resources: list[Resource] = field(default_factory=list)
    reason: str = ""
