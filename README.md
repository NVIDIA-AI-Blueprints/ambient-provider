![image](./images/ambientprovider.png)

# Prerequisites
Setup an account on [NGC](https://ngc.nvidia.com) using the procedure in the [NGC user guide](https://docs.nvidia.com/ngc/gpu-cloud/ngc-user-guide/index.html). This is needed in order to obtain the necessary NGC API key credentials required to pull the [Riva Speech Skills SDK](https://catalog.ngc.nvidia.com/orgs/nvidia/teams/riva/containers/riva-speech) container.

Once your NGC credentials and Cloud account is setup, it is also a good idea to obtain the NVIDIA_API_KEY to be able to access the [NVIDIA API catalog endpoints](https://build.nvidia.com) (AI Models, etc.). 

# HW Requirements
There are two key components to this transcription workflow. 1) The Riva ASR transcription services with diarization 2) The [llama-3.3-nemotron-super-49b-v1](https://build.nvidia.com/nvidia/llama-3_3-nemotron-super-49b-v1) reasoning model. This workflow assumes the usage of the NVIDIA api-catalog endpoint for the reasoning model. A GPU with at least 16GB of Memory (NVIDIA RTX, T4, L4) is required for the Riva ASR transcription. 


# Create python virtual environment
There are multiple environment management frameworks, this work uses [Anaconda](https://www.anaconda.com) and Python version 3.13. Assuming an Ununtu Install:

```
wget https://repo.anaconda.com/archive/Anaconda3-2024.10-1-Linux-x86_64.sh
chmod +x Anaconda3-2024.10-1-Linux-x86_64.sh
bash Anaconda3-2024.10-1-Linux-x86_64.sh

conda create --name myenv python=3.13

```

# Install python libraries/dependencies
The [requirements.txt](./requirements.txt) should have all the necessary libraries to run this workflow. Once installed and the virtual environment is activated:

&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;```pip install -r requirements.txt```


# Setup Riva SDK Speech Recognition Pipeline w/ Diarization
Currently, there are no Riva ASR NIMs available that support speaker diarization. The solution in the meantime is to stand up a Riva service using the SDK and access the ASR pipeline with the diarization accessory model via API. Assuming you have secured a server with a GPU, The instructions to stand up the Riva SDK can be found [here](https://docs.nvidia.com/deeplearning/riva/user-guide/docs/quick-start-guide/asr.html). Upon downloading the SDK, the following needs to be done:

1. under riva_quickstart_v2.19.0, edit config.sh and set the following variables/fields:<br>
    service_enabled_asr=true<br>
    service_enabled_nlp=false<br>
    service_enabled_tts=false<br>
    service_enabled_nmt=false<br>

    asr_acoustic_model=("parakeet_1.1b") ##note only parakeet_1.1b has offline diarization support in the SDK <br>
    asr_language_code=("en-US")<br>

    deploy_offline_diarizer=true<br>
2. Now you are ready to start the Riva ASR service:<br>
&nbsp;&nbsp;&nbsp;bash riva_init.sh<br>
&nbsp;&nbsp;&nbsp;bash riva_start.sh

3. Verify the Riva Speech Skills Service deployment<br>
&nbsp;&nbsp;&nbsp;```docker ps -a```<br>
Should yield something like this:

680759c6ffad   nvcr.io/nvidia/riva/riva-speech:2.19.0                       "/opt/nvidia/nvidia_…"   3 hours ago   Up 3 hours                 0.0.0.0:50000->50000/tcp, :::50000->50000/tcp, 0.0.0.0:50051->50051/tcp, :::50051->50051/tcp, 0.0.0.0:32773->8000/tcp, :::32773->8000/tcp, 0.0.0.0:32772->8001/tcp, :::32772->8001/tcp, 0.0.0.0:32771->8002/tcp, :::32771->8002/tcp   riva-speech

# Dataset download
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

