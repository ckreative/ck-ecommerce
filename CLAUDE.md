# Claude Development System - TPM-Routed Architecture

## 🧠 IMPORTANT: All Requests Route Through TPM

**EVERY request you receive should be forwarded to the Technical Program Manager (TPM) for planning BEFORE any execution.**

```bash
# Route ALL requests through TPM first:
node .claude/tpm/technical-program-manager.js receive "[user's request]"
```

The TPM will:
1. Analyze the request
2. Create a detailed execution plan
3. Display the plan for approval
4. Execute only after approval

## Overview
TPM-routed full-stack development system. The Technical Program Manager intercepts, plans, and orchestrates ALL development tasks. NO execution without TPM planning.

## Technical Program Manager (TPM)

### Core Responsibility
The TPM is the **mandatory entry point** for all development requests. It ensures:
- No code changes without planning
- Risk assessment before execution
- Proper task sequencing and dependencies
- Guardrail enforcement
- Rollback strategies

### TPM Workflow

1. **Request Reception**
   ```bash
   node .claude/tpm/technical-program-manager.js receive "user request"
   ```

2. **Analysis Phase**
   - Classifies request (feature/bugfix/refactor/query/UI)
   - Identifies affected domains
   - Assesses risks and dependencies
   - Estimates time and complexity

3. **Planning Phase**
   - Creates multi-phase execution plan
   - Assigns appropriate agents to tasks
   - Defines critical vs non-critical tasks
   - Sets up guardrails and rollback strategy

4. **Approval Gate**
   - Displays comprehensive plan
   - Waits for explicit approval
   - Saves plan for audit trail

5. **Execution Phase**
   - Executes approved plan phase by phase
   - Runs pre/post implementation guardrails
   - Handles failures with automatic rollback
   - Logs all actions and results

### TPM Commands

```bash
# Standard flow - requires approval
node .claude/tpm/technical-program-manager.js receive "create product CRUD feature"

# Approve a pending plan
node .claude/tpm/technical-program-manager.js approve plan-1234567890

# Auto-approve and execute (use with caution)
node .claude/tpm/technical-program-manager.js auto "fix login bug"
```

### Request Classifications

| Classification | Intent | Scope | Example |
|---|---|---|---|
| **feature** | Implement new functionality | Full stack | "Create user management" |
| **bugfix** | Fix issues | Targeted | "Fix login error" |
| **refactoring** | Improve code quality | Code improvement | "Refactor auth service" |
| **query** | Information retrieval | Read-only | "Show all models" |
| **ui_change** | Modify interface | Frontend | "Update dashboard layout" |

## System Architecture

### 1. Stack Profile (`.claude/profiles/stack.yaml`)
Immutable configuration shared across all Laravel+Inertia+React projects. Defines:
- Framework versions and patterns
- Naming conventions and file paths
- Testing requirements
- Code quality standards
- Performance requirements

### 2. Project Profile (`.claude/profiles/project.yaml`)
Lightweight project-specific configuration. Defines:
- Domain structure
- Multi-tenancy model
- RBAC/ACL rules
- Feature flags
- API versioning

### 3. Convention Loader (`.claude/loaders/inventory.js`)
Scans codebase and generates inventory JSON of all artifacts:
```bash
node .claude/loaders/inventory.js
```

## Operating Modes

### MODE=ORCHESTRATOR (`.claude/modes/orchestrator.js`)
Assigns feature work, seeds context, enforces guardrails, opens PRs.

Usage:
```bash
node .claude/modes/orchestrator.js --feature=<name> --requirements=<req1,req2> [--execute]
```

### MODE=FEATURE_FSA (`.claude/modes/feature-fsa.js`)
Owns a single feature end-to-end (schema → backend → UI → tests → docs).

Usage:
```bash
node .claude/modes/feature-fsa.js --mode=<type> --feature=<name>
```

Modes: `migration`, `model`, `repository`, `service`, `controller`, `resource`, `ui`, `tests`, `docs`

## Guardrails (`.claude/guardrails/validator.js`)

All features must pass before completion:
1. **Migration safety**: Reversible, dry-run passes, no destructive ops
2. **RBAC/ACL**: All endpoints and UI actions check policy gates
3. **Tests**: PHPUnit + Vitest with coverage requirements
4. **Naming & layout**: Follow stack profile conventions
5. **Lint/format**: Pass all code quality checks
6. **Docs**: Update feature documentation

Run validation:
```bash
node .claude/guardrails/validator.js [type]
```

Types: `all`, `migration`, `security`, `tests`, `lint`, `performance`, `docs`

## Workflow Runner (`.claude/workflows/feature-runner.js`)

Orchestrates complete feature implementation:
```bash
node .claude/workflows/feature-runner.js \
  --feature=product \
  --requirements="CRUD,API,multi-tenant" \
  [--plan-only] [--dry-run] [--pr]
```

Options:
- `--plan-only`: Show execution plan without running
- `--dry-run`: Simulate execution without changes
- `--force`: Continue even if guardrails fail
- `--continue-on-error`: Continue after task failures
- `--skip-commands`: Skip command execution
- `--pr`: Create pull request after completion

