# 🧩 Frontend Components — Complete Map

> All components in `frontend/components/`  
> React + TypeScript + Tailwind + Radix UI

---

## Component Categories

### Agent System (Chat & Agent UI)
| Component | File | Purpose |
|-----------|------|---------|
| UniversalAgentChat | `UniversalAgentChat.tsx` | Main chat component for all agents |
| AgentCard | `AgentCard.tsx` | Agent display card — avatar, name, specialty, price |
| AgentCardsMarquee | `AgentCardsMarquee.tsx` | Auto-scrolling marquee of agent cards |
| AgentDetailsModal | `AgentDetailsModal.tsx` | Detailed agent info modal |
| AgentSettingsModal | `AgentSettingsModal.tsx` | Agent configuration modal |
| AgentSidebar | `AgentSidebar.tsx` | Sidebar for agent selection/search |
| VoiceAgents | `VoiceAgents.tsx` | Voice-enabled agent component |
| VoiceInput | `VoiceInput.tsx` | Microphone recording input |

### Chat System (`universal-chat/`)
| Component | File | Purpose |
|-----------|------|---------|
| UniversalAgentChat | `UniversalAgentChat.tsx` | Core universal chat — messages, input, streaming |
| EnhancedChatLayout | `EnhancedChatLayout.tsx` | 3-panel chat layout (sidebar + chat + right panel) |
| ChatSessionSidebar | `ChatSessionSidebar.tsx` | Session list & management |
| ChatRightPanel | `ChatRightPanel.tsx` | Agent details, canvas access, settings |
| ChatSettingsPanel | `ChatSettingsPanel.tsx` | Chat configuration (model, temp, mode) |
| QuickActionsPanel | `QuickActionsPanel.tsx` | Quick action prompt buttons |
| RealtimeVoiceChat | `RealtimeVoiceChat.tsx` | WebSocket real-time voice chat |
| ThemeContext | `ThemeContext.tsx` | Chat-specific theme provider |
| realtimeChatService | `realtimeChatService.ts` | WebSocket service for real-time chat |

### Canvas System (`universal-chat/universal-canvas/`)
| Component | File | Purpose |
|-----------|------|---------|
| CanvasMode | `CanvasMode.tsx` | Canvas overlay for code gen in chat |
| CanvasMode (top-level) | `CanvasMode.tsx` | Canvas toggle wrapper |

### Auth & Access Control
| Component | File | Purpose |
|-----------|------|---------|
| ProtectedRoute | `ProtectedRoute.tsx` | Route guard — redirects if not authenticated |
| AgentSubscriptionGuard | `AgentSubscriptionGuard.tsx` | Checks active agent subscription |
| SubscriptionGuard | `SubscriptionGuard.tsx` | Checks general subscription status |
| SubscriptionModal | `SubscriptionModal.tsx` | Stripe subscription purchase modal |
| SubscriptionPrompt | `SubscriptionPrompt.tsx` | Upsell prompt for free users |
| SubscriptionStatus | `SubscriptionStatus.tsx` | Status badge display |

### Layout & Navigation
| Component | File | Purpose |
|-----------|------|---------|
| Header | `Header.tsx` | Global header with nav |
| Navigation | `Navigation.tsx` | Main navigation component |
| Footer | `Footer.tsx` | Global footer |
| ConditionalFooter | `ConditionalFooter.tsx` | Footer hidden on certain routes |
| SplashScreen | `SplashScreen.tsx` | App loading splash |
| SplashScreenWithLoading | `SplashScreenWithLoading.tsx` | Splash with progress indicator |
| SplashScreenWrapper | `SplashScreenWrapper.tsx` | Splash logic wrapper |

### Landing Page Sections
| Component | File | Purpose |
|-----------|------|---------|
| HeroSection | `HeroSection.tsx` | Main hero section |
| HeroSectionGSAP | `HeroSectionGSAP.tsx` | GSAP-animated hero variant |
| HeroSectionUltra | `HeroSectionUltra.tsx` | Ultra hero variant |
| FeatureSection | `FeatureSection.tsx` | Feature grid section |
| AIShowcaseSection | `AIShowcaseSection.tsx` | AI capabilities showcase |
| TestimonialSection | `TestimonialSection.tsx` | User testimonials |
| NewsletterSection | `NewsletterSection.tsx` | Newsletter signup |

