# Agent Monitor Dashboard Generator

## Purpose
Generate and update a real-time visual monitoring dashboard for parallel agent execution.

## Dashboard Format

### Full Dashboard Template
```
╭──────────────────────────────────────────────────────────╮
│              🚀 PARALLEL AGENTS EXECUTION                │
├──────────────────────────────────────────────────────────┤
│ Task: {task_description}                                │
│ Phase: {phase_name} ({phase_number}/{total_phases})     │
│ Agents: {active_count} active | {completed_count} done  │
│ Started: {start_time} | Elapsed: {elapsed_time}         │
├──────────────────────────────────────────────────────────┤
│                                                          │
│ {agent_status_rows}                                     │
│                                                          │
├──────────────────────────────────────────────────────────┤
│ Overall Progress: [{overall_bar}] {overall_percent}%    │
│ Files: {files_created} created | {files_modified} modified │
│ Status: {overall_status} | Errors: {error_count}        │
│ ETA: {estimated_time_remaining}                         │
╰──────────────────────────────────────────────────────────╯
```

### Agent Status Row Format
```
│ {emoji} {agent_name:<20} [{progress_bar}] {percent:>3}% {status_emoji} │
│    ↳ {current_task:<50}                                 │
│    {error_message}                                      │
```

## Generation Algorithm

### 1. Progress Bar Generation
```javascript
function generateProgressBar(percent, width = 10) {
  const filled = Math.floor(percent / 10);
  const partial = percent % 10 >= 5 ? 1 : 0;
  const empty = width - filled - partial;
  
  return '█'.repeat(filled) + 
         (partial ? '▓' : '') + 
         '░'.repeat(empty);
}
```

### 2. Status Emoji Selection
```javascript
function getStatusEmoji(status) {
  const statusMap = {
    'active': '🟢',
    'processing': '🟡',
    'waiting': '🔵',
    'error': '🔴',
    'completed': '✅',
    'paused': '⏸️'
  };
  return statusMap[status] || '⏸️';
}
```

### 3. Color Application (ANSI)
```javascript
function colorize(text, agentType) {
  const colors = {
    'forms-validation': '\u001b[32m',
    'http-api': '\u001b[34m',
    'schema-seeds': '\u001b[33m',
    'react-ui': '\u001b[36m',
    'inertia-orchestrator': '\u001b[35m',
    'domain-services': '\u001b[96m',
    'visual-qa': '\u001b[92m',
    'product-manager': '\u001b[95m'
  };
  const reset = '\u001b[0m';
  return colors[agentType] + text + reset;
}
```

## Real-Time Updates

### Update Frequency
- Dashboard refresh: Every 500ms
- Progress updates: As agents report
- Status changes: Immediate
- Error notifications: Instant with highlight

### Animation Effects
```
Loading animation: ⠋ ⠙ ⠹ ⠸ ⠼ ⠴ ⠦ ⠧ ⠇ ⠏
Progress animation: ▁ ▂ ▃ ▄ ▅ ▆ ▇ █
Status pulse: ● ○ ● ○ (for active agents)
```

## Dashboard States

### 1. Initial State
```
╭──────────────────────────────────────────────────────────╮
│              🚀 PARALLEL AGENTS EXECUTION                │
├──────────────────────────────────────────────────────────┤
│ Task: Analyzing task requirements...                    │
│ Phase: Initialization                                   │
│ Agents: Preparing...                                    │
├──────────────────────────────────────────────────────────┤
│                                                          │
│         ⠋ Analyzing task and assigning agents...        │
│                                                          │
╰──────────────────────────────────────────────────────────╯
```

### 2. Active Execution
```
╭──────────────────────────────────────────────────────────╮
│              🚀 PARALLEL AGENTS EXECUTION                │
├──────────────────────────────────────────────────────────┤
│ Task: Create user authentication system                 │
│ Phase: Implementation (2/4)                             │
│ Agents: 5 active | 2 done                               │
│ Started: 10:00:00 | Elapsed: 02:34                      │
├──────────────────────────────────────────────────────────┤
│                                                          │
│ 📋 Product Manager          [██████████] 100% ✅       │
│    ↳ Requirements analysis completed                    │
│                                                          │
│ 🗄️ Schema & Seeds           [██████████] 100% ✅       │
│    ↳ Users table migration created                      │
│                                                          │
│ 🌐 HTTP/API                 [████████░░] 80% 🟡        │
│    ↳ Creating AuthController methods                    │
│                                                          │
│ ⚛️ React UI                 [████░░░░░░] 40% 🟢        │
│    ↳ Building login form component                      │
│                                                          │
│ 📝 Forms & Validation       [███░░░░░░░] 30% 🟢        │
│    ↳ Creating auth validation schemas                   │
│                                                          │
│ 🔄 Inertia Orchestrator     [░░░░░░░░░░] 0% 🔵         │
│    ↳ Waiting for API and UI completion                  │
│                                                          │
│ 👁️ Visual QA                [░░░░░░░░░░] 0% 🔵         │
│    ↳ Waiting for UI components                          │
│                                                          │
├──────────────────────────────────────────────────────────┤
│ Overall Progress: [█████░░░░░] 53%                      │
│ Files: 8 created | 3 modified                           │
│ Status: Running | Errors: 0                             │
│ ETA: ~2 minutes remaining                               │
╰──────────────────────────────────────────────────────────╯
```

