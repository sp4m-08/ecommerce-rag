from ecommerce_core.api import StatusResponse
from flask_openapi3 import Info, OpenAPI


def create_app() -> OpenAPI:
    app = OpenAPI(
        __name__,
        info=Info(title="Electronics Store Chat API", version="0.1.0"),
        doc_prefix="/api",
        doc_url="/openapi.json",
    )

    @app.get("/healthz", responses={200: StatusResponse})
    def healthz():
        return StatusResponse(status="ok", service="chat").model_dump()

    @app.get("/readyz", responses={200: StatusResponse})
    def readyz():
        return StatusResponse(status="ok", service="chat").model_dump()

    return app

