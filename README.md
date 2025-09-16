![image](./images/ambientprovider.png)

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
   - NVIDIA GPU with 16GB+ VRAM (for NVIDIA Riva ie: NVIDIA RTX, T4, L4))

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

## Create python virtual environment
There are multiple environment management frameworks, this work uses [Anaconda](https://www.anaconda.com) and Python version 3.13. Assuming an Ununtu Install:

```
wget https://repo.anaconda.com/archive/Anaconda3-2024.10-1-Linux-x86_64.sh
chmod +x Anaconda3-2024.10-1-Linux-x86_64.sh
bash Anaconda3-2024.10-1-Linux-x86_64.sh

conda create --name myenv python=3.13

```

## Install python libraries/dependencies
The [requirements.txt](./requirements.txt) should have all the necessary libraries to run this workflow. Once installed and the virtual environment is activated:

&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;```pip install -r requirements.txt```




## Dataset download
The dataset example used in this workflow can be obtained from [Hugging Face](https://huggingface.co/datasets/yfyeung/medical) and consists of simulated patient-physician interactions. If running the application (ui_app.py), download the mp3 audio files to your local workstation. If exploring the [Jupyter notebook](./transcribe_audio_and_generate_note.ipynb), download the dataset into a sub-directory called "dataset".

# Jupyter Notebook Exploration
Use the jupyter notebook to develop an understanding of the sample transcription workflow.

# Start Application

To start the application, ensure you're in the virtual environment and then:

&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;```python ui_app.py```

# The Application UI
Once the application is started, navigate your browser to http://your-machine-ip:7866, the UI should look something like this:

![image](./ambient_provider_ui.png)

Select an MP3 from the downloaded dataset, or your own MP3. Click Transcribe (can also listen to the audio). Once the transcript is complete, Click Summarize Visit to obtain a summary of the visit.

