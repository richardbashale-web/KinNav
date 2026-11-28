import os
from datetime import datetime, timezone
from enum import Enum
from math import asin, cos, radians, sin, sqrt
from threading import Lock
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Query
from pymongo import MongoClient, ReturnDocument
from pymongo.errors import PyMongoError
from pydantic import BaseModel, Field

app = FastAPI(title="KinNav Traffic API", version="0.1.0")
reports: dict[str, dict] = {}
report_lock = Lock()
mongo_uri = os.getenv("MONGO_URI")
if os.getenv("NODE_ENV") == "production" and not mongo_uri:
    raise RuntimeError("MONGO_URI is required in production.")
mongo_client = (
    MongoClient(mongo_uri, serverSelectionTimeoutMS=5000)
    if mongo_uri
    else None
)
mongo_database = os.getenv("MONGO_DATABASE", "kinnav")
mongo_collection_name = os.getenv("MONGO_TRAFFIC_COLLECTION", "traffic_reports")


@app.on_event("startup")
def connect_mongo() -> None:
    if mongo_client is not None:
        mongo_client.admin.command("ping")
        mongo_client[mongo_database][mongo_collection_name].create_index("id", unique=True)


@app.on_event("shutdown")
def close_mongo() -> None:
    if mongo_client is not None:
        mongo_client.close()


def stored_reports() -> list[dict]:
    if mongo_client is None:
        with report_lock:
            return list(reports.values())
    reports_cursor = mongo_client[mongo_database][mongo_collection_name].find().sort("created_at", 1)
    return [serialize_report(report) for report in reports_cursor]


def serialize_report(report: dict) -> dict:
    result = {key: value for key, value in report.items() if key != "_id" and key != "location"}
    created_at = result.get("created_at")
    if isinstance(created_at, datetime):
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)
        result["created_at"] = created_at.isoformat()
    return result


class ReportType(str, Enum):
    accident = "accident"
    works = "works"
    jam = "jam"
    barrier = "barrier"
    flood = "flood"
    clear = "clear"


class Severity(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class ReportCreate(BaseModel):
    type: ReportType
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    description: str = Field(min_length=1, max_length=500)
    severity: Severity = Severity.medium


class VoteCreate(BaseModel):
    vote: str = Field(pattern="^(confirm|deny)$")


def distance_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    delta_lat = radians(lat2 - lat1)
    delta_lng = radians(lng2 - lng1)
    value = sin(delta_lat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(delta_lng / 2) ** 2
    return 6371 * 2 * asin(sqrt(value))


@app.get("/health")
def health() -> dict[str, str]:
    if mongo_client is not None:
        try:
            mongo_client.admin.command("ping")
        except PyMongoError as error:
            raise HTTPException(status_code=503, detail="MongoDB is unavailable") from error
    return {"status": "ok"}


@app.post("/traffic/reports", status_code=201)
def create_report(payload: ReportCreate) -> dict:
    created_at = datetime.now(timezone.utc)
    report = {
        "id": str(uuid4()),
        **payload.model_dump(mode="json"),
        "votes_confirm": 0,
        "votes_deny": 0,
        "status": "active",
        "created_at": created_at.isoformat(),
    }
    if mongo_client is None:
        with report_lock:
            reports[report["id"]] = report
    else:
        mongo_client[mongo_database][mongo_collection_name].insert_one(
            {
                **report,
                "created_at": created_at,
                "location": {
                    "type": "Point",
                    "coordinates": [payload.lng, payload.lat],
                },
            }
        )
    return report


@app.get("/traffic/reports")
def list_reports(
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
    radius: float = Query(default=10, gt=0, le=100),
    report_type: ReportType | None = Query(default=None, alias="type"),
) -> dict[str, list[dict]]:
    if (lat is None) != (lng is None):
        raise HTTPException(status_code=400, detail="lat et lng doivent être fournis ensemble")
    items = stored_reports()
    if report_type:
        items = [item for item in items if item["type"] == report_type.value]
    if lat is not None and lng is not None:
        items = [item for item in items if distance_km(lat, lng, item["lat"], item["lng"]) <= radius]
    return {"reports": items}


@app.post("/traffic/reports/{report_id}/vote")
def vote(report_id: str, payload: VoteCreate) -> dict:
    if mongo_client is None:
        with report_lock:
            report = reports.get(report_id)
            if report is None:
                raise HTTPException(status_code=404, detail="Signalement introuvable")
            key = "votes_confirm" if payload.vote == "confirm" else "votes_deny"
            report[key] += 1
            if report["votes_deny"] >= 3 and report["votes_deny"] > report["votes_confirm"]:
                report["status"] = "false_positive"
            return report

    vote_field = "votes_confirm" if payload.vote == "confirm" else "votes_deny"
    report = mongo_client[mongo_database][mongo_collection_name].find_one_and_update(
        {"id": report_id},
        [
            {"$set": {vote_field: {"$add": [f"${vote_field}", 1]}}},
            {
                "$set": {
                    "status": {
                        "$cond": [
                            {
                                "$and": [
                                    {"$gte": ["$votes_deny", 3]},
                                    {"$gt": ["$votes_deny", "$votes_confirm"]},
                                ]
                            },
                            "false_positive",
                            "$status",
                        ]
                    }
                }
            },
        ],
        return_document=ReturnDocument.AFTER,
    )
    if report is None:
        raise HTTPException(status_code=404, detail="Signalement introuvable")
    return serialize_report(report)


@app.get("/traffic/segments")
def segments(bbox: str | None = None) -> dict[str, list]:
    # Traffic prediction is not available in the MVP; an empty collection is explicit.
    return {"segments": [], "bbox": bbox, "source": "unavailable"}
