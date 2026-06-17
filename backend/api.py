"""FastAPI layer: serves the resource manifest merged with live quarantine phase
from Temporal, and triggers quarantine (start workflow) / unquarantine (signal)."""
from __future__ import annotations

import json
from contextlib import asynccontextmanager
from dataclasses import asdict
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from temporalio.client import Client, WorkflowExecutionStatus
from temporalio.service import RPCError, RPCStatusCode

from shared import (
    TASK_QUEUE,
    TEMPORAL_TARGET,
    WEB_UI_BASE,
    QuarantineInput,
    Resource,
    workflow_id,
)
from workflows import QuarantineWorkflow

MANIFEST = Path(__file__).resolve().parent.parent / "manifests" / "resources.json"

state: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    state["client"] = await Client.connect(TEMPORAL_TARGET)
    yield


app = FastAPI(title="Temporal Quarantine Demo", lifespan=lifespan)


def load_projects() -> list[dict]:
    return json.loads(MANIFEST.read_text())["projects"]


def find_group(group_id: str) -> tuple[dict, dict] | None:
    for project in load_projects():
        for group in project["groups"]:
            if group["id"] == group_id:
                return project, group
    return None


async def live_status(group_id: str) -> dict:
    """Live phase + per-resource status from the running workflow, or an empty/ACTIVE
    status when no workflow is running for this group."""
    idle = {"phase": "ACTIVE", "resources": {}}
    handle = state["client"].get_workflow_handle(workflow_id(group_id))
    try:
        desc = await handle.describe()
    except RPCError as e:
        if e.status == RPCStatusCode.NOT_FOUND:
            return idle
        raise
    if desc.status != WorkflowExecutionStatus.RUNNING:
        return idle
    return await handle.query(QuarantineWorkflow.get_status)


class QuarantineRequest(BaseModel):
    reason: str = ""


@app.get("/api/groups")
async def list_groups():
    out = []
    for project in load_projects():
        for group in project["groups"]:
            status = await live_status(group["id"])
            res_states = status["resources"]
            resources = [
                {**r, "status": res_states.get(r["id"], "ACTIVE")}
                for r in group["resources"]
            ]
            out.append(
                {
                    "project": project["name"],
                    "team": project["team"],
                    "id": group["id"],
                    "name": group["name"],
                    "resources": resources,
                    "phase": status["phase"],
                    "webUi": f"{WEB_UI_BASE}/{workflow_id(group['id'])}",
                }
            )
    return out


@app.post("/api/groups/{group_id}/quarantine")
async def quarantine(group_id: str, req: QuarantineRequest):
    found = find_group(group_id)
    if not found:
        raise HTTPException(404, "Unknown group")
    _, group = found
    input = QuarantineInput(
        group_id=group_id,
        group_name=group["name"],
        resources=[Resource(**r) for r in group["resources"]],
        reason=req.reason,
    )
    try:
        await state["client"].start_workflow(
            QuarantineWorkflow.run,
            input,
            id=workflow_id(group_id),
            task_queue=TASK_QUEUE,
        )
    except Exception as e:
        # Already running -> the group is already quarantined.
        if "already" in str(e).lower():
            raise HTTPException(409, "Group is already quarantined")
        raise
    return {"status": "quarantining"}


@app.post("/api/groups/{group_id}/unquarantine")
async def unquarantine(group_id: str):
    handle = state["client"].get_workflow_handle(workflow_id(group_id))
    try:
        await handle.signal(QuarantineWorkflow.unquarantine)
    except RPCError as e:
        if e.status == RPCStatusCode.NOT_FOUND:
            raise HTTPException(404, "Group is not quarantined")
        raise
    return {"status": "restoring"}
