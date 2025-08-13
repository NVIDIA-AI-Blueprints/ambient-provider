# Ambient Scribe - User Guide

> **Professional AI-Powered Medical Documentation Platform**  
> Transform patient-provider conversations into structured medical notes with advanced speech recognition and AI reasoning.

## Overview

Ambient Scribe is a comprehensive platform that converts audio recordings of medical consultations into structured clinical notes. The system uses NVIDIA Riva for accurate speech recognition with speaker diarization, combined with large language models to generate professional medical documentation.

### Key Capabilities

- **Audio Transcription**: Upload audio files and get accurate transcripts with speaker identification
- **AI Note Generation**: Transform transcripts into structured medical notes (SOAP, Progress Notes, Custom formats)
- **Real-time Processing**: Watch as your notes are generated with live progress updates
- **Professional Editor**: Edit and refine notes with rich text editing and citation support
- **Template System**: Use built-in templates or create custom formats for your practice

## System Architecture

The platform consists of three main components working together:

- **Frontend (React)**: Modern web interface for file upload, note editing, and real-time progress tracking
- **Backend (FastAPI)**: Python API server handling transcription orchestration and note generation  
- **External Services**: NVIDIA Riva for speech recognition and NVIDIA API Catalog for AI reasoning

## Repository Structure

Understanding the codebase organization:

```
AmbientProvider/
├── ambient-scribe/                    # Main application
│   ├── apps/
│   │   ├── api/                      # Python FastAPI backend
│   │   │   ├── ambient_scribe/
│   │   │   │   ├── main.py           # FastAPI application entry
│   │   │   │   ├── models.py         # Data models (Pydantic)
│   │   │   │   ├── routers/          # API endpoints
│   │   │   │   │   ├── transcribe.py # Audio transcription
│   │   │   │   │   ├── notes.py      # Note generation
│   │   │   │   │   ├── templates.py  # Template management
│   │   │   │   │   └── health.py     # Health monitoring
│   │   │   │   ├── services/         # Core business logic
│   │   │   │   │   ├── asr.py        # Speech recognition
│   │   │   │   │   ├── llm.py        # AI note generation
│   │   │   │   │   └── templates.py  # Template processing
│   │   │   │   └── utils/            # Utilities
│   │   │   └── pyproject.toml        # Python dependencies
│   │   └── ui/                       # React frontend
│   │       ├── src/
│   │       │   ├── app/App.tsx       # Main application
│   │       │   ├── components/       # UI components
│   │       │   └── lib/              # API client & types
│   │       └── package.json          # Node.js dependencies
│   ├── infra/                        # Infrastructure & deployment
│   │   ├── docker/                   # Docker configurations
│   │   ├── compose.dev.yml           # Development setup
│   │   └── compose.prod.yml          # Production setup
│   ├── templates/                    # Jinja2 note templates
│   ├── scripts/                      # Setup utilities
│   └── Makefile                      # Build commands
└── Documentation files (*.md)        # Comprehensive guides
```

### Key Files to Know

- **`ambient-scribe/Makefile`**: All build and deployment commands
- **`apps/api/.env`**: Environment configuration (API keys, settings)
- **`templates/*.j2`**: Medical note templates (customizable)
- **`apps/api/ambient_scribe/main.py`**: API server entry point
- **`apps/ui/src/app/App.tsx`**: Frontend application entry point

## Quick Setup Guide

### Prerequisites

1. **Hardware Requirements**:
   - 8GB+ RAM (16GB recommended)
   - 10GB+ disk space
   - NVIDIA GPU with 16GB+ VRAM (for NVIDIA Riva)

2. **Software Requirements**:
   - Docker & Docker Compose v2.0+
   - Git (for cloning repository)