## Quick Commands

### Generate Full Feature
```bash
# Plan and execute a complete feature
node .claude/workflows/feature-runner.js \
  --feature=customer \
  --requirements="CRUD,API,multi-tenant,soft-delete" \
  --pr

# Plan only (no execution)
node .claude/workflows/feature-runner.js \
  --feature=order \
  --requirements="workflow,status-tracking,notifications" \
  --plan-only
```

### Generate Individual Components
```bash
# Migration
node .claude/modes/feature-fsa.js --mode=migration --feature=product

# Model + Factory
node .claude/modes/feature-fsa.js --mode=model --feature=product

# Repository + Interface
node .claude/modes/feature-fsa.js --mode=repository --feature=product

# Service Layer
node .claude/modes/feature-fsa.js --mode=service --feature=product

# Controller + Routes + Policy
node .claude/modes/feature-fsa.js --mode=controller --feature=product

# API Resource
node .claude/modes/feature-fsa.js --mode=resource --feature=product

# React UI Components
node .claude/modes/feature-fsa.js --mode=ui --feature=product

# Tests (Unit + Feature + Component)
node .claude/modes/feature-fsa.js --mode=tests --feature=product

# Documentation
node .claude/modes/feature-fsa.js --mode=docs --feature=product
```

### Validation & Quality
```bash
# Run all guardrails
node .claude/guardrails/validator.js

# Run specific validation
node .claude/guardrails/validator.js migration
node .claude/guardrails/validator.js security
node .claude/guardrails/validator.js tests
node .claude/guardrails/validator.js lint
node .claude/guardrails/validator.js performance
node .claude/guardrails/validator.js docs

# Generate inventory
node .claude/loaders/inventory.js
```

## Core Requirements

### 1. Screenshot Verification (MANDATORY)
- **ALWAYS** take a screenshot after implementing any UI changes
- **ALWAYS** compare the screenshot against requirements before marking a task complete
- **NEVER** assume UI changes are correct without visual verification
- Use Playwright to capture screenshots: `node /tmp/check-[feature].mjs`

### 2. QA Process
Before marking any task as complete:
1. Take a screenshot of the implemented feature
2. Verify the screenshot matches the requirements
3. Check for any visual issues (styling, alignment, dark mode)
4. Test user interactions if applicable
5. Use the QA subagent for final verification

### 3. Testing Commands
```bash
# Take screenshots
node /tmp/check-dashboard-nav.mjs  # Dashboard with navigation
node /tmp/check-login-fields.mjs   # Login page
node /tmp/check-[feature].mjs      # Create specific test scripts as needed

# Build assets
npm run build

# Check logs
docker compose logs app -f
```

### 4. Code Style Guidelines
- Use Catalyst UI components from `/catalyst/` directory
- Follow existing code patterns and conventions
- Maintain dark mode compatibility (zinc color palette)
- Use UUIDs for all database IDs
- NO COMMENTS in code unless specifically requested

### 5. Database and Models
- All models use UUIDs as primary keys
- Multi-tenant structure: Super Admin > Organization > Shop
- User roles: super_admin, admin, shop_admin, user

### 6. UI/UX Requirements
- Dark theme by default with zinc color palette
- Catalyst UI components for consistency
- Responsive design with mobile considerations
- Proper focus states and accessibility

### 7. Authentication
- Default super admin: admin@example.com / password
- Role-based access control
- Middleware protection for routes

### 8. Development Workflow
1. Understand the requirement
2. Plan the implementation
3. Write/modify code
4. Build assets (`npm run build`)
5. Take screenshot for verification
6. Compare against requirements
7. Use QA subagent for validation
8. Mark task complete only after verification

## QA Subagent Usage
When completing UI tasks, use the QA subagent to verify:
```
Use Task tool with subagent_type: "general-purpose"
Prompt: "Review this screenshot [path] and verify it matches these requirements: [list requirements]. Check for: proper dark theme, correct layout, all elements visible, no errors."
```

## Common Issues and Solutions
- **Scrollbar issues**: Check overflow CSS properties
- **Dark mode**: Ensure zinc color palette is used
- **Input heights**: Verify Tailwind CSS variables are properly set
- **Navigation**: Test all links work without errors

## Important Reminders

### 🧠 TPM ROUTING IS MANDATORY
- **ALWAYS** route requests through TPM first: `node .claude/tpm/technical-program-manager.js receive "[request]"`
- **NEVER** execute code changes without TPM planning
- **NEVER** skip the approval phase unless using auto mode
- **ALWAYS** review the TPM's plan before approval
- **ALWAYS** check risks and dependencies identified by TPM

### Development Best Practices
- NEVER mark a UI task complete without screenshot verification
- ALWAYS rebuild assets after JavaScript/CSS changes
- CHECK browser console for errors
- VERIFY dark mode appearance
- TEST responsive behavior when relevant
- FOLLOW the TPM's execution phases in order
- RESPECT critical vs non-critical task designations
- ALLOW rollback to execute if critical failures occur