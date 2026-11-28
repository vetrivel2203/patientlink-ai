"""PatientLink AI Flask Application Entrypoint."""

from flask import Flask
from flask_cors import CORS

from api.analytics import analytics_bp
from api.blocking import blocking_bp
from api.datasets import datasets_bp
from api.encoding import encoding_bp
from api.explainability import explain_bp
from api.models import models_bp
from api.playground import playground_bp
from api.privacy import privacy_bp
from api.review import review_bp
from config import Config
from database.seed_synthetic import seed_database
from utils.responses import success_response


def create_app() -> Flask:
    """Create and configure the Flask application with versioned /api/v1 blueprints."""
    app = Flask(__name__)
    app.config.from_object(Config)
    app.config["MAX_CONTENT_LENGTH"] = Config.MAX_UPLOAD_BYTES

    origins = [o.strip() for o in Config.CORS_ORIGIN.split(",") if o.strip()]
    CORS(app, resources={r"/api/*": {"origins": origins or "*"}})

    seed_database()

    @app.get("/api/v1/health")
    def health():
        return success_response(
            {
                "status": "healthy",
                "service": "PatientLink AI API",
                "version": "1.0.0",
                "synthetic_only": True,
                "auto_merge_disabled": True,
            },
            mode="system_health",
        )

    for bp in (
        datasets_bp,
        encoding_bp,
        privacy_bp,
        blocking_bp,
        models_bp,
        explain_bp,
        review_bp,
        analytics_bp,
        playground_bp,
    ):
        app.register_blueprint(bp, url_prefix="/api/v1")

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=Config.PORT, debug=False)
