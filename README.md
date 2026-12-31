# MyProgress

Define goals. Track progress. Build better habits.

MyProgress is a personal progress-tracking application designed to help people define goals, build positive habits, monitor their consistency and understand their personal development over time.

The project focuses on simplicity, privacy, flexibility and user control, providing tools to track daily progress, record interruptions, visualize statistics and preserve achievements.

«Project status: In development.»

---

## Overview

MyProgress allows users to create personalized goals and monitor their progress through a structured tracking system.

Each goal has its own progress history, daily confirmations, statistics and milestones.

The application is designed around an important principle: progress should be recorded honestly and controlled by the user.

# Key Features

- Personalized Goals: Create and manage individual goals.
- Daily Confirmations: Manually confirm completed days.
- Progress Tracking: Monitor current and best progress streaks.
- Interruption Records: Register interruptions and their associated causes and lessons.
- Milestones: Preserve achievements throughout the goal's history.
- Statistics: Visualize progress through charts and historical data.
- Custom Reminders: Configure notifications for individual goals.
- Data Backup: Export and import personal data using JSON files.
- Privacy First: Keep personal information stored locally on the user's device.

---

## How It Works

1. Create a Goal

Users create personalized goals by providing a title, description and starting date.

Each goal is tracked independently.

2. Daily Confirmations

Users can manually confirm when they have completed their daily objective.

Confirmations are never generated automatically.

If a user forgets to confirm a day, the application allows a limited retroactive confirmation period.

A missing confirmation does not automatically represent a failure.

3. Track Interruptions

Users can manually register an interruption when their progress is broken.

Each interruption is stored in the historical record and affects the current progress streak.

Previous records and achievements remain preserved.

4. Monitor Progress

The application calculates relevant statistics, including:

- Current streak.
- Best streak.
- Total interruptions.
- Confirmed days.
- Historical consistency.
- Achieved milestones.

5. Receive Reminders

Users can configure personalized reminders for each goal.

Notifications encourage daily confirmations without automatically modifying progress data.

---

# Architecture

MyProgress follows a Modular Monolith architecture, combined with a Local-First application approach.

The application is designed as a single cohesive software system, internally divided into independent modules with clearly defined responsibilities.

Instead of distributing business functionality across multiple microservices, the modules operate within the same application and share the application infrastructure.

Architectural Style

Concept| Architecture
Primary architecture| Modular Monolith
Application approach| Local-First
Execution model| Client-Side Application
Web platform| Progressive Web App
Data persistence| IndexedDB
Android integration| Capacitor

### Modular Monolith

The application is organized into functional modules:

- Goals: Goal creation and management.
- Records: Interruption management and historical records.
- Milestones: Achievement tracking and preservation.
- Statistics: Progress calculations and data analysis.
- Notifications: Reminder configuration and notification management.

Each module encapsulates its own responsibilities while interacting with other modules through defined interfaces and application services.

This approach promotes separation of concerns, maintainability and easier testing without introducing the operational complexity of microservices.

# High-Level Architecture

                  MyProgress
                       |
          +------------+------------+
          |                         |
       Web PWA                 Android App
          |                         |
          +------------+------------+
                       |
              Application Layer
                       |
          +------------+------------+
          |            |            |
        Goals        Records    Statistics
          |            |            |
          +------------+------------+
                       |
                 Service Layer
                       |
                Repository Layer
                       |
                 Database Layer
                       |
                   IndexedDB
                       |
              Local Device Storage

Local-First Approach

MyProgress prioritizes local data storage and user privacy.

Personal information is stored directly on the user's device instead of relying on a centralized cloud database.

The application does not require a traditional backend server or user account to manage personal progress.

The architecture also supports data export and import, allowing users to create backups and recover their information.

Client-Server vs Client-Side

The public version is designed primarily as a client-side application.

The frontend, application logic and local persistence operate on the user's device.

A web server is required to deliver the application files, but it does not need to manage personal goal data.

Some optional capabilities, such as background Web Push notifications, may require a separate technical service.

---

# Technology Stack

Frontend

- TypeScript — Main programming language.
- HTML5 — Application structure.
- CSS3 — Styling and responsive layouts.
- Vanilla JavaScript APIs — Browser functionality.
- SVG — Lightweight data visualizations.

Data Storage

- IndexedDB — Local browser database.
- JSON — Data export and import.
- Database Migrations — Controlled schema evolution.

Web Platform

- Progressive Web App (PWA) — Installable web application.
- Service Workers — Application caching and offline support.
- Web App Manifest — Installation metadata.

Android

- Capacitor — Integration with native Android capabilities.
- Native Local Notifications — Device-based reminders.

Development and Testing

- Node.js — Development environment and tooling.
- TypeScript Compiler (tsc) — Static type checking and compilation.
- Node.js Test Runner — Automated tests.
- Git — Version control.
- GitHub — Source code hosting.

---

# Project Structure

The project follows a modular organization:
```
MyProgress/
│
├── public/
│   ├── icons/
│   ├── manifest.json
│   ├── sw.js
│   └── index.html
│
├── src/
│   ├── app.ts
│   │
│   ├── modules/
│   │   ├── goals/
│   │   ├── records/
│   │   ├── milestones/
│   │   └── statistics/
│   │
│   ├── database/
│   │   ├── connection.ts
│   │   ├── schema.ts
│   │   └── migrations/
│   │
│   ├── repositories/
│   ├── services/
│   ├── notifications/
│   ├── utils/
│   ├── types/
│   └── ui/
│
├── tests/
│
├── capacitor.config.ts
├── package.json
├── tsconfig.json
├── README.md
└── LICENSE
```
The structure may evolve as the application develops.

---

# Privacy and Data Management

Privacy is one of the central principles of MyProgress.

The application uses local-first storage, meaning personal goals, confirmations, interruption records and statistics are stored on the user's device.

The application does not require an account to manage personal progress.

Privacy Principles

- No mandatory user registration.
- No cloud database for personal progress information.
- Local storage through IndexedDB.
- User-controlled data export and import.
- No automatic confirmation of goals.
- No automatic deletion of historical achievements.

Important: Local data may be lost if browser storage is cleared or the device is lost. Users should periodically export backups.

Web notifications may require a separate technical service for background delivery. Such a service must not receive personal goal histories or interruption records.

---

# Development Principles

MyProgress is developed around the following principles:

1. Modularity: Keep application responsibilities separated.
2. Type Safety: Use TypeScript to improve reliability and maintainability.
3. Privacy: Minimize external dependencies for personal data.
4. User Control: Important actions must be initiated by the user.
5. Data Integrity: Preserve historical information.
6. Maintainability: Keep the codebase understandable and extensible.
7. Testing: Validate business rules and important application operations.

---

## License

MyProgress is proprietary software.

The source code is publicly available for portfolio and inspection purposes.

Viewing this repository does not grant permission to copy, reproduce, modify, redistribute, sublicense, commercially exploit or publish derivative versions of the project.

All rights reserved.

See the "LICENSE" (LICENSE) file for the applicable terms.

---

### Author(Hélder Maneco)

Developed as a personal software engineering project, with a focus on TypeScript, modular architecture, local-first applications, privacy and cross-platform development.
