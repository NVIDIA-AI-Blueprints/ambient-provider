import { useState } from 'react'
import { Transcript, TranscriptSegment } from '@/lib/schema'
import { MessageSquare, Clock, User, Loader2, FileText } from 'lucide-react'

interface TranscriptViewerProps {
  transcript: Transcript | null
  isLoading: boolean
  onSeekToTime?: (seconds: number) => void
}

export function TranscriptViewer({ transcript, isLoading, onSeekToTime }: TranscriptViewerProps) {
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null)

  // Detect and fix timestamp inconsistencies on the frontend
  const normalizeTranscriptTimestamps = (transcript: Transcript) => {
    if (!transcript?.segments || transcript.segments.length < 2) return transcript

    // Check for major inconsistencies (time going backwards, huge jumps)
    let hasIssues = false
    for (let i = 1; i < transcript.segments.length; i++) {
      const prev = transcript.segments[i-1]
      const curr = transcript.segments[i]
      
      // Time going backwards or huge gaps (> 30 min)
      if (curr.start < prev.start || (curr.start - prev.start) > 1800) {
        hasIssues = true
        console.warn(`Timestamp issue detected: ${prev.start}s -> ${curr.start}s`)
        break
      }
    }

    if (hasIssues) {
      console.warn('Fixing inconsistent timestamps with text-based estimation')
      
      // Regenerate timestamps based on text length
      const wordsPerSecond = 2.5
      let currentTime = 0
      
      const fixedSegments = transcript.segments.map((segment) => {
        const wordCount = segment.text.split(' ').length
        const duration = Math.max(1.0, wordCount / wordsPerSecond)
        
        const fixedSegment = {
          ...segment,
          start: currentTime,
          end: currentTime + duration
        }
        
        currentTime += duration + 0.5 // 0.5s pause between segments
        return fixedSegment
      })

      return {
        ...transcript,
        segments: fixedSegments
      }
    }

    return transcript
  }

  const formatTimestamp = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
    
    // Validate and convert if timestamp seems to be in wrong units
    let normalizedSeconds = seconds
    
    // More aggressive detection: if > 3600 seconds (1 hour), it's probably wrong for typical conversations
    if (seconds > 3600) { 
      console.warn(`Large timestamp detected: ${seconds}s, attempting conversion`)
      
      // Try different conversion factors
      const candidates = [
        { factor: 1000, name: 'milliseconds' },
        { factor: 1000000, name: 'microseconds' },
        { factor: 1000000000, name: 'nanoseconds' },
        { factor: 60, name: 'minutes to seconds' } // Sometimes timestamps are in minutes
      ]
      
      for (const { factor, name } of candidates) {
        const converted = seconds / factor
        if (converted >= 0 && converted <= 3600) { // Reasonable range: 0 to 1 hour
          normalizedSeconds = converted
          console.warn(`Converted from ${name}: ${normalizedSeconds}s`)
          break
        }
      }
      
      // If still unreasonable, estimate based on position in sequence
      if (normalizedSeconds > 3600) {
        console.error(`Could not normalize large timestamp: ${seconds}s, using fallback`)
        return '??:??'
      }
    }
    
    // Ensure we're working with a valid number
    const safeSeconds = Math.max(0, normalizedSeconds)
    const minutes = Math.floor(safeSeconds / 60)
    const remainingSeconds = Math.floor(safeSeconds % 60)
    
    // Always return MM:SS format, never just seconds
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const getSpeakerLabel = (speakerTag?: number) => {
    // Use stored speaker roles if available
    if (transcript?.speaker_roles && speakerTag !== undefined && transcript.speaker_roles[speakerTag]) {
      const role = transcript.speaker_roles[speakerTag]
      return role === 'patient' ? 'Patient' : role === 'provider' ? 'Provider' : `Speaker ${speakerTag}`
    }
    
    // Fallback to original hardcoded logic
    if (speakerTag === 0) return 'Provider'
    if (speakerTag === 1) return 'Patient'
    if (speakerTag !== undefined) return `Speaker ${speakerTag}`
    return 'Speaker'
  }

  const getSpeakerClasses = (speakerTag?: number) => {
    switch (speakerTag) {
      case 0:
        return {
          text: 'text-blue-700',
          icon: 'text-blue-600',
          badgeBg: 'bg-blue-100',
          border: 'border-blue-200',
          ring: 'ring-blue-300',
        }
      case 1:
        return {
          text: 'text-green-700',
          icon: 'text-green-600',
          badgeBg: 'bg-green-100',
          border: 'border-green-200',
          ring: 'ring-green-300',
        }
      case 2:
        return {
          text: 'text-purple-700',
          icon: 'text-purple-600',
          badgeBg: 'bg-purple-100',
          border: 'border-purple-200',
          ring: 'ring-purple-300',
        }
      default:
        return {
          text: 'text-gray-700',
          icon: 'text-gray-600',
          badgeBg: 'bg-gray-100',
          border: 'border-gray-200',
          ring: 'ring-gray-300',
        }
    }
  }

  const handleSegmentClick = (segment: TranscriptSegment) => {
    const segmentId = `seg_${segment.start}`
    setSelectedSegmentId(segmentId === selectedSegmentId ? null : segmentId)
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center space-x-2">
            <FileText className="h-5 w-5 text-primary" />
            <h3 className="text-sm font-medium text-gray-900">Transcript</h3>
          </div>
        </div>
        
        {/* Loading State Content */}
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <Loader2 className="h-8 w-8 mx-auto mb-4 text-primary animate-spin" />
            <p className="text-sm text-gray-600">Transcribing audio...</p>
            <p className="text-xs text-gray-400">This may take a few minutes</p>
          </div>
        </div>
      </div>
    )
  }

  if (!transcript) {
    return (
      <div className="bg-white rounded-lg shadow h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center space-x-2">
            <FileText className="h-5 w-5 text-primary" />
            <h3 className="text-sm font-medium text-gray-900">Transcript</h3>
          </div>
        </div>
        
        {/* Empty State Content */}
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center text-gray-500">
            <MessageSquare className="h-8 w-8 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">No transcript available</p>
            <p className="text-xs text-gray-400">Upload an audio file to get started</p>
          </div>
        </div>
      </div>
    )
  }

  // Apply timestamp normalization
  const normalizedTranscript = normalizeTranscriptTimestamps(transcript)

  return (
    <div className="bg-white rounded-lg shadow h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center space-x-2">
          <FileText className="h-5 w-5 text-primary" />
          <h3 className="text-sm font-medium text-gray-900">Transcript</h3>
        </div>
        
        <div className="flex items-center space-x-4 text-xs text-gray-500">
          {normalizedTranscript.duration && (
            <div className="flex items-center space-x-1">
              <Clock className="h-3 w-3" />
              <span>{formatTimestamp(normalizedTranscript.duration)}</span>
            </div>
          )}
          <span>{normalizedTranscript.segments.length} segments</span>
        </div>
      </div>

      {/* Transcript Content */}
      <div className="flex-1 overflow-y-auto">
        {normalizedTranscript.segments.length > 0 ? (
          <div className="p-4 space-y-3">
            {normalizedTranscript.segments.map((segment, index) => {
              const segmentId = `seg_${Math.round(segment.start * 1000)}`
              const isSelected = selectedSegmentId === segmentId
              const speakerClasses = getSpeakerClasses(segment.speaker_tag)
              
              return (
                <div
                  key={index}
                  className={`
                    transcript-segment cursor-pointer transition-all duration-200
                    ${isSelected ? `ring-2 ${speakerClasses.ring}` : ''}
                  `}
                  onClick={() => handleSegmentClick(segment)}
                >
                  {/* Segment Header */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <User className={`h-3 w-3 ${speakerClasses.icon}`} />
                      <span className={`text-xs font-medium ${speakerClasses.text}`}>
                        {getSpeakerLabel(segment.speaker_tag)}
                      </span>
                    </div>
                    
                    <button
                      className="transcript-timestamp flex items-center space-x-1 text-xs text-gray-500 hover:text-primary transition-colors"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSeekToTime?.(segment.start)
                      }}
                      title="Seek to this time in audio"
                    >
                      <Clock className="h-3 w-3" />
                       <span>{formatTimestamp(segment.start)}</span>
                    </button>
                  </div>

                  {/* Segment Text */}
                  <p className="text-sm text-gray-800 leading-relaxed">
                    {segment.text}
                  </p>

                  {/* Expanded Details */}
                  {isSelected && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <div className="grid grid-cols-2 gap-4 text-xs text-gray-500">
                        <div>
                          <span className="font-medium">Start:</span> {segment.start.toFixed(1)}s
                        </div>
                        <div>
                          <span className="font-medium">End:</span> {segment.end.toFixed(1)}s
                        </div>
                        {segment.confidence && (
                          <div>
                            <span className="font-medium">Confidence:</span>{' '}
                            {(segment.confidence * 100).toFixed(1)}%
                          </div>
                        )}
                        <div>
                          <span className="font-medium">Duration:</span>{' '}
                          {(segment.end - segment.start).toFixed(1)}s
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="p-6 text-center text-gray-500">
            <MessageSquare className="h-8 w-8 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">No segments found</p>
            <p className="text-xs text-gray-400">The transcript appears to be empty</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {normalizedTranscript.filename && (
        <div className="px-4 py-2 border-t border-gray-100 bg-gray-50 flex-shrink-0">
          <p className="text-xs text-gray-500">
            Source: {normalizedTranscript.filename} • {normalizedTranscript.language}
          </p>
        </div>
      )}
    </div>
  )
}
