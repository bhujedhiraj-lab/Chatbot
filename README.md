# Nuvex AI — Personal AI Assistant

Nuvex AI is a full-stack, ChatGPT-inspired personal AI assistant powered by the Groq API, built with React, TypeScript, Tailwind CSS, Node.js, and Express.

## Key Features

- **Streaming AI Chat**: Real-time token streaming via Server-Sent Events (`/api/chat/stream`) using the official `groq-sdk`.
- **Groq Model Selection**: Switch between fast text models (`llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `openai/gpt-oss-120b`) and vision-capable multimodal models (`meta-llama/llama-4-scout-17b-16e-instruct`, `qwen/qwen3.8-27b`).
- **Vision & Camera Support**: Upload JPG, JPEG, PNG, or WEBP images (up to 5 MB) or capture photos from your device camera, with strict validation that image analysis runs only on vision-capable Groq models.
- **Voice Assistant**: Browser Speech-to-Text microphone input and Text-to-Speech playback with play, pause, resume, stop, voice selection, speed, and pitch controls.
- **Intelligent Auto-Scroll**: Automatically follows streamed responses when at the bottom, preserves reading position when scrolling upward, and offers a floating scroll-to-bottom button.
- **Persistent Chat History**: Auto-saves conversations in `localStorage` grouped by date (`Today`, `Yesterday`, `Previous 7 Days`, `Older`) with search, rename, delete, edit-and-resend, regenerate, and export to Markdown (`.md`), Plain Text (`.txt`), or JSON.
- **Security Controls**: Backend-only `GROQ_API_KEY`, request rate limiting, strict MIME/size image validation, and sanitized Markdown rendering.

## Project Structure

```
server.ts                     # Express + Vite full-stack entry point (port 3000)
backend/
  config/models.ts            # Groq model catalog & vision capability rules
  controllers/chatController.ts
  middleware/rateLimiter.ts   # Request rate limiting
  middleware/validateRequest.ts
  routes/chatRoutes.ts
  services/groqService.ts     # Groq SDK streaming & error mapping
src/
  components/                 # Sidebar, ChatHeader, ChatInput, MessageBubble, MarkdownRenderer, CameraModal
  context/ChatContext.tsx     # Global chat, streaming & settings state
  hooks/                      # useSmartScroll, useVoiceAssistant
  pages/                      # ChatPage, SettingsPage
  services/                   # apiService, storageService
  types/chat.ts
```

## Setup & Running Locally

1. **Install dependencies**

```bash
npm install
```

2. **Configure environment variables**

Create a `.env` file in the project root based on `.env.example`:

```env
GROQ_API_KEY=your_groq_api_key_here
PORT=3000
```

3. **Run in development mode** (starts both Express API and Vite frontend on `http://localhost:3000`)

```bash
npm run dev
```

4. **Build and run in production**

```bash
npm run build
npm start
```
