# Ambient Scribe UI

A modern React-based user interface for the Ambient Scribe medical transcription and note generation system.

## Tech Stack

- React 18
- TypeScript
- Vite
- TailwindCSS
- Radix UI Components
- TipTap Editor
- React Dropzone
- Tanstack Router
- Axios

## Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn

## Development Setup

1. Navigate to the UI directory:
   ```bash
   cd ambient-scribe/apps/ui
   ```

2. Install dependencies:
   ```bash
   npm install
   # or
   yarn install
   ```

3. Create a `.env` file in the root directory with the following content:
   ```env
   VITE_API_URL=http://localhost:8000  # Adjust if your API runs on a different port
   ```

4. Start the development server:
   ```bash
   npm run dev
   # or
   yarn dev
   ```

The application will be available at `http://localhost:5173` by default.

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier

## Project Structure

```
src/
├── app/
│   └── App.tsx         # Main application component
├── components/         # Reusable UI components
│   ├── AudioDropzone.tsx
│   ├── NoteEditor.tsx
│   ├── TemplatePicker.tsx
│   ├── Toaster.tsx
│   ├── TracePanel.tsx
│   └── TranscriptViewer.tsx
├── lib/
│   ├── api.ts         # API client and endpoints
│   └── schema.ts      # TypeScript type definitions
├── styles/
│   └── index.css      # Global styles and Tailwind imports
└── main.tsx          # Application entry point
```

## Development Guidelines

1. Follow the TypeScript type system strictly
2. Use the provided Radix UI components for consistent UI/UX
3. Follow the existing component structure
4. Use TailwindCSS for styling
5. Format code using Prettier before committing

## Building for Production

To create a production build:

```bash
npm run build
# or
yarn build
```

The build output will be in the `dist` directory.
