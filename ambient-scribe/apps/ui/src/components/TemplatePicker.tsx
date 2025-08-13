import { TemplateInfo } from '@/lib/schema'
import { ChevronDown, FileText, Plus } from 'lucide-react'

interface TemplatePickerProps {
  templates: TemplateInfo[]
  selectedTemplate: string
  onTemplateChange: (templateName: string) => void
  compact?: boolean
  disabled?: boolean
}

export function TemplatePicker({ 
  templates, 
  selectedTemplate, 
  onTemplateChange,
  compact = false,
  disabled = false
}: TemplatePickerProps) {
  const selectedTemplateInfo = templates.find(t => t.name === selectedTemplate)

  if (compact) {
    return (
      <div className="flex items-center space-x-3">
        <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
          Template:
        </label>
        <div className="relative min-w-[200px]">
          <select
            value={selectedTemplate}
            onChange={(e) => onTemplateChange(e.target.value)}
            disabled={disabled}
            className={`w-full appearance-none border rounded-md px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary ${
              disabled 
                ? 'bg-gray-100 border-gray-200 text-gray-500 cursor-not-allowed' 
                : 'bg-white border-gray-300'
            }`}
          >
            {templates.map((template) => (
              <option key={template.name} value={template.name}>
                {template.display_name}
                {template.is_custom && ' (Custom)'}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          Note Template
        </label>
        <button className="text-sm text-primary hover:text-primary/80 flex items-center space-x-1">
          <Plus className="h-4 w-4" />
          <span>New Template</span>
        </button>
      </div>
      
      <div className="relative">
        <select
          value={selectedTemplate}
          onChange={(e) => onTemplateChange(e.target.value)}
          disabled={disabled}
          className={`w-full appearance-none border rounded-md px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary ${
            disabled 
              ? 'bg-gray-100 border-gray-200 text-gray-500 cursor-not-allowed' 
              : 'bg-white border-gray-300'
          }`}
        >
          {templates.map((template) => (
            <option key={template.name} value={template.name}>
              {template.display_name}
              {template.is_custom && ' (Custom)'}
            </option>
          ))}
        </select>
        
        <ChevronDown className="absolute right-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
      </div>

      {selectedTemplateInfo && (
        <div className="bg-gray-50 rounded-md p-3">
          <div className="flex items-start space-x-2">
            <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-700 mb-1">
                {selectedTemplateInfo.description}
              </p>
              
              {selectedTemplateInfo.sections.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {selectedTemplateInfo.sections.map((section) => (
                    <span
                      key={section}
                      className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded"
                    >
                      {section}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
