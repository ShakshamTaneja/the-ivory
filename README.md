<div align="center">

# THE IVORY INDEX

**AI-Powered US College Admissions Counselor**

*A Division of AOArose · Imperial Eminence Cyberguard Corporation*

[![Version](https://img.shields.io/badge/version-1.0.1-C9A84C?style=flat-square&labelColor=0a0a14)](https://github.com/ImperialECC/the-ivory/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4?style=flat-square&labelColor=0a0a14)](https://github.com/ImperialECC/the-ivory/releases/latest)
[![License](https://img.shields.io/badge/license-Proprietary-C9A84C?style=flat-square&labelColor=0a0a14)](https://legal.aoarose.com)
[![Research](https://img.shields.io/badge/research-Working%20Paper%20001-C9A84C?style=flat-square&labelColor=0a0a14)](https://research.imperialecc.com)

<br/>

> *Scientia · Disciplina · Impactus*

<br/>

**The Ivory Index** is an offline, privacy-first AI admissions counselor for students applying to US universities. Every AI model runs locally on your device using [Ollama](https://ollama.com). No data ever leaves your machine.

<br/>

[![Download for Windows](https://img.shields.io/badge/%E2%AC%87%20Download%20for%20Windows-The%20Ivory%201.0.1-C9A84C?style=for-the-badge&labelColor=0a0a14)](https://github.com/ImperialECC/the-ivory/releases/latest)

</div>

---

## Why The Ivory Index

The US college admissions consulting industry is worth over **$2.9 billion**. Students from wealthy families access elite counselors, essay coaches, and strategy advisors that cost $10,000 to $50,000 per application cycle. Everyone else flies blind.

The Ivory Index was built to close that gap, delivering the same caliber of strategic intelligence through a locally-executed, privacy-preserving AI that requires no internet connection, no subscription, and no cloud account. Your essays, your profile, your strategy: none of it leaves your computer.

The platform is grounded in original research by Imperial ECC's Research Division. Read the full working paper at [research.imperialecc.com](https://research.imperialecc.com).

---

## What's Inside

| Module | Description |
|---|---|
| **Application Studio** | Rate, analyze, and build essays for specific universities. AI scores on 8 dimensions with detailed feedback. Includes SOP builder, Why School, Common App personal statement, and supplement writing. |
| **AI Counselor** | General-purpose admissions counselor. Full streaming conversation with context from your profile. |
| **Uni Advisor** | State-by-state university intelligence. Pick a state, ask strategic questions about any school. |
| **Scholarship Finder** | 104 curated US scholarships with eligibility filters, insider tips, and AI strategy generation. |
| **F1 Visa Center** | DS-160 field-by-field guide, document checklist, and AI mock visa interview with feedback. |
| **Resume Builder** | Upload your existing resume (PDF or DOCX), parse it with AI, and rebuild it for the Common App activity list or graduate CV. |
| **Interview Prep** | College admissions mock interviews with AI feedback tailored to your target school. |
| **University Hub** | Search and save universities. Financial aid data, acceptance rates, and program details. |
| **Application Tracker** | Track application status per school across all deadlines. |
| **Profile Analyzer** | Identify your strongest and weakest areas across academic, extracurricular, and personal dimensions. |
| **History and Logs** | Full document vault. Every AI output saved and searchable by type and source. |

---

## How It Works

```
Your Device
  |
  +-- The Ivory Index (Electron App)
  |     +-- React UI (your workspace)
  |     +-- Local Data Server (port 11435)
  |           +-- Profile and settings  (~/.theivorry/)
  |           +-- Essay vault and chat history
  |
  +-- Ollama (Local LLM Runtime)
        +-- llama3.2 / gemma / mistral (your choice)
        +-- Runs at 127.0.0.1:11434
        +-- GPU-accelerated (NVIDIA CUDA / AMD ROCm)
```

**No cloud. No account. No subscription.** The app and Ollama communicate on localhost only. Nothing leaves your machine.

---

## Installation

### Step 1: Install Ollama

Download and install Ollama from [ollama.com](https://ollama.com/download/windows). It runs in the background automatically after installation.

### Step 2: Pull a Model

Open a terminal and run:

```bash
ollama pull llama3.2
```

This downloads a ~2 GB model. You only need to do this once. For better results on a powerful GPU:

```bash
ollama pull gemma3:12b
```

### Step 3: Install The Ivory Index

Download the installer from the [latest release](https://github.com/ImperialECC/the-ivory/releases/latest) and run it. The app installs silently and launches automatically.

### Step 4: Complete Onboarding

On first launch, a 5-step onboarding wizard captures your profile: personal details, academic records, test scores, goals, and resume. This builds the AI context used across all modules.

---

## System Requirements

### Minimum

| | |
|---|---|
| OS | Windows 10 64-bit (version 1903 or later) |
| CPU | Intel Core i5 8th Gen / AMD Ryzen 5 3600 |
| RAM | 8 GB |
| GPU | DirectX 11 capable, 2 GB VRAM |
| Storage | 10 GB free (app + Ollama + model) |

### Recommended

| | |
|---|---|
| OS | Windows 11 64-bit |
| CPU | Intel Core i7 12th Gen / AMD Ryzen 7 5800X |
| RAM | 16 GB |
| GPU | NVIDIA RTX 3060 8 GB VRAM or better |
| Storage | 20 GB SSD |

GPU acceleration via NVIDIA CUDA or AMD ROCm makes AI responses near-instant. The app works on CPU-only systems but inference is slower.

---

## Privacy

- All AI processing happens on your device via Ollama
- Profile and document data stored locally at `%USERPROFILE%\.theivorry\`
- No telemetry, no analytics, no account creation required
- No network calls except to `127.0.0.1:11434` (Ollama) and `127.0.0.1:11435` (local data server)
- Google Fonts CDN is called only during PDF export (optional feature)

---

## Research Foundation

The Ivory Index was designed using original intelligence on the US admissions system. The underlying research covers:

- University typologies and behavioral architecture
- Holistic review decision frameworks
- Financial aid engineering and need calculation
- Common App component strategy
- F1 visa officer evaluation patterns

Read the full working paper: [research.imperialecc.com](https://research.imperialecc.com)

---

## Releases

| Version | Date | Download |
|---|---|---|
| 1.0.1 | June 2026 | [The Ivory Setup 1.0.1.exe](https://github.com/ImperialECC/the-ivory/releases/latest) |

---

## Legal

Copyright (c) 2025-2026 Imperial Eminence Cyberguard Corporation. All rights reserved.

This software is proprietary. Redistribution, reverse engineering, or modification without written permission from Imperial ECC is prohibited.

- License terms: [legal.aoarose.com](https://legal.aoarose.com)
- Contact: [edu@imperialecc.com](mailto:edu@imperialecc.com)
- Research: [research.imperialecc.com](https://research.imperialecc.com)

---

<div align="center">

**Imperial Eminence Cyberguard Corporation**

*A Division of AOArose · Est. MMXXV*

[research.imperialecc.com](https://research.imperialecc.com) · [legal.aoarose.com](https://legal.aoarose.com) · [edu@imperialecc.com](mailto:edu@imperialecc.com)

</div>
