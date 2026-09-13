import os
import time
import logging
from typing import Dict, Any, Optional
from collections import defaultdict
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger(__name__)

# ==============================================================================
# 1. Sentry Production Error & Tracing Integration
# ==============================================================================
def init_sentry():
    sentry_dsn = os.getenv("SENTRY_DSN", "").strip()
    if not sentry_dsn:
        logger.info("Sentry DSN not configured; error monitoring running in local/offline mode.")
        return

    try:
        import sentry_sdk
        from sentry_sdk.integrations.fastapi import FastApiIntegration
        from sentry_sdk.integrations.starlette import StarletteIntegration

        environment = os.getenv("ENVIRONMENT", "development")
        sentry_sdk.init(
            dsn=sentry_dsn,
            environment=environment,
            traces_sample_rate=0.2 if environment == "production" else 1.0,
            profiles_sample_rate=0.1 if environment == "production" else 0.5,
            integrations=[
                StarletteIntegration(transaction_style="endpoint"),
                FastApiIntegration(transaction_style="endpoint"),
            ],
            send_default_pii=False,
        )
        logger.info(f"Sentry error monitoring initialized for environment '{environment}'.")
    except ImportError:
        logger.warning("sentry-sdk package not installed. Skipping Sentry initialization.")
    except Exception as e:
        logger.warning(f"Failed to initialize Sentry: {e}")


# ==============================================================================
# 2. Prometheus-Compatible Metrics Registry
# ==============================================================================
class PrometheusMetricsRegistry:
    """
    Lightweight, high-performance in-memory metrics registry formatted for
    Prometheus scraping, Datadog agents, and OpenTelemetry collectors.
    """

    def __init__(self):
        # Key: (method, endpoint, status_code) -> count
        self.http_requests_total: Dict[tuple, int] = defaultdict(int)
        # Key: (method, endpoint) -> total_duration_seconds, count
        self.http_request_durations: Dict[tuple, list] = defaultdict(lambda: [0.0, 0])
        # Gauges
        self.active_websockets: int = 0
        # Counters for AI and STT operations
        self.stt_requests_total: Dict[tuple, int] = defaultdict(int) # (provider, status) -> count
        self.ml_predictions_total: Dict[tuple, int] = defaultdict(int) # (model, risk_level) -> count

    def record_http_request(self, method: str, path: str, status_code: int, duration_sec: float):
        # Normalize paths to prevent cardinality explosion (e.g. /v1/brain-dump/resume/123 -> /v1/brain-dump/resume/:id)
        norm_path = path
        if "/resume/" in path:
            norm_path = "/v1/brain-dump/resume/:checkpoint_id"
        elif "/tasks/" in path:
            norm_path = "/v1/tasks/:task_id"

        self.http_requests_total[(method, norm_path, status_code)] += 1
        dur = self.http_request_durations[(method, norm_path)]
        dur[0] += duration_sec
        dur[1] += 1

    def record_stt_request(self, provider: str, status: str = "success"):
        self.stt_requests_total[(provider, status)] += 1

    def record_ml_prediction(self, model: str, risk_level: str):
        self.ml_predictions_total[(model, risk_level)] += 1

    def increment_active_websockets(self):
        self.active_websockets += 1

    def decrement_active_websockets(self):
        self.active_websockets = max(0, self.active_websockets - 1)

    def generate_prometheus_text(self) -> str:
        """
        Renders standard Prometheus Exposition Format (text/plain; version=0.0.4)
        """
        lines = [
            "# HELP saarathi_http_requests_total Total number of HTTP requests processed by endpoint and status.",
            "# TYPE saarathi_http_requests_total counter",
        ]
        for (method, endpoint, status_code), count in sorted(self.http_requests_total.items()):
            lines.append(f'saarathi_http_requests_total{{method="{method}",endpoint="{endpoint}",status="{status_code}"}} {count}')

        lines.extend([
            "",
            "# HELP saarathi_http_request_duration_seconds_total Total duration in seconds for HTTP requests.",
            "# TYPE saarathi_http_request_duration_seconds_total counter",
        ])
        for (method, endpoint), (total_time, count) in sorted(self.http_request_durations.items()):
            lines.append(f'saarathi_http_request_duration_seconds_total{{method="{method}",endpoint="{endpoint}"}} {round(total_time, 4)}')
            lines.append(f'saarathi_http_request_duration_seconds_count{{method="{method}",endpoint="{endpoint}"}} {count}')

        lines.extend([
            "",
            "# HELP saarathi_active_websockets Number of currently active live WebSocket connections.",
            "# TYPE saarathi_active_websockets gauge",
            f"saarathi_active_websockets {self.active_websockets}",
            "",
            "# HELP saarathi_stt_requests_total Total speech-to-text transcriptions executed by provider.",
            "# TYPE saarathi_stt_requests_total counter",
        ])
        for (provider, status), count in sorted(self.stt_requests_total.items()):
            lines.append(f'saarathi_stt_requests_total{{provider="{provider}",status="{status}"}} {count}')

        lines.extend([
            "",
            "# HELP saarathi_ml_predictions_total Total ML/Heuristic risk predictions generated.",
            "# TYPE saarathi_ml_predictions_total counter",
        ])
        for (model, risk_level), count in sorted(self.ml_predictions_total.items()):
            lines.append(f'saarathi_ml_predictions_total{{model="{model}",risk_level="{risk_level}"}} {count}')

        lines.append("")
        return "\n".join(lines)


# Singleton Registry Instance
metrics_registry = PrometheusMetricsRegistry()


# ==============================================================================
# 3. Prometheus HTTP Metrics Middleware
# ==============================================================================
class PrometheusMetricsMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Don't record internal metrics scrapes to avoid self-referential loops
        if request.url.path == "/metrics":
            return await call_next(request)

        start_time = time.time()
        response = await call_next(request)
        duration = time.time() - start_time

        metrics_registry.record_http_request(
            method=request.method,
            path=request.url.path,
            status_code=response.status_code,
            duration_sec=duration
        )
        return response
