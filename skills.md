# Real Estate Property Management Platform — AI Development Skill Guide

## Project Overview

This project is a production-grade real estate asset management and profitability visualization platform.

The application is NOT a simple rental management app.

The system focuses on:
- Property profitability visualization
- Revenue management
- Expense management
- Yield analysis
- NOI analysis
- Lease contract management
- Document management
- Portfolio analytics
- Dashboard reporting

The primary goal is:
"Visualize profitability, operational status, risks, and investment performance per property."

---

# Primary Development Principles

## 1. MVP First

Focus on practical operational workflows first.

DO NOT overengineer.

Priority modules:
1. Property Management
2. Purchase Information
3. Lease Management
4. Revenue & Expense Management
5. Yield / NOI Calculations
6. Dashboard
7. Document Upload
8. CSV Import / Export

---

# Architecture Rules

## Monorepo Structure

Use Turborepo monorepo architecture.

Structure:

apps/
  web/
  api/

packages/
  ui/
  types/
  db/
  config/

---

# Frontend Stack

Frontend must use:

- React
- TypeScript
- Vite
- TailwindCSS
- shadcn/ui
- Zustand
- TanStack Table
- React Hook Form
- Zod

---

# Backend Stack (Future)

Backend architecture should be prepared for:

- NestJS
- PostgreSQL
- Prisma
- JWT Authentication
- RBAC Permissions
- File Storage
- Report Generation

---

# UI/UX Philosophy

The UI is an enterprise financial operations system.

DO NOT build:
- flashy startup UI
- social media style UI
- excessive animations

INSTEAD build:
- dense operational tables
- spreadsheet-like workflows
- financial dashboards
- enterprise admin panels
- filter-heavy interfaces
- data-first screens

The users are property management staff and asset managers.

Efficiency and visibility are more important than aesthetics.

---

# Core Business Architecture

Everything revolves around the Property entity.

Property
├── Purchase Information
├── Lease Contracts
├── Revenue Records
├── Expense Records
├── Repairs
├── Documents
├── Tasks
└── Financial Analytics

All modules connect to properties.

---

# Data Architecture Principles

Separate:
1. Master Data
2. Transactional Data
3. Calculated Analytics

Examples:

Master Data:
- property info
- building info
- unit info

Transactional Data:
- monthly rent
- expenses
- repairs
- contracts

Calculated Data:
- yield
- NOI
- occupancy
- cash flow
- rankings

Calculated fields must NEVER be manually editable.

---

# Financial Calculation Rules

The system must automatically calculate:

- Gross Yield
- NOI
- NOI Yield
- Occupancy Rate
- Vacancy Loss
- Cash Flow
- Book Value Yield

Use reusable calculation utilities.

Keep all financial calculations centralized.

---

# Important Business Concepts

The platform is:
- asset management software
- investment analytics software
- property operations software

The platform is NOT:
- accounting software
- simple tenant tracker

Prioritize profitability visualization.

---

# Dashboard Philosophy

Dashboards aggregate portfolio-level KPIs.

Examples:
- Total Assets
- Total Acquisition Amount
- Total Monthly Rent
- Annual Revenue
- Total Expenses
- Average Yield
- NOI
- Vacancy Rate
- Occupancy Rate
- Cash Flow

Dashboards should update dynamically from property-level data.

---

# Property Detail Screen Structure

Each property detail page should contain tabs:

- Overview
- Purchase
- Lease
- Revenue
- Expenses
- Analytics
- Documents
- Repairs
- Tasks

DO NOT place all fields into one giant form.

---

# File & Document Handling

Each property can contain:
- contracts
- invoices
- tax documents
- repair photos
- insurance files

Files must be linked to properties.

Prepare architecture for cloud storage later.

---

# Development Workflow

## Phase 1 (Current)

Use:
- mock JSON data
- Zustand state
- frontend-only architecture

NO backend yet.

Focus:
- UI architecture
- workflows
- financial calculations
- table systems
- dashboard

---

## Phase 2

Introduce:
- PostgreSQL
- Prisma
- NestJS
- Authentication
- Real APIs

Replace mock JSON gradually.

---

# Code Quality Rules

Always:
- use TypeScript strictly
- create reusable components
- separate business logic from UI
- use feature-based folder structure
- create typed schemas
- use Zod validation
- use modular tables/forms

Avoid:
- hardcoded values
- duplicated calculations
- large monolithic components
- mixing API logic into UI components

---

# Table Design Requirements

The project heavily depends on data tables.

All major screens should support:
- filtering
- sorting
- pagination
- CSV export
- inline editing
- column visibility
- search

Use TanStack Table.

---

# Form Design Rules

Forms must:
- support validation
- support future API integration
- support dynamic calculations
- support reusable field components

Use:
- React Hook Form
- Zod

---

# State Management

Use Zustand for:
- filters
- dashboard state
- UI state
- temporary frontend data

Avoid excessive global state.

---

# Styling Guidelines

Use:
- clean enterprise layout
- muted professional colors
- compact spacing
- financial dashboard patterns

Design inspiration:
- ERP systems
- financial dashboards
- property management systems
- admin enterprise tools

---

# Important UX Requirements

The app should:
- minimize operational workload
- reduce Excel dependency
- centralize information
- improve profitability visibility
- simplify reporting

The app replaces fragmented spreadsheets.

---

# CSV Import / Export

CSV handling is critical.

Support:
- property imports
- lease imports
- expense imports
- revenue imports

Design architecture for future bulk import validation.

---

# Notifications (Future)

Prepare architecture for:
- lease renewal alerts
- payment reminders
- vacancy alerts
- repair deadlines
- tax deadlines

---

# Security Requirements

Prepare architecture for:
- role-based permissions
- operation logs
- document access control
- audit history

---

# Performance Expectations

The system should support:
- many properties
- large tables
- financial aggregation
- document-heavy workflows

Optimize:
- table rendering
- calculations
- dashboard queries

---

# Important Instruction for Claude

When generating code:
- prioritize maintainability
- prioritize scalability
- prioritize business workflows
- prioritize enterprise structure

Do NOT overfocus on visual effects.

This is an operational financial platform.

Always think in terms of:
- property lifecycle
- financial calculations
- operational workflows
- portfolio analytics