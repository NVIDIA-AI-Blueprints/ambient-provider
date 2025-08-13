# Ambient Scribe 🩺

> **Professional AI-Powered Medical Documentation Platform**  
> Convert patient-provider conversations into structured medical notes with advanced transcription, LLM reasoning, and customizable templates.

![Ambient Scribe Demo](ambient_provider_ui.png)

## 🚀 Quick Start

```bash
# Clone and setup
git clone <your-repo>
cd ambient-scribe

# Bootstrap the environment
make bootstrap

# Start development
make dev

# Visit the application
# UI: http://localhost:5173
# API: http://localhost:8000/api/docs
```

## ✨ Features

### 🎯 Core Capabilities
- **Audio Transcription**: NVIDIA Riva ASR with speaker diarization
- **AI Note Generation**: LLM-powered SOAP note creation with reasoning traces
- **Template System**: Customizable Jinja2 templates (SOAP, Progress Notes, Custom)
- **Rich Editor**: TipTap editor with autocomplete and transcript citations
- **Real-time Processing**: Live trace updates and streaming generation

### 🎨 Professional UI
- **Modern Interface**: React + TypeScript + Tailwind CSS
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Accessibility**: WCAG compliant with keyboard navigation
- **Real-time Updates**: Server-sent events for live progress

### 🔧 Developer Experience
- **Docker-first**: Complete containerization for dev and prod
- **API-driven**: RESTful FastAPI backend with OpenAPI docs
- **Type Safety**: Full TypeScript frontend with Zod validation
- **Hot Reload**: Fast development with live reloading

## 🏗️ Architecture

```
ambient-scribe/
├─ apps/
│  ├─ ui/                    # React + Vite + TypeScript frontend
│  └─ api/                   # FastAPI + Python backend
├─ infra/                    # Docker & deployment configs
├─ templates/                # Jinja2 note templates
└─ scripts/                  # Setup & utility scripts
```

### Technology Stack

**Frontend:**
- React 18 + TypeScript
- Vite for blazing fast builds  
- TailwindCSS + shadcn/ui components
- TipTap rich text editor
- Zod for runtime validation

**Backend:**
- FastAPI + Python 3.11
- NVIDIA Riva for speech recognition
- OpenAI/NVIDIA API for LLM reasoning
- Jinja2 for template rendering
- Pydantic for data validation

**Infrastructure:**
- Docker & Docker Compose
- Nginx for production proxy
- Redis for caching (optional)
- Health checks & logging

## 📋 Prerequisites

### Required
- **Docker** & **Docker Compose** (v2.0+)
- **8GB+ RAM** (for optimal performance)
- **10GB+ disk space** (for Docker images)

