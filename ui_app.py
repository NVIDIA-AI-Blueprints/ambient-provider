# Import libraries for application
import gradio as gr
import soundfile as sf
import numpy as np

import os
import io
import riva.client
#import IPython.display as ipd
import numpy as np
import librosa
from dotenv import load_dotenv, find_dotenv


load_dotenv(find_dotenv(),override=True)
NVIDIA_API_KEY=os.environ['NVIDIA_API_KEY']
SYSTEM_PROMPT=os.environ.get('SYSTEM_PROMPT', 'You are a medical professional creating clinical notes. Be concise and accurate.')

print("Using API KEY:",NVIDIA_API_KEY)


js_func = """
function refresh() {
    const url = new URL(window.location);
    if (url.searchParams.get('__theme') !== 'dark') {
        url.searchParams.set('__theme', 'dark');
        window.location.href = url.href;
    }
}
"""

#File I/O
#Riva supports .wav format, so require a function that takes mp3 and creates an wav Audio object 

def mp3_to_wav_audio(file):
    """
    Function for extracting audio from various media files (mp4, mp3, wav, etc.). Audio is stored in 
    memory buffer via io.BytesIO() for future use.

    file: str
        file location.
    """
    # Convert audio to wav, set sr to None to maintain input sample rate.
    y, sr = librosa.load(file, sr=None)

    # Write audio to buffer instead of file
    wav_data = io.BytesIO()
    sf.write(wav_data, y, sr, format='wav')
    #wav_data = Audio(data=y, rate=sr)
    
    # Reset the pointer to the beginning of the audio stream
    wav_data.seek(0)
    return(wav_data)


def transcribe(audio):
    # Placeholder for transcription logic
  
    uri = "localhost:50051"
    #uri = "10.110.20.101:50051" # Abood's machine with the multilingual TTS model
    #uri = "10.34.4.244:50058" # Colossus machine
    
    auth = riva.client.Auth(uri=uri)
    asr_service = riva.client.ASRService(auth)
    
    #path="output_wave.wav"
    #print(f"Loading {audio}")
    # with open(audio, 'rb') as f:
    #     data = f.read()
    data = mp3_to_wav_audio(audio)

    #model_name = 'conformer-unified-ml-cs-ja-en-JP-asr-offline-asr-bls-ensemble' # Model running on Abood's machine
    model_name = 'parakeet-1.1b-en-US-asr-offline-silero-vad-asr-bls-ensemble'
    #model_name = 'kotoba-whisper-v2.2-ja-JP-asr-offline-asr-bls-ensemble'

    #language = 'ja-en-JP'
    language='en-US'
    #language='ja-JP'

    # Creating RecognitionConfig
    config = riva.client.RecognitionConfig(
        language_code=language,
        max_alternatives=1,
        enable_automatic_punctuation=True,
        enable_word_time_offsets=True,
        model=model_name
    )

    # Use utility function to add SpeakerDiarizationConfig with enable_speaker_diarization=True
    # Value of max_speaker_count in SpeakerDiarizationConfig has no effect as of now. It will be honoured in future.
    riva.client.asr.add_speaker_diarization_to_config(config, diarization_enable=True, diarization_max_speakers=2)


    # ASR inference call with Recognize
    response = asr_service.offline_recognize(data.read(), config)
    print(response.results[0].alternatives[0].transcript)
    #print(response)

    resp = format_response(response)
    print(f"####RESP   ",resp)   
    return resp

def format_response(input):
    word_attribution_tuple = []
    for result in input.results:
        print("####R  ",result)
        for word in result.alternatives[0].words:
            print(f"####W   ", word)
            word_attribution_tuple.append((word.speaker_tag, word.word))
            
    coalesced_result = coalesce_tuples(word_attribution_tuple)
    transcript_str = '\n'.join(['speaker_' + str(item[0]) + ': ' + item[1] for item in coalesced_result])
    return transcript_str

def coalesce_tuples(input_tuples):
    """
    Function for formatting text output from diarization model into narative text.

    input_tuples: list[tuple(int, str)]
      Ordered list of tuple with speaker attribution and text transcript.

    output: str
      Formatted text string.
    """
    result = []
    current_num = None
    current_words = []

    for num, word in input_tuples:
        if num != current_num:
            if current_words:
                result.append((current_num, ' '.join(current_words)))
            current_num = num
            current_words = [word]
        else:
            current_words.append(word)

    # Add the last group
    if current_words:
        result.append((current_num, ' '.join(current_words)))

    return(result)

from openai import OpenAI

client = OpenAI(
  base_url = "https://integrate.api.nvidia.com/v1",
  api_key = NVIDIA_API_KEY
)

def reasoning_output(transcript):
    prompt = """
    You are provided with a transcript from an interaction between a clinician and a patient during a visit to the clinic. ONLY use information from the provided transcript, 
    do not assume, estimate or approximate anything about the patient's vitals. You are to take this transcript and build out a medical note in SOAP format. Only use SOAP as the format 
    to produce the final output. Highlight the key headings of the SOAP note in markdown format. Produce the output in English text. Here is the transcript:
    
    %s

    """ % (transcript)
    
    thinking = "on"
    
    resp = client.chat.completions.create(
        model="nvidia/llama-3.3-nemotron-super-49b-v1",
        messages=[
            {"role": "system", "content": f"{SYSTEM_PROMPT} - detailed thinking {thinking}"},
            {"role": "user", "content": prompt},
        ],
        max_tokens=4096,
        stream=True,
    )

    #output = resp.choices[0].message.content


    # Iterate over the stream of response chunks
    story = ""
    for chunk in resp:
        # Extract the new content token if present
        delta = chunk.choices[0].delta.content or ""
        #print(delta, end="", flush=True)  # Print as it arrives
        story += delta
        yield story

    return story

def generate_soap(transcription):
    # Placeholder for SOAP note generation logic
    return "SOAP Note output here"

with gr.Blocks(title = "Ambient Provider Transcription", theme=gr.themes.Default(primary_hue=gr.themes.colors.green, secondary_hue=gr.themes.colors.green), js=js_func) as demo:

    gr.Markdown("# Ambient Provider Transcription")

    with gr.Row():
        # Left pane (scale=1)
        with gr.Column(scale=1):
            audio_input = gr.Audio(label="Upload Audio File", type="filepath")
            #print(f"Filepath {audio_input}")
            with gr.Row():
                transcribe_btn = gr.Button("Transcribe")
                reasoning_btn = gr.Button("Summarize Visit")

        # Right pane (scale=2)
        with gr.Column(scale=2):
            transcription_box = gr.Textbox(label="Transcription", interactive=True, autoscroll=False, lines=20)
            reasoning_box    = gr.Textbox(label="Summarize Visit",interactive=True, autoscroll=False, lines=20)
            
    # Wire up button clicks
    transcribe_btn.click(fn=transcribe, inputs=audio_input, outputs=transcription_box)
    reasoning_btn.click(fn=reasoning_output, inputs=transcription_box, outputs=reasoning_box)
    #demo.queue()

if __name__ == "__main__":
    demo.launch(server_name="0.0.0.0", server_port=7866,quiet=True,)


