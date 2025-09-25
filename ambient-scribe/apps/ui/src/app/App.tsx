import { useState, useEffect, useRef } from 'react'
import { AudioDropzone } from '@/components/AudioDropzone'
import { TemplatePicker } from '@/components/TemplatePicker'
import { NoteEditor } from '@/components/NoteEditor'
import { TracePanel } from '@/components/TracePanel'
import { TranscriptViewer } from '@/components/TranscriptViewer'
import { NotesList } from '@/components/NotesList'
import { Toaster } from '@/components/Toaster'
import { AudioPlayer, AudioPlayerRef } from '@/components/AudioPlayer'
import AmbientScribeAPI from '@/lib/api'
import { Transcript, TraceEvent, TemplateInfo, NoteResponse } from '@/lib/schema'
import { Health, Microphone, FolderOpen } from '@nv-brand-assets/react-icons-inline'
import { AppBar, Button, Text, ThemeProvider } from '@kui/react'
import { Volume2, FileText } from 'lucide-react'

function App() {
  // Configuration - toggle between streaming and offline transcription
  // Read from environment variable, default to true if not set
  const useStreaming = import.meta.env.VITE_USE_STREAMING !== 'false'
  
  // State management
  const [transcript, setTranscript] = useState<Transcript | null>(null)
  const [currentPartial, setCurrentPartial] = useState<{text: string, speaker: string, speaker_tag: number} | null>(null)
  const [note, setNote] = useState<string>('')
  const [traces, setTraces] = useState<TraceEvent[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<string>('soap_default')
  const [templates, setTemplates] = useState<TemplateInfo[]>([])
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [noteState, setNoteState] = useState<'empty' | 'template' | 'generating' | 'complete'>('empty')
  
  // Session management
  const [currentNoteId, setCurrentNoteId] = useState<string | null>(null)
  const [generatedNotes, setGeneratedNotes] = useState<Set<string>>(new Set()) // Track which transcript+template combos have been generated
  const [lockedTemplates, setLockedTemplates] = useState<Set<string>>(new Set()) // Track which templates are locked for current transcript
  const [refreshNotesList, setRefreshNotesList] = useState<(() => void) | null>(null)
  const [notesRefreshTrigger, setNotesRefreshTrigger] = useState(0) // Direct trigger for notes refresh
  
  // Audio player ref for seeking functionality
  const audioPlayerRef = useRef<AudioPlayerRef>(null)

  // Load templates on mount
  useEffect(() => {
    loadTemplates()
    loadExistingNotes()
  }, [])

  const loadTemplates = async () => {
    try {
      const templateList = await AmbientScribeAPI.listTemplates()
      setTemplates(templateList)
    } catch (error) {
      console.error('Failed to load templates:', error)
    }
  }

  const loadExistingNotes = async () => {
    try {
      const notes = await AmbientScribeAPI.listNotes()
      const generated = new Set<string>()
      notes.forEach(note => {
        if (note.transcript_id) {
          generated.add(`${note.transcript_id}_${note.template_used}`)
        }
      })
      setGeneratedNotes(generated)
    } catch (error) {
      console.error('Failed to load existing notes:', error)
    }
  }

  // Helper functions for session management
  const createNewSession = () => {
    setTranscript(null)
    setNote('')
    setTraces([])
    setNoteState('empty')
    setCurrentNoteId(null)
    setLockedTemplates(new Set())
    // Don't reset selectedTemplate - keep user's choice
  }

  const loadNoteSession = (noteResponse: NoteResponse, transcriptData: Transcript) => {
    setTranscript(transcriptData)
    setNote(noteResponse.note_markdown)
    setTraces(noteResponse.trace_events)
    setNoteState('complete')
    setCurrentNoteId(noteResponse.id || `${transcriptData.id}_${noteResponse.template_used}`)
    setSelectedTemplate(noteResponse.template_used)
    
    // Lock this template for this transcript since it's already generated
    setLockedTemplates(new Set([noteResponse.template_used]))
  }

  const getCurrentSessionKey = (): string | null => {
    return transcript ? `${transcript.id}_${selectedTemplate}` : null
  }

  const isCurrentSessionGenerated = (): boolean => {
    const sessionKey = getCurrentSessionKey()
    return sessionKey ? generatedNotes.has(sessionKey) : false
  }

  const isTemplateLockedForCurrentTranscript = (templateName: string): boolean => {
    return transcript ? lockedTemplates.has(templateName) : false
  }

  const handleNoteDeleted = (deletedNoteId: string) => {
    // If the deleted note was the currently viewed note, clear the session
    if (currentNoteId === deletedNoteId) {
      createNewSession()
    }
    
    // Remove from generated notes set
    const sessionKey = `${deletedNoteId.split('_')[0]}_${deletedNoteId.split('_').slice(1).join('_')}`
    setGeneratedNotes(prev => {
      const newSet = new Set(prev)
      newSet.delete(sessionKey)
      return newSet
    })
  }

  // Prefill the note with the selected template's rendered content so the
  // editor shows a template before LLM is used. Refresh when template changes.
  useEffect(() => {
    const prefill = async () => {
      // Don't prefill during generation, but allow prefill during transcription
      if (isGenerating) return
      
      // Don't prefill if we're viewing a completed note from a different template
      if (noteState === 'complete' && currentNoteId) return
      
      // Only prefill if we don't have a transcript (initial state) or noteState is 'template' or we're transcribing
      if (!transcript || noteState === 'template' || isTranscribing) {
        try {
          if (selectedTemplate) {
            const preview = await AmbientScribeAPI.previewTemplate(selectedTemplate)
            if (preview?.rendered_content && preview.rendered_content.trim().length > 0) {
              setNote(preview.rendered_content)
              setNoteState('template')
              return
            }
          }
        } catch (error) {
          console.error('Failed to preview template:', error)
        }

        // Fallback: build a simple skeleton from template sections if available
        const info = templates.find(t => t.name === selectedTemplate)
        if (info && (noteState === 'empty' || noteState === 'template' || isTranscribing)) {
          const skeleton = (info.sections || [])
            .map(s => `## ${s.charAt(0).toUpperCase() + s.slice(1)}\n\n*This section will be populated when you generate a note from your audio transcript.*\n`)
            .join('\n')
          if (skeleton.trim().length > 0) {
            setNote(skeleton)
            setNoteState('template')
          }
        }
      }
    }
    prefill()
  }, [selectedTemplate, isGenerating, isTranscribing, templates, transcript, noteState])

  // Helper to update content under a section header while keeping headers intact
  const updateSectionContent = (markdown: string, sectionKey: string, newContent: string) => {
    const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const toTitle = (s: string) => s
      .replace(/_/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase())

    const candidateTitles = [
      toTitle(sectionKey),
      toTitle(sectionKey).replace('And Plan', 'and Plan'), // minor casing variation
    ]

    let updated = markdown
    for (const title of candidateTitles) {
      const headerPattern = new RegExp(`^(#{2,6})\\s+${escapeRegex(title)}\\s*$`, 'mi')
      const match = headerPattern.exec(updated)
      if (!match || match.index === undefined) continue

      const headerEnd = match.index + match[0].length
      const afterHeader = updated.slice(headerEnd)
      const nextHeaderMatch = /^(#{1,6})\s+/m.exec(afterHeader)
      const contentStart = headerEnd
      const contentEnd = nextHeaderMatch ? headerEnd + nextHeaderMatch.index : updated.length

      const before = updated.slice(0, contentStart)
      const after = updated.slice(contentEnd)
      const replacement = `\n${newContent.trim()}\n`
      return `${before}${replacement}${after}`
    }

    // If header was not found, append a new section at the end
    const fallbackTitle = toTitle(sectionKey)
    const separator = updated.endsWith('\n') ? '' : '\n\n'
    return `${updated}${separator}## ${fallbackTitle}\n${newContent.trim()}\n`
  }

  const handleAudioUpload = async (file: File) => {
    setIsTranscribing(true)
    setTranscript(null)
    setCurrentPartial(null) // Clear any partial results from previous transcription
    setCurrentNoteId(null) // Clear current note ID when uploading new audio
    // Don't clear the note completely - let the template remain visible during transcription
    setTraces([])
    setNoteState('template') // Ensure we're in template state during transcription
    setLockedTemplates(new Set()) // Clear any previous locks since we're starting fresh

    try {
      
      if (useStreaming) {
        // Use streaming transcription
        const eventSource = AmbientScribeAPI.createStreamingTranscriptionStream(file)
        
        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            
            switch (data.type) {
              case 'status':
                console.log('Transcription status:', data.message)
                break
                
              case 'partial':
                // Update current partial result
                setCurrentPartial({
                  text: data.text,
                  speaker: data.speaker,
                  speaker_tag: data.speaker_tag || 1
                })
                
                // Ensure we have a transcript object for the UI
                setTranscript(prev => {
                  if (!prev) {
                    return {
                      id: data.transcript_id || 'streaming',
                      segments: [],
                      language: 'en-US',
                      duration: 0,
                      filename: file.name,
                      created_at: new Date().toISOString(),
                      audio_url: undefined,
                      speaker_roles: {}
                    }
                  }
                  return prev
                })
                break
                
              case 'final_segment':
                // Clear partial result since we have a final segment
                setCurrentPartial(null)
                
                // Add final segment to transcript
                setTranscript(prev => {
                  if (!prev) {
                    return {
                      id: data.transcript_id || 'streaming',
                      segments: [data.segment],
                      language: 'en-US',
                      duration: data.segment.end || 0,
                      filename: file.name,
                      created_at: new Date().toISOString(),
                      audio_url: undefined,
                      speaker_roles: {}
                    }
                  }
                  
                  const newSegment = data.segment
                  const segments = [...prev.segments]
                  
                  // Check if the most recent segment is from the same speaker
                  const lastSegment = segments[segments.length - 1]
                  const isSameSpeaker = lastSegment && 
                    lastSegment.speaker_tag === newSegment.speaker_tag
                  
                  console.log(`[SPEAKER TRACKING] New segment from speaker ${newSegment.speaker_tag}, last segment from speaker ${lastSegment?.speaker_tag}, same speaker: ${isSameSpeaker}`)
                  
                  if (isSameSpeaker) {
                    // Append text to the existing segment instead of creating a new one
                    console.log(`[SPEAKER TRACKING] Appending text "${newSegment.text}" to existing segment`)
                    
                    segments[segments.length - 1] = {
                      ...lastSegment,
                      text: lastSegment.text + ' ' + newSegment.text,
                      end: newSegment.end, // Update end time to the latest
                      confidence: newSegment.confidence // Use latest confidence if available
                    }
                  } else {
                    // Different speaker or first segment, add as new segment
                    console.log(`[SPEAKER TRACKING] Adding new segment from speaker ${newSegment.speaker_tag}`)
                    segments.push(newSegment)
                  }
                  
                  return {
                    ...prev,
                    segments,
                    duration: Math.max(prev.duration || 0, newSegment.end || 0)
                  }
                })
                break
                
              case 'audio_url':
                // Update transcript with audio URL, create transcript object if it doesn't exist
                setTranscript(prev => {
                  if (prev) {
                    return { ...prev, audio_url: data.audio_url }
                  }
                  // Create a new transcript object if one doesn't exist yet
                  return {
                    id: data.transcript_id || 'streaming',
                    segments: [],
                    language: 'en-US',
                    duration: 0,
                    filename: file.name,
                    created_at: new Date().toISOString(),
                    audio_url: data.audio_url,
                    speaker_roles: {}
                  }
                })
                console.log('Audio URL received:', data.audio_url)
                break
                
              case 'complete':
                // Final transcript received
                setTranscript(data.transcript)
                setCurrentPartial(null) // Clear any remaining partial
                eventSource.close()
                setIsTranscribing(false)
                console.log('Streaming transcription completed')
                break
                
              case 'error':
                console.error('Streaming transcription error:', data.error)
                eventSource.close()
                setIsTranscribing(false)
                throw new Error(data.error)
            }
          } catch (error) {
            console.error('Error parsing streaming data:', error)
            eventSource.close()
            setIsTranscribing(false)
          }
        }
        
        eventSource.onerror = (error) => {
          console.error('Streaming transcription connection error:', error)
          eventSource.close()
          setIsTranscribing(false)
          setNoteState('template') // Reset to template state on error
        }
        
        // Clean up event source on component unmount or when starting new transcription
        return () => {
          eventSource.close()
        }
      } else {
        // Fallback to regular transcription
        const newTranscript = await AmbientScribeAPI.transcribeFile(file)
        setTranscript(newTranscript)
        setIsTranscribing(false)
      }
    } catch (error: any) {
      console.error('Transcription failed:', error)
      // Log detailed error information for debugging
      if (error.response?.data) {
        console.error('Error details:', error.response.data)
      }
      setIsTranscribing(false)
      setNoteState('template') // Reset to template state on error
      // Error will be shown by toast
    }
  }

  const handleGenerateNote = async () => {
    if (!transcript) return

    // Check if this combination is already generated
    if (isCurrentSessionGenerated()) {
      console.log('Note already generated for this transcript and template')
      return
    }

    setIsGenerating(true)
    setTraces([])
    setNoteState('generating')
    
    // Lock the current template for this transcript
    setLockedTemplates(prev => new Set([...prev, selectedTemplate]))

    // Show generating state while preserving original template format for real-time updates
    try {
      // Try to get the template preview to preserve original formatting
      const preview = await AmbientScribeAPI.previewTemplate(selectedTemplate)
      if (preview?.rendered_content) {
        // Keep the template structure intact for section-by-section updates
        setNote(preview.rendered_content)
      } else {
        // Fallback to section-based approach if preview fails
        const info = templates.find(t => t.name === selectedTemplate)
        if (info) {
          const templateNote = (info.sections || [])
            .map(s => `## ${s.charAt(0).toUpperCase() + s.slice(1)}\n\n*This section will be populated when you generate a note from your audio transcript.*\n`)
            .join('\n')
          setNote(templateNote)
        }
      }
    } catch (error) {
      console.error('Failed to get template preview for generating state:', error)
      // Fallback to section-based approach
      const info = templates.find(t => t.name === selectedTemplate)
      if (info) {
        const templateNote = (info.sections || [])
          .map(s => `## ${s.charAt(0).toUpperCase() + s.slice(1)}\n\n*This section will be populated when you generate a note from your audio transcript.*\n`)
          .join('\n')
        setNote(templateNote)
      }
    }

    try {
      // Create stream for real-time updates
      const eventSource = AmbientScribeAPI.createNoteStream({
        transcript_id: transcript.id,
        template_name: selectedTemplate,
        include_traces: true,
      })

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          
          switch (data.type) {
            case 'trace':
              setTraces(prev => [...prev, {
                timestamp: data.timestamp,
                event_type: data.event,
                message: data.message,
                metadata: data.metadata || {}
              }])
              break
            
            case 'section_complete':
              // Replace content under the existing section header, keeping headers constant
              setNote(prev => updateSectionContent(prev || '', data.section, data.content))
              
              // Add a completion trace event for the UI
              setTraces(prev => [...prev, {
                timestamp: data.timestamp,
                event_type: 'section_complete',
                message: `${data.section.replace('_', ' ').charAt(0).toUpperCase() + data.section.replace('_', ' ').slice(1)} section completed`,
                metadata: {
                  section: data.section,
                  content: data.content
                }
              }])
              break
            
            case 'complete':
              setNote(data.note_markdown)
              setNoteState('complete')
              
              // Mark this session as generated
              const sessionKey = getCurrentSessionKey()
              if (sessionKey) {
                setGeneratedNotes(prev => new Set([...prev, sessionKey]))
                setCurrentNoteId(sessionKey)
              }
              
              // Add a completion trace event for the UI
              setTraces(prev => [...prev, {
                timestamp: data.timestamp,
                event_type: 'complete',
                message: 'Note generation completed successfully',
                metadata: {
                  note_length: data.note_markdown?.length || 0
                }
              }])
              
              // Refresh the notes list to show the newly saved note
              console.log('App: Note generation completed, triggering notes refresh...')
              // Use direct trigger approach
              setNotesRefreshTrigger(prev => prev + 1)
              
              // Multiple backup refresh attempts
              if (refreshNotesList) {
                console.log('App: Also calling refreshNotesList callback')
                setTimeout(() => refreshNotesList(), 100)
                setTimeout(() => refreshNotesList(), 1000) // Second attempt after 1s
                setTimeout(() => refreshNotesList(), 2000) // Third attempt after 2s
              }
              
              // Additional direct trigger as backup
              setTimeout(() => {
                console.log('App: Backup trigger after 1 second')
                setNotesRefreshTrigger(prev => prev + 1)
              }, 1000)
              
              eventSource.close()
              setIsGenerating(false)
              break
            
            case 'error':
              console.error('Note generation error:', data.message)
              setNote(`# Generation Failed\n\n*There was an error generating your medical note:*\n\n**${data.message}**\n\n*Please try again. If the problem persists, check your audio quality and transcript.*`)
              setNoteState('empty')
              eventSource.close()
              setIsGenerating(false)
              break
          }
        } catch (error) {
          console.error('Failed to parse stream event:', error)
        }
      }

      eventSource.onerror = () => {
        eventSource.close()
        setIsGenerating(false)
        setNoteState('template') // Reset to template state on error
        
        // Fallback to regular API call
        handleGenerateNoteFallback()
      }

    } catch (error) {
      console.error('Failed to start streaming:', error)
      setIsGenerating(false)
      setNoteState('template') // Reset to template state on error
      
      // Fallback to regular API call
      handleGenerateNoteFallback()
    }
  }

  const handleGenerateNoteFallback = async () => {
    if (!transcript) return

    try {
      const response = await AmbientScribeAPI.buildNote({
        transcript_id: transcript.id,
        template_name: selectedTemplate,
        include_traces: true,
      })

      setNote(response.note_markdown)
      setTraces(response.trace_events)
      setNoteState('complete')
      
      // Mark this session as generated
      const sessionKey = getCurrentSessionKey()
      if (sessionKey) {
        setGeneratedNotes(prev => new Set([...prev, sessionKey]))
        setCurrentNoteId(sessionKey)
      }
      
      // Refresh the notes list to show the newly saved note
      console.log('App: Fallback note generation completed, triggering notes refresh...')
      // Use direct trigger approach
      setNotesRefreshTrigger(prev => prev + 1)
      
      // Also try the callback approach as backup
      if (refreshNotesList) {
        console.log('App: Also calling refreshNotesList (fallback) callback')
        setTimeout(() => refreshNotesList(), 100)
      }
    } catch (error) {
      console.error('Note generation failed:', error)
      setNote(`# Generation Failed\n\n*There was an error generating your medical note:*\n\n**${error}**\n\n*Please try again. If the problem persists, check your audio quality and transcript.*`)
      setNoteState('template') // Reset to template state on error
    }
  }

  return (
    <ThemeProvider>
      <div className="h-screen bg-surface-base text-primary flex flex-col">
      {/* Header */}
      <AppBar
        slotLeft={
          <div className="flex items-center space-x-3">
            <Health className="h-7 w-7 text-brand" />
            <div className="flex flex-col leading-tight">
              <Text kind="title/md" className="text-primary font-semibold leading-tight" style={{ lineHeight: '1.1' }}>Ambient Scribe</Text>
              <Text kind="label/regular/xs" className="text-secondary leading-tight" style={{ lineHeight: '1.1' }}>AI-Powered Medical Documentation</Text>
            </div>
          </div>
        }
        slotRight={
          <div className="min-w-[300px]">
            <TemplatePicker
              templates={templates}
              selectedTemplate={selectedTemplate}
              onTemplateChange={(templateName) => {
                // Completely prevent template changes during transcription or generation
                if (isTranscribing || isGenerating) {
                  console.log('Template change blocked: transcription or generation in progress')
                  return
                }
                
                // Don't allow changing template if it's locked for current transcript
                if (isTemplateLockedForCurrentTranscript(templateName) || isTemplateLockedForCurrentTranscript(selectedTemplate)) {
                  console.log('Template change blocked: template is locked for current transcript')
                  return
                }
                
                console.log('Template changed from', selectedTemplate, 'to', templateName)
                setSelectedTemplate(templateName)
                // If we're not generating, reset to template state to show new template
                if (!isGenerating) {
                  setNoteState('template')
                  setCurrentNoteId(null) // Clear current note when switching templates
                }
              }}
              compact={true}
              disabled={isTranscribing || isGenerating || Boolean(transcript && lockedTemplates.size > 0)}
              isTranscribing={isTranscribing}
            />
          </div>
        }
      />

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Sidebar - Audio Toolbar */}
        <aside className="w-80 bg-surface-raised border-r border-base flex-shrink-0">
          <div className="h-full flex flex-col">
            {/* Notes List */}
            <div className="border-b border-base">
              <NotesList
                currentNoteId={currentNoteId || undefined}
                onNoteSelect={loadNoteSession}
                onNewNote={createNewSession}
                onRefreshReady={setRefreshNotesList}
                onNoteDeleted={handleNoteDeleted}
                refreshTrigger={notesRefreshTrigger}
              />
            </div>
            
            {/* Audio Section Header */}
            <div className="p-4 border-b border-base">
              <div className="flex items-center space-x-2 mb-3">
                <Volume2 className="h-5 w-5 text-brand" />
                <Text kind="title/sm" className="text-primary">Current Audio</Text>
              </div>
              
              {/* Audio Upload */}
              <AudioDropzone 
                onFileUpload={handleAudioUpload}
                isUploading={isTranscribing}
                compact={true}
                disabled={currentNoteId !== null || isGenerating || isTranscribing}
              />
            </div>
            
            {/* Audio File List */}
            <div className="flex-1 p-4">
              {transcript ? (
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-sm text-secondary mb-3">
                    <FolderOpen className="h-4 w-4" />
                    <span>Current Audio</span>
                  </div>
                  <div className="bg-accent-blue-subtle border border-accent-blue rounded-lg p-3">
                    <div className="flex items-start space-x-2">
                      <Microphone className="h-4 w-4 text-accent-blue mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-primary truncate">
                          {transcript.filename || 'Audio File'}
                        </p>
                        <p className="text-xs text-secondary mt-1">
                          {transcript.duration ? `${Math.round(transcript.duration)}s` : ''} • 
                          {transcript.segments.length} segments
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-secondary mt-8">
                  <Microphone className="h-8 w-8 mx-auto mb-2 text-subtle" />
                  <p className="text-sm">No audio uploaded</p>
                  <p className="text-xs text-subtle">Upload an audio file to get started</p>
                </div>
              )}
              
              {/* Generate Button */}
              <div className="mt-6">
                <Button
                  onClick={handleGenerateNote}
                  disabled={!transcript || isTranscribing || isGenerating || isCurrentSessionGenerated()}
                  kind="primary"
                  color="brand"
                  size="large"
                  className="w-full"
                >
                  {isTranscribing ? 'Transcribing Audio...' :
                   isGenerating ? 'Generating Note...' : 
                   isCurrentSessionGenerated() ? 'Note Already Generated' :
                   'Generate Medical Note'}
                </Button>
                
                {isCurrentSessionGenerated() && (
                  <p className="mt-2 text-xs text-secondary text-center">
                    Upload a new audio file to generate another note
                  </p>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Center - Note Editor */}
        <main className="flex-1 flex flex-col bg-surface-base shadow-sm">
          <div className="flex items-center justify-between p-4 border-b border-base bg-surface-raised">
            <div className="flex items-center space-x-3">
              <FileText className="h-5 w-5 text-brand" />
              <div>
                <Text kind="title/sm" className="text-primary">Medical Note</Text>
                {/* Status indicator */}
                <div className="flex items-center space-x-2 mt-1">
                  {noteState === 'empty' && (
                    <span className="text-xs text-secondary flex items-center space-x-1">
                      <span className="w-2 h-2 bg-subtle rounded-full"></span>
                      <span>No audio uploaded</span>
                    </span>
                  )}
                  {noteState === 'template' && !isTranscribing && !transcript && (
                    <span className="text-xs text-accent-blue flex items-center space-x-1">
                      <span className="w-2 h-2 bg-accent-blue rounded-full"></span>
                      <span>Ready to transcribe</span>
                    </span>
                  )}
                  {noteState === 'template' && !isTranscribing && transcript && (
                    <span className="text-xs text-accent-green flex items-center space-x-1">
                      <span className="w-2 h-2 bg-accent-green rounded-full"></span>
                      <span>Ready to generate</span>
                    </span>
                  )}
                  {isTranscribing && (
                    <span className="text-xs text-accent-yellow flex items-center space-x-1">
                      <span className="w-2 h-2 bg-accent-yellow rounded-full animate-pulse"></span>
                      <span>Transcribing audio...</span>
                    </span>
                  )}
                  {noteState === 'generating' && (
                    <span className="text-xs text-accent-green flex items-center space-x-1">
                      <span className="w-2 h-2 bg-accent-green rounded-full animate-pulse"></span>
                      <span>Generating note...</span>
                    </span>
                  )}
                  {noteState === 'complete' && (
                    <span className="text-xs text-brand flex items-center space-x-1">
                      <span className="w-2 h-2 bg-brand rounded-full"></span>
                      <span>Note completed</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            {note && (
              <Button
                onClick={() => {
                  navigator.clipboard.writeText(note)
                  // Could add toast notification here
                }}
                kind="tertiary"
                size="small"
              >
                Copy Note
              </Button>
            )}
          </div>
          
          <div className="flex-1 min-h-0 flex flex-col">
            <NoteEditor
              value={note}
              onChange={setNote}
              transcript={transcript}
              isReadOnly={isGenerating}
            />
          </div>
        </main>

        {/* Right Sidebar - Audio Player, Transcript and Traces */}
        <aside className="w-96 bg-surface-sunken border-l border-base flex-shrink-0">
          <div className="h-full flex flex-col gap-4 p-4">
            {/* Audio Player - Always visible with fixed height */}
            <div className="h-40 flex-shrink-0">
              <AudioPlayer 
                ref={audioPlayerRef}
                audioUrl={transcript?.audio_url || null}
                onTimeUpdate={(currentTime, duration) => {
                  // Could implement highlighting current segment based on audio time
                  console.log('Audio time update:', currentTime, duration)
                }}
              />
            </div>
            
            {/* Transcript Viewer - Fixed proportion */}
            <div className="flex-[3] min-h-0">
              <TranscriptViewer 
                transcript={transcript}
                isLoading={isTranscribing}
                currentPartial={useStreaming ? currentPartial : null}
                onSeekToTime={(seconds) => {
                  audioPlayerRef.current?.seekToTime(seconds)
                }}
              />
            </div>
            
            {/* Trace Panel - Fixed proportion */}
            <div className="flex-[2] min-h-0">
              <TracePanel 
                traces={traces}
                isGenerating={isGenerating}
              />
            </div>
          </div>
        </aside>
      </div>

      {/* Toast Notifications */}
      <Toaster />
      </div>
    </ThemeProvider>
  )
}

export default App