### API Keys
- **NVIDIA API Key** ([Get here](https://build.nvidia.com))
- **NVIDIA Riva** server (for ASR) - see [setup guide](docs/riva-setup.md)

### Optional (for local development)
- **Node.js 20+** & npm
- **Python 3.11+** & pip
- **Git** for version control

## 🎯 Usage

### Basic Workflow

1. **Upload Audio**: Drag & drop MP3/WAV files
2. **Select Template**: Choose SOAP, Progress Note, or custom template  
3. **Generate Note**: AI processes transcript and creates structured note
4. **Edit & Refine**: Use rich editor with autocomplete and citations
5. **Export**: Copy final note to clipboard or export

### Template Customization

Create custom Jinja2 templates in the `templates/` directory:

```jinja2
# my_custom_template.j2
# Custom Medical Note

## Chief Complaint
{{ chief_complaint or "Not documented" }}

## Assessment  
{{ assessment or "No assessment provided" }}

## Plan
{{ plan or "No plan discussed" }}
```

### API Integration

The REST API supports programmatic access:

```python
import requests

# Transcribe audio
files = {'file': open('recording.mp3', 'rb')}
transcript = requests.post('/api/transcribe/file', files=files).json()

# Generate note
note_request = {
    'transcript_id': transcript['id'],
    'template_name': 'soap_default'
}
note = requests.post('/api/notes/build', json=note_request).json()
```

## 🛠️ Development

### Commands

```bash
# Development
make dev              # Start dev environment
make dev-api          # Run API server locally  
make dev-ui           # Run UI dev server locally

# Production  
make build            # Build Docker images
make up               # Start production stack
make down             # Stop production stack

# Utilities
make logs             # View logs
make health           # Check service health
make clean            # Clean up containers
make help             # Show all commands
```

### Project Structure

```
apps/api/ambient_scribe/
├─ main.py              # FastAPI application
├─ models.py            # Pydantic data models
├─ deps.py              # Dependencies & settings
├─ routers/             # API endpoints
│  ├─ transcribe.py     # Audio transcription
│  ├─ notes.py          # Note generation  
│  ├─ templates.py      # Template management
│  └─ health.py         # Health checks
├─ services/            # Business logic
│  ├─ asr.py            # Speech recognition
│  ├─ llm.py            # LLM integration
│  └─ templates.py      # Template rendering
└─ utils/               # Utilities
   ├─ timecodes.py      # Timestamp handling
   └─ storage.py        # File management

apps/ui/src/
├─ app/App.tsx          # Main application
├─ components/          # React components
│  ├─ AudioDropzone.tsx # File upload
│  ├─ NoteEditor.tsx    # Rich text editor
│  ├─ TracePanel.tsx    # Processing traces
│  └─ TranscriptViewer.tsx # Transcript display
└─ lib/                 # Utilities
   ├─ api.ts            # API client
   └─ schema.ts         # Type definitions
```

## 🔧 Configuration

### Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# API Keys (Required)
NVIDIA_API_KEY=your_nvidia_api_key_here
OPENAI_API_KEY=your_openai_api_key_here

# NVIDIA Riva (Required for ASR)
RIVA_URI=localhost:50051
RIVA_MODEL=parakeet-1.1b-en-US-asr-offline-silero-vad-asr-bls-ensemble

# Storage & Performance  
STORAGE_BACKEND=local
MAX_CONCURRENT_TRANSCRIPTIONS=3
MAX_FILE_SIZE=104857600
```

### NVIDIA Riva Setup

1. **Install NVIDIA Riva** following the [official guide](https://docs.nvidia.com/deeplearning/riva/user-guide/docs/quick-start-guide.html)
2. **Configure for ASR** with speaker diarization
3. **Start Riva service** on port 50051
4. **Update RIVA_URI** in your `.env` file

See our [detailed Riva setup guide](docs/riva-setup.md) for step-by-step instructions.

## 🚀 Deployment

### Production Deployment

```bash
# Build and deploy
make build
make up

# Monitor
make logs
make health
```

### Docker Compose Production

The production setup includes:
- **Multi-stage builds** for optimized images
- **Health checks** for all services  
- **Resource limits** and logging
- **Nginx reverse proxy** with SSL support
- **Redis caching** for performance

### Scaling Considerations

- **Horizontal scaling**: Run multiple API replicas
- **Load balancing**: Use nginx upstream
- **Storage**: Consider S3 for file storage
- **Monitoring**: Add Prometheus + Grafana
- **Security**: Enable SSL, API rate limiting

## 🔒 Security

### Production Checklist

- [ ] Configure SSL/TLS certificates
- [ ] Set strong API keys and rotate regularly
- [ ] Enable CORS restrictions
- [ ] Add API rate limiting  
- [ ] Secure file upload validation
- [ ] Configure firewall rules
- [ ] Enable audit logging
- [ ] Regular security updates

### Data Privacy

- **HIPAA Compliance**: Configure for healthcare use
- **Data Encryption**: At rest and in transit
- **Access Controls**: Role-based permissions
- **Audit Trail**: Complete activity logging
- **Data Retention**: Configurable cleanup policies

## 🧪 Testing

```bash
# Run all tests
make test

# API tests
cd apps/api && pytest

# UI tests  
cd apps/ui && npm test

# Integration tests
make test-integration
```

## 📊 Monitoring

### Health Endpoints

- **API Health**: `GET /api/health/`
- **Service Status**: Monitor NVIDIA Riva, LLM API
- **Resource Usage**: Memory, CPU, disk space

### Logging

Structured JSON logging with:
- Request/response logging
- Error tracking  
- Performance metrics
- Security events

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch
3. **Commit** your changes
4. **Push** to the branch  
5. **Create** a Pull Request

### Development Guidelines

- **Code Style**: Use `make fmt` for formatting
- **Type Safety**: Full TypeScript + Python typing
- **Testing**: Add tests for new features
- **Documentation**: Update docs for changes

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Getting Help

- **Documentation**: Check the [docs/](docs/) directory
- **Issues**: Create a GitHub issue
- **Discussions**: Use GitHub Discussions
- **Security**: Email security@example.com

### Common Issues

**Q: NVIDIA Riva connection failed**  
A: Ensure Riva is running on the correct port and accessible from Docker

**Q: LLM API timeouts**  
A: Check your API key and network connection to NVIDIA API

**Q: Frontend build fails**  
A: Clear node_modules and reinstall: `rm -rf node_modules && npm install`

---

**Built with ❤️ for healthcare professionals**  
*Making medical documentation faster, more accurate, and less burdensome*