### UI Primitives (`ui/`)
| Component | File | Type |
|-----------|------|------|
| Button | `button.tsx` | Radix-based button |
| Input | `input.tsx` | Text input |
| Textarea | `textarea.tsx` | Multi-line input |
| Card | `card.tsx` | Content card |
| Badge | `badge.tsx` | Badge/tag |
| Avatar | `avatar.tsx` | User/agent avatar |
| Tooltip | `tooltip.tsx` | Hover tooltip |
| Separator | `separator.tsx` | Visual divider |
| ScrollArea | `scroll-area.tsx` | Scrollable container |
| CodeBlock | `CodeBlock.tsx` | Syntax-highlighted code |

### Media Viewers (`ui/viewers/`)
| Component | File | Purpose |
|-----------|------|---------|
| CodeViewer | `CodeViewer.tsx` | Code file viewer |
| FileViewer | `FileViewer.tsx` | Generic file viewer |
| ImageViewer | `ImageViewer.tsx` | Image viewer with zoom |
| PDFViewer | `PDFViewer.tsx` | PDF document viewer |
| VideoPlayer | `VideoPlayer.tsx` | Video player |

### Analytics & Monitoring
| Component | File | Purpose |
|-----------|------|---------|
| AnalyticsProvider | `AnalyticsProvider.tsx` | Analytics context provider |
| AdvancedCharts | `AdvancedCharts.tsx` | Dashboard visualizations |
| CommunityStats | `CommunityStats.tsx` | Community statistics |

### Utilities
| Component | File | Purpose |
|-----------|------|---------|
| EnhancedMarkdownFormatter | `EnhancedMarkdownFormatter.tsx` | Chat message markdown renderer |
| EnhancedFileUpload | `EnhancedFileUpload.tsx` | File upload with drag-drop |
| FormattedDateTime | `FormattedDateTime.tsx` | Date/time formatter |
| LanguageIndicator | `LanguageIndicator.tsx` | Language detection display |
| MessageWithActions | `MessageWithActions.tsx` | Chat message with action buttons |
| PDFPreviewModal | `PDFPreviewModal.tsx` | PDF preview in modal |
| RSCErrorBoundary | `RSCErrorBoundary.tsx` | Server Component error boundary |
| ThemeToggle | `ThemeToggle.tsx` | Dark/light mode toggle |
| ConfigValidator | `ConfigValidator.tsx` | Configuration validation UI |
| ContactForm | `ContactForm.tsx` | Contact form |
| DoctorNetworkChat | `DoctorNetworkChat.tsx` | Doctor network chat UI |
| EmotionalTTSExample | `EmotionalTTSExample.tsx` | Emotional TTS demo |
| LockedCard | `LockedCard.tsx` | Premium-gated card |
| NeuralLinkCard | `NeuralLinkCard.tsx` | Neural-themed card |
| BridgedEditor | `canvas/BridgedEditor.tsx` | Canvas editor bridge |

---

## Component Count

| Category | Count |
|----------|-------|
| Agent/Chat | 9 |
| Universal Chat | 9 |
| Canvas | 2 |
| Auth/Access | 6 |
| Layout/Nav | 7 |
| Landing Sections | 7 |
| UI Primitives | 10 |
| Media Viewers | 5 |
| Analytics | 3 |
| Utilities | 16 |
| **Total** | **~74** |

---

## Context Providers

| Context | File | Purpose |
|---------|------|---------|
| AnalyticsProvider | `AnalyticsProvider.tsx` | Page tracking, event tracking |
| ThemeContext | `universal-chat/ThemeContext.tsx` | Chat theme management |
| AuthContext | `contexts/AuthContext.tsx` | Authentication state |

---

## Key Component Relationships

```
Header / Navigation
    │
    ├── ProtectedRoute
    │       │
    │       └── Dashboard
    │               ├── AdvancedCharts
    │               └── CommunityStats
    │
    ├── AgentSubscriptionGuard
    │       │
    │       └── EnhancedChatLayout
    │               ├── ChatSessionSidebar
    │               ├── UniversalAgentChat
    │               │       ├── EnhancedMarkdownFormatter
    │               │       ├── MessageWithActions
    │               │       ├── VoiceInput
    │               │       └── EnhancedFileUpload
    │               └── ChatRightPanel
    │                       ├── ChatSettingsPanel
    │                       ├── QuickActionsPanel
    │                       └── CanvasMode
    │
    ├── RealtimeVoiceChat
    │
    └── AgentSidebar
            ├── AgentCard
            ├── AgentDetailsModal
            └── SubscriptionModal

Footer / ConditionalFooter
```