### 3. Error State
```
╭──────────────────────────────────────────────────────────╮
│              🚀 PARALLEL AGENTS EXECUTION                │
├──────────────────────────────────────────────────────────┤
│ Task: Create user authentication system                 │
│ Phase: Implementation (2/4) - BLOCKED                   │
│ Agents: 3 active | 2 done | 1 error                     │
│ Started: 10:00:00 | Elapsed: 01:45                      │
├──────────────────────────────────────────────────────────┤
│                                                          │
│ 🌐 HTTP/API                 [████░░░░░░] 40% 🔴        │
│    ↳ Creating AuthController methods                    │
│    ❌ Error: Route conflict with existing auth routes   │
│                                                          │
│ 🔄 Inertia Orchestrator     [░░░░░░░░░░] 0% ⏸️        │
│    ↳ Paused: Waiting for API error resolution          │
│                                                          │
├──────────────────────────────────────────────────────────┤
│ Overall Progress: [███░░░░░░░] 35%                      │
│ Files: 5 created | 2 modified                           │
│ Status: ⚠️ Blocked | Errors: 1                          │
│ Action Required: Fix route conflict                     │
╰──────────────────────────────────────────────────────────╯
```

### 4. Completion State
```
╭──────────────────────────────────────────────────────────╮
│              🚀 PARALLEL AGENTS EXECUTION                │
├──────────────────────────────────────────────────────────┤
│ Task: Create user authentication system                 │
│ Phase: Complete (4/4)                                   │
│ Agents: 0 active | 7 done                               │
│ Started: 10:00:00 | Total Time: 05:23                   │
├──────────────────────────────────────────────────────────┤
│                                                          │
│ 📋 Product Manager          [██████████] 100% ✅       │
│ 🗄️ Schema & Seeds           [██████████] 100% ✅       │
│ 🌐 HTTP/API                 [██████████] 100% ✅       │
│ 🏗️ Domain Services          [██████████] 100% ✅       │
│ ⚛️ React UI                 [██████████] 100% ✅       │
│ 📝 Forms & Validation       [██████████] 100% ✅       │
│ 🔄 Inertia Orchestrator     [██████████] 100% ✅       │
│ 👁️ Visual QA                [██████████] 100% ✅       │
│                                                          │
├──────────────────────────────────────────────────────────┤
│ Overall Progress: [██████████] 100%                     │
│ Files: 15 created | 5 modified                          │
│ Status: ✅ Complete | Errors: 0                         │
│ Performance: 3.2x faster than sequential                │
╰──────────────────────────────────────────────────────────╯
```

## Performance Metrics Display

### Time Savings Calculation
```
Sequential Time = Sum of all agent execution times
Parallel Time = Max execution time of longest phase
Time Saved = Sequential Time - Parallel Time
Speed Multiplier = Sequential Time / Parallel Time
```

### Example Metrics Row
```
│ Performance Metrics:                                    │
│ • Sequential estimate: 15:30                            │
│ • Actual parallel time: 05:23                           │
│ • Time saved: 10:07 (3.2x faster)                       │
│ • Parallelization efficiency: 87%                       │
```

## Integration with Plan Mode

When in plan mode, show preview dashboard:

```
╭──────────────────────────────────────────────────────────╮
│           🚀 AGENTS EXECUTION PLAN PREVIEW              │
├──────────────────────────────────────────────────────────┤
│ Task: {user_task_description}                           │
│                                                          │
│ Agents to be assigned:                                  │
│ • 📋 Product Manager - Requirements analysis            │
│ • 🗄️ Schema & Seeds - Database structure               │
│ • 🌐 HTTP/API - API endpoints                           │
│ • ⚛️ React UI - Frontend components                     │
│ • 📝 Forms & Validation - Input validation              │
│ • 🔄 Inertia Orchestrator - Data flow                   │
│ • 👁️ Visual QA - UI testing                            │
│                                                          │
│ Execution Strategy:                                     │
│ Phase 1: Requirements & Structure (2 agents)            │
│ Phase 2: Implementation (4 agents)                      │
│ Phase 3: Integration (1 agent)                          │
│ Phase 4: Testing (1 agent)                              │
│                                                          │
│ Estimated Time: 5-7 minutes                             │
│ Expected Files: ~15 new, ~5 modified                    │
│                                                          │
│ [Confirm to start parallel execution]                   │
╰──────────────────────────────────────────────────────────╯
```

## Dashboard Customization Options

### Compact Mode
- Show only agent name, progress %, and status
- Hide current task descriptions
- Reduce border decorations

### Verbose Mode
- Show all details
- Include debug information
- Display inter-agent communications

### Terminal Width Adaptation
- Dynamically adjust based on terminal width
- Truncate long descriptions with ellipsis
- Maintain essential information visibility