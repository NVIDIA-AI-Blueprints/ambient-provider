import { useMemo } from 'react'
import MarkdownIt from 'markdown-it'

interface MarkdownRendererProps {
  content: string
  className?: string
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  const markdownIt = useMemo(() => new MarkdownIt({
    html: false,
    linkify: true,
    breaks: true,  // Enable line breaks for better formatting in traces
  }), [])

  const renderedHtml = useMemo(() => {
    return markdownIt.render(content || '')
  }, [markdownIt, content])

  return (
    <div 
      className={`prose prose-sm max-w-none ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  )
}
