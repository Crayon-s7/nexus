# Nexus

Nexus is an intelligent computer assistant built with Next.js (frontend) and FastAPI (backend), powered by AgentScope.

## Features

- 💬 Chat interface with AI assistant
- 🛠️ Skill management system (code execution, file operations, web requests)
- 🔧 MCP (Model Context Protocol) skill support
- 🎨 Modern UI with dark mode support
- 🖥️ Electron app support

## Tech Stack

**Frontend:**
- Next.js 16
- React 19
- Tailwind CSS
- TypeScript

**Backend:**
- FastAPI
- AgentScope
- SQLite

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm or yarn

### Backend Setup

```bash
# Install Python dependencies
cd backend
pip install -r requirements.txt

# Set environment variables
export DASHSCOPE_API_KEY=your_api_key_here

# Run the backend server
python main.py
```

The backend will run on http://localhost:8000

### Frontend Setup

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

The frontend will run on http://localhost:3001

### Electron App

```bash
# Run in Electron mode
npm run electron:dev
```

## API Endpoints

- `POST /chat` - Chat with the AI assistant
- `GET /skills` - Get all skills
- `GET /skills/{skill_id}` - Get a specific skill
- `POST /skills/{skill_id}/toggle` - Toggle skill enabled state
- `DELETE /skills/{skill_id}` - Delete a custom skill
- `POST /skills/agentskill` - Add an AgentSkill
- `POST /skills/mcp` - Add an MCP skill
- `GET /health` - Health check

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DASHSCOPE_API_KEY` | DashScope API key for the LLM | Required |
| `NEXUS_MODEL` | Model name to use | `qwen-max` |
| `NEXUS_DB_PATH` | Path to SQLite database | `/tmp/nexus_skills.db` |

## License

MIT