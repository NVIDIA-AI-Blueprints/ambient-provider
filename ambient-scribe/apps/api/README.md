# Ambient Scribe API

FastAPI backend for the Ambient Scribe medical transcription and note generation system.

## Tech Stack

- Python 3.11+
- FastAPI
- Uvicorn
- OpenAI API
- NVIDIA Riva ASR
- Pydantic
- Jinja2

## Prerequisites

- Python 3.11 or higher
- uv (recommended) or pip for package management
- NVIDIA Riva ASR server (for speech recognition)
- OpenAI API key

## Development Setup

1. Navigate to the API directory:
   ```bash
   cd ambient-scribe/apps/api
   ```

2. Create a virtual environment and activate it:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows use: .venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   # Using uv (recommended)
   uv pip install -e ".[dev]"
   
   # Or using pip
   pip install -e ".[dev]"
   ```

4. Create a `.env` file in the root directory with the following content:
   ```env
   OPENAI_API_KEY=your_openai_api_key
   RIVA_ASR_SERVER=localhost:50051  # Adjust based on your Riva server setup
   UPLOAD_DIR=./uploads  # Directory for temporary file storage
   ```

5. Start the development server:
   ```bash
   uvicorn ambient_scribe.main:app --reload
   ```

The API will be available at `http://localhost:8000`.

## Project Structure

```
ambient_scribe/
├── routers/           # API route handlers
│   ├── health.py
│   ├── notes.py
│   ├── templates.py
│   └── transcribe.py
├── services/          # Business logic
│   ├── asr.py        # Speech recognition
│   ├── llm.py        # Language model integration
│   └── templates.py  # Note templates
├── utils/            # Helper functions
│   ├── storage.py
│   └── timecodes.py
├── deps.py          # Dependency injection
├── models.py        # Pydantic models
└── main.py         # Application entry point
```

## API Documentation

When the server is running, you can access:
- Interactive API documentation at `http://localhost:8000/docs`
- Alternative documentation at `http://localhost:8000/redoc`

## Development Guidelines

1. Use type hints consistently
2. Follow PEP 8 style guide
3. Format code using Black
4. Sort imports using isort
5. Run linting checks with Ruff
6. Write tests for new functionality

## Available Development Tools

- `black .` - Format code
- `isort .` - Sort imports
- `ruff check .` - Run linter
- `pytest` - Run tests

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| OPENAI_API_KEY | OpenAI API key for LLM integration | Required |
| RIVA_ASR_SERVER | NVIDIA Riva ASR server address | localhost:50051 |
| UPLOAD_DIR | Directory for temporary file storage | ./uploads |
| LOG_LEVEL | Logging level (DEBUG, INFO, etc.) | INFO |

## Running Tests

```bash
pytest
```

## Production Deployment

For production deployment:

1. Set up proper environment variables
2. Use a production ASGI server (Uvicorn/Gunicorn)
3. Set up proper logging
4. Use a reverse proxy (Nginx/Apache)
5. Implement proper security measures
