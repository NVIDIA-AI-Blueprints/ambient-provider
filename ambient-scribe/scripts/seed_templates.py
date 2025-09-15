#!/usr/bin/env python3
"""
Seed script to create initial templates for Ambient Scribe
"""

import os
import sys
from pathlib import Path

# Add the project root to the Python path
PROJECT_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "apps" / "api"))

def create_default_templates():
    """Create default template files if they don't exist."""
    
    templates_dir = PROJECT_ROOT / "templates"
    templates_dir.mkdir(exist_ok=True)
    
    templates = {
        "soap_default.j2": '''# SOAP Note

**Date:** {{ date or "Not specified" }}
**Patient:** {{ patient_name or "Not specified" }}
**Provider:** {{ provider_name or "Not specified" }}

## Subjective
{{ subjective or "No subjective information documented." }}

## Objective
{{ objective or "No objective findings documented." }}

## Assessment
{{ assessment or "No assessment provided." }}

## Plan
{{ plan or "No treatment plan discussed." }}

---
*Generated on {{ timestamp or "unknown date" }}*''',

        "soap_detailed.j2": '''# Detailed SOAP Note

**Date:** {{ date or "Not specified" }}
**Patient:** {{ patient_name or "Not specified" }}
**Provider:** {{ provider_name or "Not specified" }}

## Chief Complaint
{{ chief_complaint or "Not clearly stated" }}

## History of Present Illness
{{ subjective or "No HPI documented" }}

## Review of Systems
{{ review_of_systems or "Not performed" }}

## Past Medical History
{{ past_medical_history or "Not discussed" }}

## Medications
{{ medications or "Not reviewed" }}

## Allergies
{{ allergies or "NKDA" }}

## Social History
{{ social_history or "Not obtained" }}

## Physical Examination
{{ objective or "No examination documented" }}

## Assessment and Plan
### Assessment
{{ assessment or "No assessment provided" }}

### Plan
{{ plan or "No plan discussed" }}

## Follow-up
{{ followup or "Not specified" }}

---
*Detailed note generated on {{ timestamp or "unknown date" }}*''',

        "progress_note.j2": '''# Progress Note

**Date:** {{ date or "Not specified" }}
**Patient:** {{ patient_name or "Not specified" }}
**Provider:** {{ provider_name or "Not specified" }}

## Interval History
{{ subjective or "No interval history documented" }}

## Current Symptoms
{{ current_symptoms or "Not discussed" }}

## Examination
{{ objective or "No examination performed" }}

## Assessment
{{ assessment or "No assessment provided" }}

## Plan
{{ plan or "No plan discussed" }}

## Follow-up
{{ followup or "Not specified" }}

---
*Progress note generated on {{ timestamp or "unknown date" }}*''',

        "custom_example.j2": '''# Custom Medical Note

**Visit Date:** {{ date or "Not specified" }}
**Patient:** {{ patient_name or "Not specified" }}
**Provider:** {{ provider_name or "Not specified" }}
**Visit Type:** {{ visit_type or "Standard Visit" }}

## Chief Complaint
{{ chief_complaint or "Not documented" }}

## History
{{ subjective or "No history obtained" }}

## Examination
{{ objective or "No examination performed" }}

## Clinical Impression
{{ assessment or "No impression documented" }}

## Treatment Plan
{{ plan or "No plan discussed" }}

{% if custom_sections %}
{% for section in custom_sections %}
## {{ section|title }}
{{ get(section.lower()) or "No information provided" }}

{% endfor %}
{% endif %}

---
*Custom note template - modify as needed*'''
    }
    
    created_count = 0
    for filename, content in templates.items():
        template_path = templates_dir / filename
        
        if not template_path.exists():
            with open(template_path, 'w') as f:
                f.write(content)
            print(f"✅ Created template: {filename}")
            created_count += 1
        else:
            print(f"⏭️  Template already exists: {filename}")
    
    return created_count

def create_sample_data():
    """Create sample data files for testing."""
    
    sample_dir = PROJECT_ROOT / "sample_data"
    sample_dir.mkdir(exist_ok=True)
    
    # Create a sample transcript JSON
    sample_transcript = {
        "id": "sample-001",
        "segments": [
            {
                "start": 0.0,
                "end": 15.0,
                "text": "Good morning, how are you feeling today?",
                "speaker_tag": 1,
                "confidence": 0.95
            },
            {
                "start": 15.5,
                "end": 32.0,
                "text": "I've been having some chest pain and shortness of breath for the past few days.",
                "speaker_tag": 2,
                "confidence": 0.92
            },
            {
                "start": 33.0,
                "end": 48.0,
                "text": "Can you describe the chest pain? Is it sharp, dull, or crushing?",
                "speaker_tag": 1,
                "confidence": 0.97
            }
        ],
        "language": "en-US",
        "duration": 180.0,
        "filename": "sample_visit.mp3",
        "created_at": "2024-01-01T10:00:00Z"
    }
    
    import json
    sample_file = sample_dir / "sample_transcript.json"
    if not sample_file.exists():
        with open(sample_file, 'w') as f:
            json.dump(sample_transcript, f, indent=2)
        print(f"✅ Created sample transcript: {sample_file}")
    else:
        print(f"⏭️  Sample transcript already exists")

def main():
    """Main seeding function."""
    print("🌱 Seeding Ambient Scribe Templates and Sample Data")
    print("=" * 50)
    
    try:
        # Create templates
        created_templates = create_default_templates()
        
        # Create sample data
        create_sample_data()
        
        print(f"\n✅ Seeding completed successfully!")
        print(f"📄 Created {created_templates} new templates")
        print(f"📁 Templates directory: {PROJECT_ROOT / 'templates'}")
        print(f"📊 Sample data directory: {PROJECT_ROOT / 'sample_data'}")
        
    except Exception as e:
        print(f"\n❌ Error during seeding: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
