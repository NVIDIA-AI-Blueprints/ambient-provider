![image](./images/ambientprovider.png)

## Table of Contents

- [Ambient Provider](#ambient-provider)
  - [Summary](#summary)
  - [Key Capabilities](#key-capabilities)
  - [System Architecture](#system-architecture)
- [Getting Started](#getting-started)
  - [Prerequisites at a Glance](#prerequisites-at-a-glance)
  - [NGC Account](#ngc-account)
  - [HW Requirements](#hw-requirements)
  - [NVIDIA Riva Setup](#nvidia-riva-setup)
  - [Dataset Download](#dataset-download)
  - [Installation](#installation)
- [Using the Platform](#using-the-platform)
    - [Basic workflow](#basic-workflow)
    - [Advanced Features](#advanced-features)
- [Production Deployment](#production-deployment)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)
- [Conclusion](#conclusion)


# Ambient Provider

## Summary
Ambient Provider is a comprehensive platform that converts audio recordings of medical consultations into structured clinical notes. The system uses NVIDIA Riva for accurate speech recognition with speaker diarization, combined with reasoning large language models to generate medical documentation.

## Key Capabilities
- **Audio Transcription**: Upload audio files and get accurate transcripts with speaker identification
- **AI Note Generation**: Transform transcripts into structured medical notes (SOAP, Progress Notes, Custom formats)
- **Real-time Processing**: Watch as your notes are generated with live progress updates
- **Professional Editor**: Edit and refine notes with rich text editing and citation support
- **Template System**: Use built-in templates or create custom formats for your practice

## System Architecture

The platform consists of three main components working together:

- **Frontend (React)**: Modern web interface for file upload, note editing, and real-time progress tracking
- **Backend (FastAPI)**: Python API server handling transcription orchestration and note generation  
- **External Services**: NVIDIA Riva for speech recognition and NVIDIA API Catalog for reasoning models




# Getting Started
There are two key components to this transcription workflow. 
1) The Riva ASR transcription services with diarization 
2) The [llama-3.3-nemotron-super-49b-v1](https://build.nvidia.com/nvidia/llama-3_3-nemotron-super-49b-v1) reasoning model. 

This getting started guide will help you set up the necessary hardware and api keys to be able to run the ambeint provider developer example.

## Prerequisites at a Glance
The bullet points below highlight an overview of the steps in this getting started guide:
- **Setup NGC account**: Setting up account to download resources
- **Ensure valid HW**: Confirm your system has the required HW
- **Install SW**: Clone the repository and establish environment
- **Install Riva**: Deploy Riva for ASR and diarization

## NGC Account
Setup an account on [NGC](https://ngc.nvidia.com) using the procedure in the [NGC user guide](https://docs.nvidia.com/ngc/gpu-cloud/ngc-user-guide/index.html). This is needed in order to obtain the necessary NGC API key credentials required to pull the [Riva Speech Skills SDK](https://catalog.ngc.nvidia.com/orgs/nvidia/teams/riva/containers/riva-speech) container and access the cloud api endpoints.

Once your NGC credentials and Cloud account is setup, obtain the NVIDIA_API_KEY to be able to access the [NVIDIA API catalog endpoints](https://build.nvidia.com) (AI Models, etc.). 

## HW Requirements
1. **Hardware Requirements**:
   - NVIDIA GPU with 16GB+ VRAM (for NVIDIA Riva ie: NVIDIA RTX, T4, L4)

2. **Software Requirements**:
   - Docker & Docker Compose v2.0+
   - Git (for cloning repository)

3. **API Keys**:
   - NVIDIA API Key (from above)
   - Network access to NVIDIA Riva deployment

## NVIDIA Riva Setup
Currently, there are no Riva ASR NIMs available that support speaker diarization. The solution in the meantime is to stand up a Riva service using the SDK and access the ASR pipeline with the diarization accessory model via API. Assuming you have secured a server with a GPU, The instructions to stand up the Riva SDK can be found [here](https://docs.nvidia.com/deeplearning/riva/user-guide/docs/quick-start-guide/asr.html). 

NVIDIA Riva is required for speech recognition and diarization. Here's a quick setup:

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

   You should see something like the following:

    ```
    680759c6ffad   nvcr.io/nvidia/riva/riva-speech:2.19.0                       "/opt/nvidia/nvidia_…"   3 hours ago   Up 3 hours                 0.0.0.0:50000->50000/tcp, :::50000->50000/tcp, 0.0.0.0:50051->50051/tcp, :::50051->50051/tcp, 0.0.0.0:32773->8000/tcp, :::32773->8000/tcp, 0.0.0.0:32772->8001/tcp, :::32772->8001/tcp, 0.0.0.0:32771->8002/tcp, :::32771->8002/tcp   riva-speech
    ```

## Dataset download
The dataset example used in this workflow can be obtained from [Hugging Face](https://huggingface.co/datasets/yfyeung/medical) and consists of simulated patient-physician interactions. If running the application (ui_app.py), download the mp3 audio files to your local workstation. If exploring the [Jupyter notebook](./transcribe_audio_and_generate_note.ipynb), download the dataset into a sub-directory called "dataset" that is parallel in scope to the ambient-scribe directory.

## Installation
1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd ambientprovider/ambient-scribe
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

# Using the Platform
![ambientprovider UI](images/ambient_provider_ui.png)

## Basic Workflow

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

## Advanced Features

### Template Customization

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


# Production Deployment

## Production Setup

1. **Build production images**:
   ```bash
   make build
   ```

2. **Start production services**:
   ```bash
   make up
   ```

# Troubleshooting
## Common Issues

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

## Debug Commands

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


# Conclusion

Ambient Scribe provides a complete solution for converting medical conversations into structured clinical documentation. The platform combines the power of NVIDIA's speech recognition technology with advanced AI reasoning to create accurate, professional medical notes.

The modular architecture allows for easy customization and extension, while the Docker-based deployment ensures consistent behavior across different environments. Whether you're processing a single consultation or building a larger healthcare documentation workflow, Ambient Scribe provides the tools and flexibility you need.