3. **API Keys**:
   - NVIDIA API Key ([get here](https://build.nvidia.com))
   - Access to NVIDIA Riva server

### NVIDIA Riva Setup

NVIDIA Riva is required for speech recognition. Here's a quick setup:

1. **Download Riva SDK**:
   ```bash
   wget https://catalog.ngc.nvidia.com/orgs/nvidia/teams/riva/resources/riva_quickstart
   tar -xzf riva_quickstart_v2.19.0.tar.gz
   cd riva_quickstart_v2.19.0
   ```

2. **Configure Riva** (edit `config.sh`):
   ```bash
   service_enabled_asr=true
   service_enabled_nlp=false
   service_enabled_tts=false
   asr_acoustic_model=("parakeet_1.1b")
   deploy_offline_diarizer=true
   ```

3. **Start Riva services**:
   ```bash
   bash riva_init.sh
   bash riva_start.sh
   ```

4. **Verify Riva is running**:
   ```bash
   docker ps -a | grep riva
   ```

### Installation Steps

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd AmbientProvider/ambient-scribe
   ```

2. **Bootstrap the environment**:
   ```bash
   make bootstrap
   ```
   This command:
   - Creates necessary directories
   - Sets up environment files
   - Validates dependencies

3. **Configure environment variables**:
   ```bash
   # Edit the API configuration
   nano apps/api/.env
   ```
   
   Required settings:
   ```bash
   # NVIDIA API Configuration (Required)
   NVIDIA_API_KEY=your_nvidia_api_key_here
   RIVA_URI=your-riva-server:50051
   
   # Optional: OpenAI as fallback
   OPENAI_API_KEY=your_openai_key_here
   
   # Application Settings
   MAX_FILE_SIZE=100000000    # 100MB max file size
   MAX_CONCURRENT_TRANSCRIPTIONS=3
   ```

4. **Start the development environment**:
   ```bash
   make dev
   ```

5. **Access the applications**:
   - **UI**: http://localhost:5173
   - **API Documentation**: http://localhost:8000/api/docs
   - **Health Check**: http://localhost:8000/api/health

## Using the Platform

### Basic Workflow

1. **Upload Audio File**:
   - Drag and drop an audio file (MP3, WAV, M4A, FLAC)
   - Supported formats are automatically validated
   - Maximum file size: 100MB (configurable)

2. **Transcription Process**:
   - Audio is converted to 16kHz mono WAV format
   - NVIDIA Riva processes with speaker diarization
   - Transcript segments are created with timestamps and speaker tags

3. **Select Note Template**:
   - Choose from available templates:
     - **SOAP Default**: Standard Subjective, Objective, Assessment, Plan format
     - **Progress Note**: For follow-up visits
     - **Custom templates**: Created by your organization

4. **Generate Medical Note**:
   - AI processes the transcript using the selected template
   - Real-time progress is shown with processing traces
   - Note sections are generated and displayed incrementally

5. **Edit and Refine**:
   - Use the rich text editor to modify content
   - Citations automatically link note content to transcript segments
   - Autocomplete suggests content from the transcript

6. **Export and Save**:
   - Copy note to clipboard
   - Save for future reference
   - Export in various formats

### Advanced Features

#### Template Customization

Create custom templates by adding Jinja2 files to the `templates/` directory:

```jinja2
{# 
Template: Custom Cardiology Note
Description: Specialized template for cardiac consultations
Sections: chief_complaint, history, examination, assessment, plan
#}

# Cardiology Consultation

## Chief Complaint
{{ chief_complaint or "No chief complaint documented" }}

## History of Present Illness
{{ history or "No history documented" }}

## Physical Examination
### Cardiovascular
{{ cardiovascular or "No cardiac examination findings" }}

## Assessment
{{ assessment or "No assessment provided" }}

## Plan
{{ plan or "No treatment plan documented" }}
```

#### Real-time Processing Traces

The platform provides detailed traces during note generation:

- **Transcript Formatting**: How the transcript is prepared for AI processing
- **LLM Processing**: Real-time AI reasoning steps
- **Template Rendering**: How content is structured using templates
- **Citation Extraction**: Links between note content and transcript segments

#### Speaker Identification

The system automatically identifies different speakers:
- **Speaker 0**: Typically the patient
- **Speaker 1**: Typically the healthcare provider
- **Additional speakers**: Nurses, family members, etc.



## Production Deployment

### Production Setup

1. **Build production images**:
   ```bash
   make build
   ```

2. **Start production services**:
   ```bash
   make up
   ```

### Monitoring and Health

- **Health Endpoint**: `GET /api/health` - Check system status
- **Metrics**: Built-in performance metrics
- **Logging**: Structured JSON logs for easy parsing
- **Alerts**: Configure monitoring for key metrics

## Best Practices

### Audio Quality
- Use high-quality recordings (16kHz+ sample rate)
- Minimize background noise
- Ensure clear speaker separation
- Test with sample files first

### Template Design
- Keep sections focused and specific
- Use meaningful section names
- Include fallback text for empty sections
- Test templates with various transcript types

### Performance Optimization
- Monitor file sizes (larger files take longer to process)
- Use appropriate transcription concurrency limits
- Consider caching for frequently used templates
- Monitor API response times

### Security Considerations
- Rotate API keys regularly
- Use HTTPS in production
- Implement proper access controls
- Enable audit logging
- Consider data encryption for sensitive recordings

## Troubleshooting

### Common Issues

**Transcription fails with "Riva connection error"**:
- Verify Riva server is running: `docker ps | grep riva`
- Check network connectivity to Riva server
- Ensure RIVA_URI is correctly configured

**Note generation times out**:
- Check NVIDIA API key validity
- Verify network connectivity to NVIDIA API
- Consider shorter audio files or chunking

**Frontend not loading**:
- Ensure all services are running: `make health`
- Check browser console for errors
- Verify port 5173 is accessible

**Audio upload fails**:
- Check file format is supported
- Verify file size is under limit
- Ensure sufficient disk space

### Debug Commands

```bash
# Check service status
make health

# View real-time logs
make logs

# Access API container for debugging
make shell-api

# Access UI container for debugging  
make shell-ui

# Clean and restart everything
make clean && make dev
```

### Getting Help

1. **Check logs**: `make logs` for detailed error information
2. **Health check**: `make health` to verify all services
3. **Documentation**: Review the comprehensive technical documentation
4. **Community**: Create issues or discussions in the repository

## Conclusion

Ambient Scribe provides a complete solution for converting medical conversations into structured clinical documentation. The platform combines the power of NVIDIA's speech recognition technology with advanced AI reasoning to create accurate, professional medical notes.

The modular architecture allows for easy customization and extension, while the Docker-based deployment ensures consistent behavior across different environments. Whether you're processing a single consultation or building a larger healthcare documentation workflow, Ambient Scribe provides the tools and flexibility you need.

For detailed technical information, architecture specifics, and advanced configuration options, refer to the comprehensive documentation files included in the repository.