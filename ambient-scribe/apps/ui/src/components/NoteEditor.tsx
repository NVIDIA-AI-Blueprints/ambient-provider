import { useCallback, useEffect, useMemo, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Transcript } from '@/lib/schema'
import AmbientScribeAPI from '@/lib/api'
import MarkdownIt from 'markdown-it'
import TurndownService from 'turndown'
import { 
  Bold, 
  Italic, 
  List, 
  ListOrdered, 
  Quote,
  Undo,
  Redo,
  Search,
  Clock,
  ChevronDown,
  History,
  X,
  Filter,
  User,
  Users
} from 'lucide-react'

interface NoteEditorProps {
  value: string
  onChange: (value: string) => void
  transcript?: Transcript | null
  isReadOnly?: boolean
}

export function NoteEditor({ 
  value, 
  onChange, 
  transcript, 
  isReadOnly = false 
}: NoteEditorProps) {
  
  // Normalize transcript timestamps if needed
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

  const normalizedTranscript = transcript ? normalizeTranscriptTimestamps(transcript) : null
  // Markdown converters
  const markdownIt = useMemo(() => new MarkdownIt({
    html: false,
    linkify: true,
    breaks: false,
  }), [])

  const turndown = useMemo(() => {
    const td = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
      bulletListMarker: '-',
      emDelimiter: '*',
      strongDelimiter: '**',
    })
    return td
  }, [])

  const [currentMarkdown, setCurrentMarkdown] = useState<string>(value || '')
  const markdownToHtml = useCallback((md: string) => markdownIt.render(md || ''), [markdownIt])
  const htmlToMarkdown = useCallback((html: string) => turndown.turndown(html || ''), [turndown])

  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestionPosition, setSuggestionPosition] = useState({ x: 0, y: 0 })
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0)
  const [showTimestampMenu, setShowTimestampMenu] = useState(false)
  const [timestampMenuPosition, setTimestampMenuPosition] = useState({ x: 0, y: 0 })
  const [showTimestampBrowser, setShowTimestampBrowser] = useState(false)
  const [timestampFilter, setTimestampFilter] = useState('')

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Your medical note will appear here.',
      }),
    ],
    // Render Markdown as HTML inside TipTap
    content: markdownToHtml(value || ''),
    editable: !isReadOnly,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML()
      const markdown = htmlToMarkdown(html)
      if (markdown !== currentMarkdown) {
        setCurrentMarkdown(markdown)
        onChange(markdown)
      }
      
      // Handle autocomplete suggestions
      if (!isReadOnly) {
        handleAutocomplete(editor)
      }
    },
    editorProps: {
      handleKeyDown: (_view, event) => {
        // Handle autocomplete keyboard navigation
        if (showSuggestions && suggestions.length > 0) {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setSelectedSuggestionIndex(prev => 
              prev < suggestions.length - 1 ? prev + 1 : 0
            )
            return true
          }
          
          if (event.key === 'ArrowUp') {
            event.preventDefault()
            setSelectedSuggestionIndex(prev => 
              prev > 0 ? prev - 1 : suggestions.length - 1
            )
            return true
          }
          
          if (event.key === 'Enter' || event.key === 'Tab') {
            event.preventDefault()
            applySuggestion(suggestions[selectedSuggestionIndex])
            return true
          }
          
          if (event.key === 'Escape') {
            event.preventDefault()
            setShowSuggestions(false)
            return true
          }
        }
        
        return false
      }
    }
  })

  // Update editor content when value changes externally
  useEffect(() => {
    if (!editor) return
    // Only update if incoming Markdown differs from what we're tracking
    if (value !== currentMarkdown) {
      setCurrentMarkdown(value || '')
      editor.commands.setContent(markdownToHtml(value || ''), false)
    }
  }, [value, editor, markdownToHtml, currentMarkdown])

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      
      // Don't close if clicking on the editor content, toolbar, or timestamp-related elements
      if (target.closest('.ProseMirror') || 
          target.closest('.timestamp-menu') || 
          target.closest('.timestamp-button') || 
          target.closest('.timestamp-browser') ||
          target.closest('[data-timestamp-area]')) {
        return
      }
      
      setShowTimestampMenu(false)
      setShowTimestampBrowser(false)
    }

    if (showTimestampMenu || showTimestampBrowser) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showTimestampMenu, showTimestampBrowser])

  const handleAutocomplete = useCallback(async (editor: any) => {
    const { from } = editor.state.selection
    const textBefore = editor.state.doc.textBetween(Math.max(0, from - 20), from, ' ')
    const words = textBefore.split(' ')
    const currentWord = words[words.length - 1]

    if (currentWord && currentWord.length >= 2) {
      try {
        const response = await AmbientScribeAPI.getSuggestions(
          currentWord,
          normalizedTranscript?.id,
          textBefore
        )
        
        if (response.suggestions.length > 0) {
          setSuggestions(response.suggestions)
          setSelectedSuggestionIndex(0) // Reset selection to first item
          setShowSuggestions(true)
          
          // Position suggestions near cursor with better viewport boundary checking
          const coords = editor.view.coordsAtPos(from)
          const suggestionWidth = 300
          const suggestionHeight = Math.min(200, response.suggestions.length * 32 + 60) // More accurate height
          
          let x = coords.left
          let y = coords.bottom + 5
          
          // Get viewport dimensions with some padding
          const viewportWidth = window.innerWidth - 20
          const viewportHeight = window.innerHeight - 20
          
          // Adjust horizontal position if too close to right edge
          if (x + suggestionWidth > viewportWidth) {
            x = Math.max(10, viewportWidth - suggestionWidth)
          }
          
          // Adjust vertical position if too close to bottom edge
          if (y + suggestionHeight > viewportHeight) {
            // Try positioning above cursor
            const aboveY = coords.top - suggestionHeight - 5
            if (aboveY >= 10) {
              y = aboveY
            } else {
              // If it doesn't fit above either, position at the best available spot
              y = Math.max(10, Math.min(viewportHeight - suggestionHeight, y))
            }
          }
          
          setSuggestionPosition({ x, y })
        } else {
          setShowSuggestions(false)
        }
      } catch (error) {
        console.error('Failed to get suggestions:', error)
        setShowSuggestions(false)
      }
    } else {
      setShowSuggestions(false)
    }
  }, [normalizedTranscript?.id])

  const applySuggestion = (suggestion: string) => {
    if (!editor) return
    
    const { from } = editor.state.selection
    const textBefore = editor.state.doc.textBetween(Math.max(0, from - 20), from, ' ')
    const words = textBefore.split(' ')
    const currentWord = words[words.length - 1]
    
    // Replace the current word with the suggestion
    const replaceFrom = from - currentWord.length
    editor.chain()
      .focus()
      .deleteRange({ from: replaceFrom, to: from })
      .insertContent(suggestion + ' ')
      .run()
    
    setShowSuggestions(false)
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

  const insertTimecode = (timestamp: number, context?: string) => {
    if (!editor) return
    
    const timecode = formatTimestamp(timestamp)
    
    let insertText = `**[${timecode}]**`
    if (context) {
      insertText = `**[${timecode}]** *(${context.slice(0, 50)}${context.length > 50 ? '...' : ''})*`
    }
    
    editor.chain()
      .focus()
      .insertContent(insertText + ' ')
      .run()
    
    setShowTimestampMenu(false)
  }

  const openTimestampMenu = (event: React.MouseEvent) => {
    if (!editor) return
    
    const coords = { x: event.clientX, y: event.clientY }
    setTimestampMenuPosition(coords)
    setShowTimestampMenu(true)
  }

  if (!editor) {
    return <div className="animate-pulse bg-surface-sunken h-64 rounded" />
  }

  return (
    <div className="relative h-full flex flex-col">
      {/* Toolbar */}
      {!isReadOnly && (
        <div className="flex items-center space-x-1 p-2 border-b border-base bg-surface-raised">
          <div className="flex items-center space-x-1">
            <button
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-2 rounded hover:bg-surface-sunken ${
                editor.isActive('bold') ? 'bg-accent-blue-subtle text-accent-blue' : 'text-secondary'
              }`}
              title="Bold"
            >
              <Bold className="h-4 w-4" />
            </button>
            
            <button
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-2 rounded hover:bg-surface-sunken ${
                editor.isActive('italic') ? 'bg-accent-blue-subtle text-accent-blue' : 'text-secondary'
              }`}
              title="Italic"
            >
              <Italic className="h-4 w-4" />
            </button>
          </div>

          <div className="w-px h-6 bg-base" />

          <div className="flex items-center space-x-1">
            <button
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-2 rounded hover:bg-surface-sunken ${
                editor.isActive('bulletList') ? 'bg-accent-blue-subtle text-accent-blue' : 'text-secondary'
              }`}
              title="Bullet List"
            >
              <List className="h-4 w-4" />
            </button>
            
            <button
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`p-2 rounded hover:bg-surface-sunken ${
                editor.isActive('orderedList') ? 'bg-accent-blue-subtle text-accent-blue' : 'text-secondary'
              }`}
              title="Ordered List"
            >
              <ListOrdered className="h-4 w-4" />
            </button>
            
            <button
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`p-2 rounded hover:bg-surface-sunken ${
                editor.isActive('blockquote') ? 'bg-accent-blue-subtle text-accent-blue' : 'text-secondary'
              }`}
              title="Quote"
            >
              <Quote className="h-4 w-4" />
            </button>
          </div>

          <div className="w-px h-6 bg-base" />

          <div className="flex items-center space-x-1">
            <button
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              className="p-2 rounded hover:bg-surface-sunken disabled:opacity-50 text-secondary"
              title="Undo"
            >
              <Undo className="h-4 w-4" />
            </button>
            
            <button
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              className="p-2 rounded hover:bg-surface-sunken disabled:opacity-50 text-secondary"
              title="Redo"
            >
              <Redo className="h-4 w-4" />
            </button>
          </div>

          {/* Timestamp Menu */}
          {normalizedTranscript && normalizedTranscript.segments.length > 0 && (
            <>
              <div className="w-px h-6 bg-base" />
              <div className="relative">
                <button
                  onClick={openTimestampMenu}
                  className="timestamp-button p-2 rounded hover:bg-surface-sunken flex items-center space-x-1 text-secondary"
                  title="Insert Timestamp Reference"
                >
                  <Clock className="h-4 w-4" />
                  <ChevronDown className="h-3 w-3" />
                </button>
              </div>
            </>
          )}

          <div className="flex-1" />

          {/* Word count */}
          <div className="text-xs text-secondary">
            {editor.storage.characterCount?.words() || 0} words
          </div>
        </div>
      )}

      {/* Editor Content */}
      <div 
        className="relative flex-1 overflow-y-scroll" 
        style={{ 
          minHeight: 0,
          maxHeight: '100%',
          height: '100%'
        }}
      >
        <div className="relative min-h-full">
          <EditorContent 
            editor={editor} 
            className="prose prose-sm max-w-none p-4 focus:outline-none relative z-10"
          />
          
          {/* Subtle generating indicator - doesn't block content view */}
          {isReadOnly && (
            <div className="absolute top-2 right-2 z-20">
              <div className="flex items-center space-x-2 bg-surface-raised border border-base rounded-lg px-3 py-1 shadow-sm">
                <div className="spinner h-3 w-3 border-2" />
                <span className="text-xs text-secondary">Generating...</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Timestamp Menu */}
      {showTimestampMenu && normalizedTranscript && normalizedTranscript.segments.length > 0 && (
        <div 
          className="timestamp-menu absolute z-50 bg-surface-raised border border-base rounded-lg shadow-lg max-w-md"
          style={{
            left: Math.min(timestampMenuPosition.x, window.innerWidth - 400),
            top: timestampMenuPosition.y + 10,
          }}
        >
          <div className="p-3">
            <div className="text-xs text-secondary mb-3 flex items-center space-x-1">
              <Clock className="h-3 w-3" />
              <span>Insert Timestamp Reference</span>
            </div>
            
            <div className="max-h-64 overflow-y-auto space-y-1">
              {normalizedTranscript.segments.map((segment, index) => {
                const timecode = formatTimestamp(segment.start)
                
                return (
                  <button
                    key={index}
                    onClick={() => insertTimecode(segment.start, segment.text)}
                    className="w-full text-left p-2 text-sm hover:bg-surface-sunken rounded border-b border-base last:border-b-0 text-primary"
                  >
                    <div className="flex items-start space-x-2">
                      <span className="text-accent-blue font-mono text-xs min-w-fit bg-accent-blue-subtle px-1 py-0.5 rounded">
                        {timecode}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-secondary mb-1">
                          {(() => {
                            if (!segment.speaker_tag) return 'Speaker 0'
                            if (normalizedTranscript?.speaker_roles?.[segment.speaker_tag]) {
                              const role = normalizedTranscript.speaker_roles[segment.speaker_tag]
                              return role === 'patient' ? 'Patient' : role === 'provider' ? 'Provider' : `Speaker ${segment.speaker_tag}`
                            }
                            return segment.speaker_tag === 1 ? 'Patient' : segment.speaker_tag === 2 ? 'Provider' : `Speaker ${segment.speaker_tag}`
                          })()}
                        </div>
                        <div className="text-gray-800 truncate">
                          {segment.text.slice(0, 80)}{segment.text.length > 80 ? '...' : ''}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
            
            <div className="mt-3 pt-2 border-t border-gray-100">
              <div className="text-xs text-gray-400">
                Click any segment to insert its timestamp as a reference
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Autocomplete Suggestions */}
      {showSuggestions && suggestions.length > 0 && (
        <div 
          className="fixed z-50 bg-surface-raised border border-base rounded-lg shadow-lg"
          style={{
            left: suggestionPosition.x,
            top: suggestionPosition.y,
            width: '300px',
            maxHeight: '200px',
            overflow: 'auto'
          }}
        >
          <div className="p-2">
            <div className="text-xs text-secondary mb-2">
              <div className="flex items-center space-x-1 mb-1">
                <Search className="h-3 w-3" />
                <span>Suggestions</span>
              </div>
              <div className="text-xs text-gray-400">
                ↑↓ navigate • Enter/Tab select • Esc close
              </div>
            </div>
            
            {suggestions.slice(0, 5).map((suggestion, index) => (
              <button
                key={index}
                onClick={() => applySuggestion(suggestion)}
                className={`w-full text-left px-2 py-1 text-sm rounded transition-colors ${
                  index === selectedSuggestionIndex 
                    ? 'bg-accent-blue-subtle text-accent-blue' 
                    : 'hover:bg-surface-sunken text-primary'
                }`}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Enhanced Timestamp Browser */}
      {normalizedTranscript && normalizedTranscript.segments.length > 0 && !isReadOnly && (
        <div className="border-t border-base bg-surface-sunken" data-timestamp-area>
          {/* Header with controls */}
          <div className="flex items-center justify-between p-3 border-b border-base">
            <div className="flex items-center space-x-2">
              <History className="h-4 w-4 text-brand" />
              <span className="text-sm font-medium text-primary">Timestamp References</span>
              <span className="text-xs text-accent-blue bg-accent-blue-subtle px-2 py-0.5 rounded-full">
                {normalizedTranscript.segments.length} segments
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowTimestampBrowser(!showTimestampBrowser)}
                className="text-xs bg-brand text-inverse px-3 py-1.5 rounded-md hover:bg-brand/90 transition-colors flex items-center space-x-1"
              >
                {showTimestampBrowser ? (
                  <>
                    <X className="h-3 w-3" />
                    <span>Close</span>
                  </>
                ) : (
                  <>
                    <History className="h-3 w-3" />
                    <span>Open Browser</span>
                  </>
                )}
              </button>
            </div>
          </div>



          {/* Full browser (expandable) */}
          {showTimestampBrowser && (
            <div className="timestamp-browser">
              {/* Search and filter controls */}
              <div className="p-3 bg-surface-raised border-b border-accent-blue">
                <div className="flex items-center space-x-3">
                  <div className="flex-1 relative">
                    <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-brand" />
                    <input
                      type="text"
                      placeholder="Search transcript content..."
                      value={timestampFilter}
                      onChange={(e) => setTimestampFilter(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-base rounded-lg focus:ring-2 focus:ring-brand focus:border-brand text-sm bg-surface-raised text-primary"
                    />
                  </div>
                  <div className="text-xs text-primary">
                    {timestampFilter ? 
                      `${normalizedTranscript.segments.filter(seg => 
                        seg.text.toLowerCase().includes(timestampFilter.toLowerCase())
                      ).length} matches` : 
                      'All segments'
                    }
                  </div>
                </div>
              </div>

              {/* Scrollable segment list */}
              <div className="max-h-80 overflow-y-auto bg-surface-raised">
                <div className="p-2 space-y-1">
                  {normalizedTranscript.segments
                    .filter(segment => 
                      !timestampFilter || 
                      segment.text.toLowerCase().includes(timestampFilter.toLowerCase())
                    )
                    .map((segment, index) => {
                      const getSpeakerLabel = (speakerTag?: number) => {
                        if (speakerTag !== undefined && normalizedTranscript?.speaker_roles?.[speakerTag]) {
                          const role = normalizedTranscript.speaker_roles[speakerTag]
                          return role === 'patient' ? 'Patient' : role === 'provider' ? 'Provider' : `Speaker ${speakerTag}`
                        }
                        // Fallback to match TranscriptViewer mapping
                        if (speakerTag === 0) return 'Provider'
                        if (speakerTag === 1) return 'Patient'
                        if (speakerTag !== undefined) return `Speaker ${speakerTag}`
                        return 'Speaker'
                      }
                      const speakerLabel = getSpeakerLabel(segment.speaker_tag)
                      const SpeakerIcon = speakerLabel === 'Patient' ? User : speakerLabel === 'Provider' ? Users : User
                      
                      return (
                        <button
                          key={index}
                          onClick={() => insertTimecode(segment.start, segment.text)}
                          className="w-full text-left p-3 hover:bg-blue-50 rounded-lg border border-transparent hover:border-blue-200 transition-all group"
                        >
                          <div className="flex items-start space-x-3">
                            {/* Timestamp */}
                            <div className="flex-shrink-0">
                              <div className="bg-blue-600 text-white px-2 py-1 rounded-md font-mono text-xs font-semibold">
                                {formatTimestamp(segment.start)}
                              </div>
                            </div>
                            
                            {/* Speaker info */}
                            <div className="flex-shrink-0 flex items-center space-x-1">
                              <SpeakerIcon className="h-4 w-4 text-primary group-hover:text-brand" />
                              <span className="text-xs font-medium text-primary group-hover:text-brand">
                                {speakerLabel}
                              </span>
                            </div>
                            
                            {/* Text content */}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-primary group-hover:text-primary line-clamp-2">
                                {segment.text}
                              </p>
                            </div>
                            
                            {/* Insert indicator */}
                            <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <div className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-medium">
                                Insert
                              </div>
                            </div>
                          </div>
                        </button>
                      )
                    })}
                </div>
                
                {timestampFilter && normalizedTranscript.segments.filter(seg => 
                  seg.text.toLowerCase().includes(timestampFilter.toLowerCase())
                ).length === 0 && (
                  <div className="p-6 text-center text-primary">
                    <Search className="h-8 w-8 mx-auto mb-2 text-subtle" />
                    <p className="text-sm">No segments match your search</p>
                    <p className="text-xs text-secondary">Try different keywords</p>
                  </div>
                )}
              </div>

              {/* Footer with helpful info */}
              <div className="p-3 bg-surface-sunken border-t border-base">
                <div className="text-xs text-primary flex items-center justify-between">
                  <span>Click any segment to insert timestamp with context</span>
                  <span>Total duration: {formatTimestamp(normalizedTranscript.segments[normalizedTranscript.segments.length - 1]?.end || 0)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
