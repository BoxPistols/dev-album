import { lazy, Suspense, type ReactNode } from "react";
import { Switch, Route, Redirect } from "wouter";
import { ThemeProvider } from "./contexts/ThemeContext";
import { PlatformProvider } from "./contexts/PlatformContext";
import { LayoutProvider, useLayout } from "./contexts/LayoutContext";
import { OSProvider } from "./contexts/OSContext";
import Navigation from "./components/Navigation";
import KeyboardNav from "./components/KeyboardNav";
import HelpModal from "./components/HelpModal";
import SettingsPopup from "./components/SettingsPopup";
import AchievementToastContainer from "./components/AchievementToast";
import ChatWidget from "./components/ChatWidget";
import { useAutoHeadingIds } from "./hooks/useAutoHeadingIds";
import { useRecordLastPage } from "./hooks/useLastPage";
import { useManualTheme } from "./hooks/useManualTheme";
import { useSeo } from "./hooks/useSeo";
import { Analytics } from "@vercel/analytics/react";

// ── ランディング ──
const Landing = lazy(() => import("./pages/Landing"));
const Announcements = lazy(() => import("./pages/Announcements"));
const PolicyChatQuota = lazy(() => import("./pages/PolicyChatQuota"));
const PolicyPrivacy = lazy(() => import("./pages/PolicyPrivacy"));
const BugReport = lazy(() => import("./pages/BugReport"));
const DevComponents = lazy(() => import("./pages/DevComponents"));
const DevTestResults = lazy(() => import("./pages/DevTestResults"));
const Training = lazy(() => import("./pages/Training"));
const NotFound = lazy(() => import("./pages/NotFound"));

// ── React マニュアル (77ページ) ──
const ReactHome = lazy(() => import("./pages/react/Home"));
const ReactSetup = lazy(() => import("./pages/react/intro/Setup"));
const HelloReact = lazy(() => import("./pages/react/react-basics/HelloReact"));
const Jsx = lazy(() => import("./pages/react/react-basics/Jsx"));
const Components = lazy(() => import("./pages/react/react-basics/Components"));
const Props = lazy(() => import("./pages/react/react-basics/Props"));
const TypeScriptBasics = lazy(() => import("./pages/react/react-basics/TypeScriptBasics"));
const UseState = lazy(() => import("./pages/react/state-events/UseState"));
const Events = lazy(() => import("./pages/react/state-events/Events"));
const ConditionalList = lazy(() => import("./pages/react/state-events/ConditionalList"));
const Forms = lazy(() => import("./pages/react/state-events/Forms"));
const UseEffect = lazy(() => import("./pages/react/hooks-deep/UseEffect"));
const UseContext = lazy(() => import("./pages/react/hooks-deep/UseContext"));
const UseReducer = lazy(() => import("./pages/react/hooks-deep/UseReducer"));
const MemoCallback = lazy(() => import("./pages/react/hooks-deep/MemoCallback"));
const CustomHooks = lazy(() => import("./pages/react/hooks-deep/CustomHooks"));
const React19Hooks = lazy(() => import("./pages/react/react19/React19Hooks"));
const React19Features = lazy(() => import("./pages/react/react19/React19Features"));
const React19Upgrade = lazy(() => import("./pages/react/react19/React19Upgrade"));
const PlainCss = lazy(() => import("./pages/react/css-basics/PlainCss"));
const CssInJs = lazy(() => import("./pages/react/css-basics/CssInJs"));
const StyledComponents = lazy(() => import("./pages/react/css-basics/StyledComponents"));
const EmotionPage = lazy(() => import("./pages/react/css-basics/EmotionPage"));
const CssPatterns = lazy(() => import("./pages/react/css-basics/CssPatterns"));
const TailwindIntro = lazy(() => import("./pages/react/tailwind/Intro"));
const ResponsiveDark = lazy(() => import("./pages/react/tailwind/ResponsiveDark"));
const Shadcn = lazy(() => import("./pages/react/tailwind/Shadcn"));
const MuiIntro = lazy(() => import("./pages/react/mui/MuiIntro"));
const MuiComponents = lazy(() => import("./pages/react/mui/MuiComponents"));
const MuiCustomization = lazy(() => import("./pages/react/mui/MuiCustomization"));
const Api = lazy(() => import("./pages/react/practice-app/Api"));
const Routing = lazy(() => import("./pages/react/practice-app/Routing"));
const Portfolio = lazy(() => import("./pages/react/practice-app/Portfolio"));
const PortfolioSections = lazy(() => import("./pages/react/practice-app/PortfolioSections"));
const PortfolioFinish = lazy(() => import("./pages/react/practice-app/PortfolioFinish"));
const GraphQL = lazy(() => import("./pages/react/api-design/GraphQL"));
const OpenApiSwagger = lazy(() => import("./pages/react/api-design/OpenApiSwagger"));
const WhatIsNextjs = lazy(() => import("./pages/react/nextjs-basics/WhatIsNextjs"));
const ProjectSetup = lazy(() => import("./pages/react/nextjs-basics/ProjectSetup"));
const NextRouting = lazy(() => import("./pages/react/nextjs-basics/NextRouting"));
const ReactLayout = lazy(() => import("./pages/react/nextjs-basics/Layout"));
const Rsc = lazy(() => import("./pages/react/nextjs-server/Rsc"));
const ClientComponents = lazy(() => import("./pages/react/nextjs-server/ClientComponents"));
const DataFetching = lazy(() => import("./pages/react/nextjs-server/DataFetching"));
const LoadingError = lazy(() => import("./pages/react/nextjs-server/LoadingError"));
const RouteHandlers = lazy(() => import("./pages/react/nextjs-practice/RouteHandlers"));
const ServerActions = lazy(() => import("./pages/react/nextjs-practice/ServerActions"));
const Middleware = lazy(() => import("./pages/react/nextjs-practice/Middleware"));
const Optimization = lazy(() => import("./pages/react/nextjs-practice/Optimization"));
const Next15Features = lazy(() => import("./pages/react/nextjs-advanced/Next15Features"));
const Next16Features = lazy(() => import("./pages/react/nextjs-advanced/Next16Features"));
const Next15Ppr = lazy(() => import("./pages/react/nextjs-advanced/Next15Ppr"));
const TailwindMui = lazy(() => import("./pages/react/nextjs-css/TailwindMui"));
const CssModulesSc = lazy(() => import("./pages/react/nextjs-css/CssModulesSc"));
const Vercel = lazy(() => import("./pages/react/deploy/Vercel"));
const Summary = lazy(() => import("./pages/react/deploy/Summary"));
const SbIntro = lazy(() => import("./pages/react/storybook/SbIntro"));
const SbSetup = lazy(() => import("./pages/react/storybook/SbSetup"));
const SbStructure = lazy(() => import("./pages/react/storybook/SbStructure"));
const SbCss = lazy(() => import("./pages/react/storybook/SbCss"));
const SbFigma = lazy(() => import("./pages/react/storybook/SbFigma"));
const SbAdvanced = lazy(() => import("./pages/react/storybook/SbAdvanced"));
const ArchOverview = lazy(() => import("./pages/react/architecture/ArchOverview"));
const DesignSystem = lazy(() => import("./pages/react/architecture/DesignSystem"));
const Maintenance = lazy(() => import("./pages/react/architecture/Maintenance"));
const Flexbox = lazy(() => import("./pages/react/css-layout/Flexbox"));
const CssGrid = lazy(() => import("./pages/react/css-layout/CssGrid"));
const DialogPatterns = lazy(() => import("./pages/react/ui-patterns/DialogPatterns"));
const SnackbarPatterns = lazy(() => import("./pages/react/ui-patterns/SnackbarPatterns"));
const FormGroup = lazy(() => import("./pages/react/ui-patterns/FormGroup"));
const SemanticAria = lazy(() => import("./pages/react/accessibility/SemanticAria"));
const TableDesign = lazy(() => import("./pages/react/accessibility/TableDesign"));
const FormA11y = lazy(() => import("./pages/react/accessibility/FormA11y"));
const WebEthics = lazy(() => import("./pages/react/web-quality/WebEthics"));
const WhyDarkMode = lazy(() => import("./pages/react/design-tokens/WhyDarkMode"));
const TokensPractice = lazy(() => import("./pages/react/design-tokens/TokensPractice"));
const DarkModeImpl = lazy(() => import("./pages/react/design-tokens/DarkModeImpl"));
const ComponentDriven = lazy(() => import("./pages/react/cdd-flow/ComponentDriven"));
const DesignCodeSync = lazy(() => import("./pages/react/cdd-flow/DesignCodeSync"));
const DesignQA = lazy(() => import("./pages/react/cdd-flow/DesignQA"));
const TestingOverview = lazy(() => import("./pages/react/testing/Overview"));
const VitestUnit = lazy(() => import("./pages/react/testing/VitestUnit"));
const RtlComponents = lazy(() => import("./pages/react/testing/RtlComponents"));
const PlaywrightE2E = lazy(() => import("./pages/react/testing/PlaywrightE2E"));
const SnapshotVisual = lazy(() => import("./pages/react/testing/SnapshotVisual"));

// ── Git マニュアル (27ページ) ──
const GitHome = lazy(() => import("./pages/git/Home"));
const GitPrerequisites = lazy(() => import("./pages/git/environment/Prerequisites"));
const GitCursor = lazy(() => import("./pages/git/environment/Cursor"));
const GitInstall = lazy(() => import("./pages/git/environment/Git"));
const GitNodejs = lazy(() => import("./pages/git/environment/Nodejs"));
const GitAccount = lazy(() => import("./pages/git/github/Account"));
const GitSetup = lazy(() => import("./pages/git/github/Setup"));
const GitFirstRepo = lazy(() => import("./pages/git/github/FirstRepo"));
const GitMarkdown = lazy(() => import("./pages/git/github/Markdown"));
const GitPromptEng = lazy(() => import("./pages/git/markdown-prompt/PromptEngineering"));
const GitCommit = lazy(() => import("./pages/git/workflow/Commit"));
const GitPushPull = lazy(() => import("./pages/git/workflow/PushPull"));
const GitHistory = lazy(() => import("./pages/git/workflow/History"));
const GitBranch = lazy(() => import("./pages/git/workflow/Branch"));
const GitReactSetup = lazy(() => import("./pages/git/react/Setup"));
const GitReactModify = lazy(() => import("./pages/git/react/Modify"));
const GitWSL2 = lazy(() => import("./pages/git/advanced/WSL2"));
const GitWSL2SSH = lazy(() => import("./pages/git/advanced/WSL2SSH"));
const GitGitHubCLI = lazy(() => import("./pages/git/advanced/GitHubCLI"));
const GitLinuxBasics = lazy(() => import("./pages/git/advanced/LinuxBasics"));
const GitVSCode = lazy(() => import("./pages/git/advanced/VSCode"));
const GitIntegration = lazy(() => import("./pages/git/advanced/Integration"));
const GitAIOverview = lazy(() => import("./pages/git/ai-agent/Overview"));
const GitClaudeSetup = lazy(() => import("./pages/git/ai-agent/ClaudeCodeSetup"));
const GitClaudeBasics = lazy(() => import("./pages/git/ai-agent/ClaudeCodeBasics"));
const GitCursorCline = lazy(() => import("./pages/git/ai-agent/CursorCline"));
const GitSubTools = lazy(() => import("./pages/git/ai-agent/SubTools"));
const GitActionsIntro = lazy(() => import("./pages/git/github-actions/Intro"));
const GitActionsWorkflowBasics = lazy(() => import("./pages/git/github-actions/WorkflowBasics"));
const GitActionsTriggersJobs = lazy(() => import("./pages/git/github-actions/TriggersJobs"));
const GitActionsCiPractice = lazy(() => import("./pages/git/github-actions/CiPractice"));
const GitActionsSecretsPermissions = lazy(() => import("./pages/git/github-actions/SecretsPermissions"));
const GitActionsSecretsCd = lazy(() => import("./pages/git/github-actions/SecretsCd"));
const GitActionsReuseTroubleshoot = lazy(() => import("./pages/git/github-actions/ReuseTroubleshoot"));
const GitActionsReference = lazy(() => import("./pages/git/github-actions/Reference"));
const GitFlowWhy = lazy(() => import("./pages/git/flow-automation/Why"));
const GitFlowTemplates = lazy(() => import("./pages/git/flow-automation/Templates"));
const GitFlowAutoTestRefactor = lazy(() => import("./pages/git/flow-automation/AutoTestRefactor"));
const GitFlowLabels = lazy(() => import("./pages/git/flow-automation/Labels"));
const GitFlowAssignment = lazy(() => import("./pages/git/flow-automation/Assignment"));
const GitFlowProjects = lazy(() => import("./pages/git/flow-automation/Projects"));
const GitFlowNotifications = lazy(() => import("./pages/git/flow-automation/Notifications"));
const GitFlowMergeGovernance = lazy(() => import("./pages/git/flow-automation/MergeGovernance"));

// ── Three.js マニュアル (23ページ) ──
const ThreejsHome = lazy(() => import("./pages/threejs/Home"));
const ThreejsScene = lazy(() => import("./pages/threejs/basics/scene"));
const ThreejsCamera = lazy(() => import("./pages/threejs/basics/camera"));
const ThreejsRenderer = lazy(() => import("./pages/threejs/basics/renderer"));
const ThreejsGeometry = lazy(() => import("./pages/threejs/basics/geometry"));
const ThreejsMaterial = lazy(() => import("./pages/threejs/basics/material"));
const ThreejsLight = lazy(() => import("./pages/threejs/basics/light"));
const ThreejsAnimation = lazy(() => import("./pages/threejs/basics/animation"));
const ThreejsTextures = lazy(() => import("./pages/threejs/applied/textures"));
const ThreejsModelLoading = lazy(() => import("./pages/threejs/applied/model-loading"));
const ThreejsInteraction = lazy(() => import("./pages/threejs/applied/interaction"));
const ThreejsResponsive = lazy(() => import("./pages/threejs/applied/responsive"));
const ThreejsOrbitControls = lazy(() => import("./pages/threejs/applied/orbit-controls"));
const ThreejsPostProcessing = lazy(() => import("./pages/threejs/applied/post-processing"));
const ThreejsR3fBasics = lazy(() => import("./pages/threejs/practical/r3f-basics"));
const ThreejsR3fDrei = lazy(() => import("./pages/threejs/practical/r3f-drei"));
const ThreejsPortfolioScene = lazy(() => import("./pages/threejs/practical/portfolio-scene"));
const ThreejsGameOverview = lazy(() => import("./pages/threejs/game-dev/overview"));
const ThreejsAircraft = lazy(() => import("./pages/threejs/game-dev/aircraft"));
const ThreejsTerrain = lazy(() => import("./pages/threejs/game-dev/terrain"));
const ThreejsPhysics = lazy(() => import("./pages/threejs/game-dev/physics"));
const ThreejsGameCamera = lazy(() => import("./pages/threejs/game-dev/camera"));
const ThreejsHudGameloop = lazy(() => import("./pages/threejs/game-dev/hud-gameloop"));
const ThreejsDatavizOverview = lazy(() => import("./pages/threejs/dataviz/overview"));
const ThreejsDatavizGridTerrain = lazy(() => import("./pages/threejs/dataviz/grid-terrain"));
const ThreejsDatavizColorMapping = lazy(() => import("./pages/threejs/dataviz/color-mapping"));
const ThreejsDatavizShading = lazy(() => import("./pages/threejs/dataviz/shading"));
const ThreejsDatavizGlslBasics = lazy(() => import("./pages/threejs/dataviz/glsl-basics"));
const ThreejsDatavizUnderwater = lazy(() => import("./pages/threejs/dataviz/underwater"));
const ThreejsDatavizParticles = lazy(() => import("./pages/threejs/dataviz/particles"));
const ThreejsDatavizPicking = lazy(() => import("./pages/threejs/dataviz/picking"));
const ThreejsDatavizReact = lazy(() => import("./pages/threejs/dataviz/react"));
const ThreejsDatavizPerformance = lazy(() => import("./pages/threejs/dataviz/performance"));
const ThreejsDatavizWorkflow = lazy(() => import("./pages/threejs/dataviz/workflow"));
const ThreejsOceanGerstner = lazy(() => import("./pages/threejs/ocean/gerstner"));
const ThreejsOceanNormals = lazy(() => import("./pages/threejs/ocean/normals"));
const ThreejsOceanColor = lazy(() => import("./pages/threejs/ocean/color"));
const ThreejsOceanFinish = lazy(() => import("./pages/threejs/ocean/finish"));
const ThreejsOceanSky = lazy(() => import("./pages/threejs/ocean/sky"));
const ThreejsOceanFft = lazy(() => import("./pages/threejs/ocean/fft"));
const ThreejsOceanSurface = lazy(() => import("./pages/threejs/ocean/surface"));
const ThreejsOceanHdr = lazy(() => import("./pages/threejs/ocean/hdr"));
const ThreejsOceanVoyage = lazy(() => import("./pages/threejs/ocean/voyage"));
const ThreejsModelingLighthouse = lazy(() => import("./pages/threejs/modeling/lighthouse"));
const ThreejsModelingCrane = lazy(() => import("./pages/threejs/modeling/crane"));

// ── Claude Code マニュアル (40ページ) ──
// ClaudeCodeHome は /claude-code が CmWelcome (step 1) に統合されたため削除
const CmWelcome = lazy(() => import("./pages/claude-code/getting-started/Welcome"));
const CmWhyClaudeCode = lazy(() => import("./pages/claude-code/getting-started/WhyClaudeCode"));
const CmClaudeCodeIntro = lazy(() => import("./pages/claude-code/claude-intro/ClaudeCodeIntro"));
const CmInstallSetup = lazy(() => import("./pages/claude-code/claude-intro/InstallSetup"));
const CmSlashCommands = lazy(() => import("./pages/claude-code/claude-intro/SlashCommands"));
const CmExplorePlanCodeCommit = lazy(() => import("./pages/claude-code/claude-core/ExplorePlanCodeCommit"));
const CmContextMgmt = lazy(() => import("./pages/claude-code/claude-core/ContextManagement"));
// 学び方マニュアル
const LearnWelcome = lazy(() => import("./pages/learning/Welcome"));
const LearnFirstEncounter = lazy(() => import("./pages/learning/approach/FirstEncounter"));
const LearnPrinciplesFirst = lazy(() => import("./pages/learning/approach/PrinciplesFirst"));
const LearnKnowingYouKnow = lazy(() => import("./pages/learning/approach/KnowingYouKnow"));
const LearnPrimarySources = lazy(() => import("./pages/learning/sources/PrimarySources"));
const LearnOfficialCatchup = lazy(() => import("./pages/learning/sources/OfficialCatchup"));
const LearnSearchTechnique = lazy(() => import("./pages/learning/sources/SearchTechnique"));
const LearnHowToAsk = lazy(() => import("./pages/learning/with-ai/HowToAsk"));
const LearnWhereAiFails = lazy(() => import("./pages/learning/with-ai/WhereAiFails"));
const LearnWhenStuck = lazy(() => import("./pages/learning/habits/WhenStuck"));

const CmProjectRules = lazy(() => import("./pages/claude-code/claude-core/ProjectRules"));
const CmPermissionModes = lazy(() => import("./pages/claude-code/claude-core/PermissionModes"));
const CmSecurity = lazy(() => import("./pages/claude-code/claude-core/SecurityPermissions"));
const CmTokenOpt = lazy(() => import("./pages/claude-code/claude-core/TokenOptimization"));
const CmExtThinking = lazy(() => import("./pages/claude-code/claude-core/ExtendedThinking"));
const CmMCPSetup = lazy(() => import("./pages/claude-code/mcp/MCPSetup"));
const CmMCPPractical = lazy(() => import("./pages/claude-code/mcp/MCPPractical"));
const CmSubagents = lazy(() => import("./pages/claude-code/agent-extensions/Subagents"));
const CmCustomSkills = lazy(() => import("./pages/claude-code/agent-extensions/CustomSkills"));
const CmSkillsDeepDive = lazy(() => import("./pages/claude-code/agent-extensions/SkillsDeepDive"));
const CmAntigravityCli = lazy(() => import("./pages/claude-code/ai-coding-agents/AntigravityCli"));
const CmOpenAiCodex = lazy(() => import("./pages/claude-code/ai-coding-agents/OpenAiCodex"));
const CmGithubCopilot = lazy(() => import("./pages/claude-code/ai-coding-agents/GithubCopilot"));
const CmAmazonQDeveloper = lazy(() => import("./pages/claude-code/ai-coding-agents/AmazonQDeveloper"));
const CmChoosingTools = lazy(() => import("./pages/claude-code/ai-coding-agents/ChoosingTools"));
const CmContextEngineering = lazy(() => import("./pages/claude-code/claude-core/ContextEngineering"));
const CmHarnessEngineering = lazy(() => import("./pages/claude-code/best-practices/HarnessEngineering"));
const CmFileMap = lazy(() => import("./pages/claude-code/multi-ai-architecture/FileMap"));
const CmAgentDocs = lazy(() => import("./pages/claude-code/multi-ai-architecture/AgentDocs"));
const CmDesignMd = lazy(() => import("./pages/claude-code/multi-ai-architecture/DesignMd"));
const CmTroubleshooting = lazy(() => import("./pages/claude-code/reference/Troubleshooting"));
const CmClaudeCheatsheet = lazy(() => import("./pages/claude-code/reference/ClaudeCheatsheet"));
const CmEffectiveWorkflows = lazy(() => import("./pages/claude-code/best-practices/EffectiveWorkflows"));
const CmVerificationAndTrust = lazy(() => import("./pages/claude-code/best-practices/VerificationAndTrust"));
const CmBrowserVerification = lazy(() => import("./pages/claude-code/best-practices/BrowserVerification"));
const CmSpecDrivenDev = lazy(() => import("./pages/claude-code/best-practices/SpecDrivenDev"));
const CmTestingDebugging = lazy(() => import("./pages/claude-code/best-practices/TestingDebugging"));
const CmHooksGuide = lazy(() => import("./pages/claude-code/hooks-advanced/HooksGuide"));
const CmHooksRecipes = lazy(() => import("./pages/claude-code/hooks-advanced/HooksRecipes"));
const CmGitHubActions = lazy(() => import("./pages/claude-code/cicd-headless/GitHubActions"));
const CmHeadlessMode = lazy(() => import("./pages/claude-code/cicd-headless/HeadlessMode"));
const CmIdeIntegration = lazy(() => import("./pages/claude-code/ide-agent-teams/IdeIntegration"));
const CmAgentOrch = lazy(() => import("./pages/claude-code/ide-agent-teams/AgentOrchestration"));
const CmPluginsEco = lazy(() => import("./pages/claude-code/ide-agent-teams/PluginsEcosystem"));
const CmMultiAI = lazy(() => import("./pages/claude-code/multi-ai-architecture/MultiAICoexistence"));
const CmThreeCliFlow = lazy(() => import("./pages/claude-code/multi-ai-architecture/ThreeCliFlow"));
const CmThreeCliReviewScript = lazy(() => import("./pages/claude-code/multi-ai-architecture/ThreeCliReviewScript"));
const CmSingleSource = lazy(() => import("./pages/claude-code/multi-ai-architecture/SingleSourceOfTruth"));

// ── AI / Python / 機械学習マニュアル (10ページ) ──
const AiMlHome = lazy(() => import("./pages/ai-ml/Home"));
const AiLandscape = lazy(() => import("./pages/ai-ml/ai-overview/Landscape"));
const AiMlConcepts = lazy(() => import("./pages/ai-ml/ai-overview/MlConcepts"));
const AiPythonSetup = lazy(() => import("./pages/ai-ml/python-ml/PythonSetup"));
const AiPythonBasics = lazy(() => import("./pages/ai-ml/python-ml/PythonBasics"));
const AiDataLibraries = lazy(() => import("./pages/ai-ml/python-ml/DataLibraries"));
const AiPythonPractice = lazy(() => import("./pages/ai-ml/python-ml/PythonPractice"));
const AiSupervised = lazy(() => import("./pages/ai-ml/ml-fundamentals/Supervised"));
const AiDeepLearning = lazy(() => import("./pages/ai-ml/ml-fundamentals/DeepLearning"));
const AiLlmBasics = lazy(() => import("./pages/ai-ml/lmops/LlmBasics"));
const AiLmopsWorkflow = lazy(() => import("./pages/ai-ml/lmops/LmopsWorkflow"));
const AiJevOverview = lazy(() => import("./pages/ai-ml/jev/JevOverview"));
const AiJevAccount = lazy(() => import("./pages/ai-ml/jev/JevAccount"));
const AiJevSetup = lazy(() => import("./pages/ai-ml/jev/JevSetup"));
const AiJevPrimitives = lazy(() => import("./pages/ai-ml/jev/JevPrimitives"));
const AiJevStateDesign = lazy(() => import("./pages/ai-ml/jev/JevStateDesign"));
const AiJevAppIdeas = lazy(() => import("./pages/ai-ml/jev/JevAppIdeas"));
const AiJevTriageApp = lazy(() => import("./pages/ai-ml/jev/JevTriageApp"));
const AiJevChartPickerApp = lazy(() => import("./pages/ai-ml/jev/JevChartPickerApp"));
const AiJevDashboardApp = lazy(() => import("./pages/ai-ml/jev/JevDashboardApp"));
const AiJevDesignSearchApp = lazy(() => import("./pages/ai-ml/jev/JevDesignSearchApp"));
const AiJevFlightApp = lazy(() => import("./pages/ai-ml/jev/JevFlightApp"));
const AiJevAdvanced = lazy(() => import("./pages/ai-ml/jev/JevAdvanced"));
const AiJevAdoption = lazy(() => import("./pages/ai-ml/jev/JevAdoption"));
const AiJevDeploy = lazy(() => import("./pages/ai-ml/jev/JevDeploy"));

// ── UX デザインマニュアル (15ページ) ──
const UxHome = lazy(() => import("./pages/ux-design/Home"));
const UxWhatIsUx = lazy(() => import("./pages/ux-design/ux-foundations/WhatIsUx"));
const UxDesignProcess = lazy(() => import("./pages/ux-design/ux-foundations/DesignProcess"));
const UxDesignThinking = lazy(() => import("./pages/ux-design/ux-foundations/DesignThinking"));
const UxUserResearch = lazy(() => import("./pages/ux-design/research/UserResearch"));
const UxPersonaJourney = lazy(() => import("./pages/ux-design/research/PersonaJourney"));
const UxIA = lazy(() => import("./pages/ux-design/ia-wireframe/InformationArchitecture"));
const UxWireframe = lazy(() => import("./pages/ux-design/ia-wireframe/Wireframe"));
const UxVisualDesign = lazy(() => import("./pages/ux-design/ui-design/VisualDesign"));
const UxDesignSystem = lazy(() => import("./pages/ux-design/ui-design/DesignSystem"));
const UxFigmaPrototype = lazy(() => import("./pages/ux-design/prototyping/FigmaPrototype"));
const UxDesignTokensForDesigners = lazy(() => import("./pages/ux-design/for-designers/DesignTokensForDesigners"));
const UxComponentThinking = lazy(() => import("./pages/ux-design/for-designers/ComponentThinking"));
const UxAiCollaborationWithTokens = lazy(() => import("./pages/ux-design/for-designers/AiCollaborationWithTokens"));
const UxUsabilityTesting = lazy(() => import("./pages/ux-design/evaluation/UsabilityTesting"));

// ── API 設計マニュアル (24ページ) ──
const ApiHome = lazy(() => import("./pages/api/Home"));
const ApiQuickstart = lazy(() => import("./pages/api/Quickstart"));
const ApiWhatIs = lazy(() => import("./pages/api/basics/WhatIsApi"));
const ApiHttp = lazy(() => import("./pages/api/basics/Http"));
const ApiRest = lazy(() => import("./pages/api/basics/Rest"));
const ApiResources = lazy(() => import("./pages/api/basics/Resources"));
const ApiErDiagram = lazy(() => import("./pages/api/data-modeling/ErDiagram"));
const ApiNormalization = lazy(() => import("./pages/api/data-modeling/Normalization"));
const ApiDesignFlow = lazy(() => import("./pages/api/data-modeling/DesignFlow"));
const ApiWorkedExample = lazy(() => import("./pages/api/data-modeling/WorkedExample"));

// ── Vue / Nuxt マニュアル (22ページ) ──
const VueHome = lazy(() => import("./pages/vue/Home"));
const VueSetup = lazy(() => import("./pages/vue/basics/Setup"));
const VueTemplateSyntax = lazy(() => import("./pages/vue/basics/TemplateSyntax"));
const VueReactivity = lazy(() => import("./pages/vue/basics/Reactivity"));
const VueComponents = lazy(() => import("./pages/vue/basics/Components"));
const VuePropsEmits = lazy(() => import("./pages/vue/basics/PropsEmits"));
const VueScriptSetup = lazy(() => import("./pages/vue/composition/ScriptSetup"));
const VueComputedWatch = lazy(() => import("./pages/vue/composition/ComputedWatch"));
const VueLifecycle = lazy(() => import("./pages/vue/composition/Lifecycle"));
const VueComposables = lazy(() => import("./pages/vue/composition/Composables"));
const VueProvideInject = lazy(() => import("./pages/vue/composition/ProvideInject"));
const VueRouter = lazy(() => import("./pages/vue/state-routing/Router"));
const VuePinia = lazy(() => import("./pages/vue/state-routing/Pinia"));
const VueSfcStyling = lazy(() => import("./pages/vue/styling/SfcStyling"));
const VueWhatIsNuxt = lazy(() => import("./pages/vue/nuxt-basics/WhatIsNuxt"));
const VueRoutingLayouts = lazy(() => import("./pages/vue/nuxt-basics/RoutingLayouts"));
const VueDataFetching = lazy(() => import("./pages/vue/nuxt-basics/DataFetching"));
const VueServerApi = lazy(() => import("./pages/vue/nuxt-server/ServerApi"));
const VueRenderingModes = lazy(() => import("./pages/vue/nuxt-server/RenderingModes"));
const VueMiddlewarePlugins = lazy(() => import("./pages/vue/nuxt-server/MiddlewarePlugins"));
const VueDeploy = lazy(() => import("./pages/vue/nuxt-server/Deploy"));
const VueLatestFeatures = lazy(() => import("./pages/vue/advanced/LatestFeatures"));
const P5Home = lazy(() => import("./pages/p5js/Home"));
const P5FirstSketch = lazy(() => import("./pages/p5js/basics/FirstSketch"));
const P5ShapesColor = lazy(() => import("./pages/p5js/basics/ShapesColor"));
const P5MotionInteraction = lazy(() => import("./pages/p5js/basics/MotionInteraction"));
const P5LoopsPatterns = lazy(() => import("./pages/p5js/basics/LoopsPatterns"));
const P5Transform = lazy(() => import("./pages/p5js/basics/Transform"));
const P5FunctionsEasing = lazy(() => import("./pages/p5js/math/FunctionsEasing"));
const P5Trigonometry = lazy(() => import("./pages/p5js/math/Trigonometry"));
const P5VectorsForces = lazy(() => import("./pages/p5js/math/VectorsForces"));
const P5Randomness = lazy(() => import("./pages/p5js/random/Randomness"));
const P5Noise = lazy(() => import("./pages/p5js/random/Noise"));
const P5Particles = lazy(() => import("./pages/p5js/random/Particles"));
const P5ImagePixels = lazy(() => import("./pages/p5js/media/ImagePixels"));
const P5Typography = lazy(() => import("./pages/p5js/media/Typography"));
const P5Camera = lazy(() => import("./pages/p5js/media/Camera"));
const P5Sound = lazy(() => import("./pages/p5js/media/Sound"));
const P5Fractals = lazy(() => import("./pages/p5js/systems/Fractals"));
const P5LsystemAutomata = lazy(() => import("./pages/p5js/systems/LsystemAutomata"));
const P5Composition = lazy(() => import("./pages/p5js/systems/Composition"));
const P5WebglBasics = lazy(() => import("./pages/p5js/three-d/WebglBasics"));
const P5Shaders = lazy(() => import("./pages/p5js/three-d/Shaders"));
const P5GameLoop = lazy(() => import("./pages/p5js/game/GameLoop"));
const P5GamePolish = lazy(() => import("./pages/p5js/game/GamePolish"));
const P5FallingBodies = lazy(() => import("./pages/p5js/lab/FallingBodies"));
const P5Fluids = lazy(() => import("./pages/p5js/lab/Fluids"));
const P5Seismic = lazy(() => import("./pages/p5js/lab/Seismic"));
const P5Acoustics = lazy(() => import("./pages/p5js/lab/Acoustics"));
const P5Export = lazy(() => import("./pages/p5js/publish/Export"));
const P5Share = lazy(() => import("./pages/p5js/publish/Share"));
const GoHome = lazy(() => import("./pages/go/Home"));
const GoSetup = lazy(() => import("./pages/go/basics/Setup"));
const GoSyntax = lazy(() => import("./pages/go/basics/Syntax"));
const GoFunctions = lazy(() => import("./pages/go/basics/Functions"));
const GoCollections = lazy(() => import("./pages/go/basics/Collections"));
const GoStructsMethods = lazy(() => import("./pages/go/types/StructsMethods"));
const GoInterfaces = lazy(() => import("./pages/go/types/Interfaces"));
const GoGenerics = lazy(() => import("./pages/go/types/Generics"));
const GoErrors = lazy(() => import("./pages/go/types/Errors"));
const GoFetch = lazy(() => import("./pages/go/concurrency/Fetch"));
const GoGoroutinesChannels = lazy(() => import("./pages/go/concurrency/GoroutinesChannels"));
const GoContextSync = lazy(() => import("./pages/go/concurrency/ContextSync"));
const GoModulesTooling = lazy(() => import("./pages/go/practice/ModulesTooling"));
const GoTesting = lazy(() => import("./pages/go/practice/Testing"));
const GoHttpServer = lazy(() => import("./pages/go/practice/HttpServer"));
const GoNotify = lazy(() => import("./pages/go/practice/Notify"));
const GoDiscover = lazy(() => import("./pages/go/practice/Discover"));
const RustHome = lazy(() => import("./pages/rust/Home"));
const RustMove = lazy(() => import("./pages/rust/ownership/Move"));
const RustBorrow = lazy(() => import("./pages/rust/ownership/Borrow"));
const RustSetup = lazy(() => import("./pages/rust/model/Setup"));
const RustSplit = lazy(() => import("./pages/rust/model/Split"));
const RustStruct = lazy(() => import("./pages/rust/model/Struct"));
const RustOption = lazy(() => import("./pages/rust/errors/Option"));
const RustResult = lazy(() => import("./pages/rust/errors/Result"));
const RustFile = lazy(() => import("./pages/rust/errors/File"));
const RustTotals = lazy(() => import("./pages/rust/summary/Totals"));
const RustRecurring = lazy(() => import("./pages/rust/summary/Recurring"));
const RustTests = lazy(() => import("./pages/rust/summary/Tests"));
const RustWasm = lazy(() => import("./pages/rust/web/Wasm"));
const RustWebPage = lazy(() => import("./pages/rust/web/Page"));
const RustPublish = lazy(() => import("./pages/rust/web/Publish"));
const RustRaises = lazy(() => import("./pages/rust/web/Raises"));
const LaravelRustHome = lazy(() => import("./pages/laravel-rust/Home"));
const LaravelRustHelloWorld = lazy(() => import("./pages/laravel-rust/build/HelloWorld"));
const LaravelRustCustomers = lazy(() => import("./pages/laravel-rust/build/Customers"));
const SecurityHome = lazy(() => import("./pages/security/Home"));
const SecurityOverview = lazy(() => import("./pages/security/intro/Overview"));
const SecurityLawEthics = lazy(() => import("./pages/security/intro/LawEthics"));
const SecurityHttpSession = lazy(() => import("./pages/security/basics/HttpSession"));
const SecurityOriginSite = lazy(() => import("./pages/security/basics/OriginSite"));
const SecuritySqlInjection = lazy(() => import("./pages/security/injection/SqlInjection"));
const SecurityXss = lazy(() => import("./pages/security/injection/Xss"));
const SecurityOsCommand = lazy(() => import("./pages/security/injection/OsCommand"));
const SecurityIdor = lazy(() => import("./pages/security/access/Idor"));
const SecurityPathTraversal = lazy(() => import("./pages/security/access/PathTraversal"));
const SecurityCsrf = lazy(() => import("./pages/security/access/Csrf"));
const SecuritySsrf = lazy(() => import("./pages/security/access/Ssrf"));
const SecuritySession = lazy(() => import("./pages/security/auth/Session"));
const SecurityJwt = lazy(() => import("./pages/security/auth/Jwt"));
const SecurityPasswords = lazy(() => import("./pages/security/auth/Passwords"));
const SecuritySupplyChain = lazy(() => import("./pages/security/ops/SupplyChain"));
const SecurityAiAgents = lazy(() => import("./pages/security/ops/AiAgents"));
const SecurityLoggingErrors = lazy(() => import("./pages/security/ops/LoggingErrors"));
const SecurityLifecycle = lazy(() => import("./pages/security/ops/Lifecycle"));

// === バックエンド / インフラ / DevOps マニュアル ===
const InfraHome = lazy(() => import("./pages/infra/Home"));
const InfraLandscape = lazy(() => import("./pages/infra/foundations/Landscape"));
const InfraComputeModels = lazy(() => import("./pages/infra/foundations/ComputeModels"));
const InfraChoosing = lazy(() => import("./pages/infra/foundations/Choosing"));
const InfraVercel = lazy(() => import("./pages/infra/hosting/Vercel"));
const InfraNetlify = lazy(() => import("./pages/infra/hosting/Netlify"));
const InfraCloudflarePages = lazy(() => import("./pages/infra/hosting/CloudflarePages"));
const InfraHostingComparison = lazy(() => import("./pages/infra/hosting/Comparison"));
const InfraCdnBasics = lazy(() => import("./pages/infra/edge/CdnBasics"));
const InfraCloudflare = lazy(() => import("./pages/infra/edge/Cloudflare"));
const InfraEdgeFunctions = lazy(() => import("./pages/infra/edge/EdgeFunctions"));
const InfraWhatIsBaas = lazy(() => import("./pages/infra/baas/WhatIsBaas"));
const InfraSupabase = lazy(() => import("./pages/infra/baas/Supabase"));
const InfraFirebase = lazy(() => import("./pages/infra/baas/Firebase"));
const InfraBaasComparison = lazy(() => import("./pages/infra/baas/Comparison"));
const InfraRelational = lazy(() => import("./pages/infra/database/Relational"));
const InfraServerlessDb = lazy(() => import("./pages/infra/database/ServerlessDb"));
const InfraOrm = lazy(() => import("./pages/infra/database/Orm"));
const InfraBeyondRelational = lazy(() => import("./pages/infra/database/BeyondRelational"));
const InfraWhatIsBff = lazy(() => import("./pages/infra/bff/WhatIsBff"));
const InfraAuth = lazy(() => import("./pages/infra/bff/Auth"));
const InfraApiGateway = lazy(() => import("./pages/infra/bff/ApiGateway"));
const InfraCicd = lazy(() => import("./pages/infra/devops/Cicd"));
const InfraIac = lazy(() => import("./pages/infra/devops/Iac"));
const InfraContainers = lazy(() => import("./pages/infra/devops/Containers"));
const InfraMonitoring = lazy(() => import("./pages/infra/observability/Monitoring"));
const InfraSre = lazy(() => import("./pages/infra/observability/Sre"));
const InfraAwsOverview = lazy(() => import("./pages/infra/aws/Overview"));
const InfraAwsIam = lazy(() => import("./pages/infra/aws/IamAccount"));
const InfraAwsNetwork = lazy(() => import("./pages/infra/aws/NetworkVpc"));
const InfraAwsCompute = lazy(() => import("./pages/infra/aws/Compute"));
const InfraAwsStorage = lazy(() => import("./pages/infra/aws/StorageCdn"));
const InfraAwsDatabase = lazy(() => import("./pages/infra/aws/Database"));
const InfraAwsCostOps = lazy(() => import("./pages/infra/aws/CostOps"));

// === 開発フロー / チーム / DesignOps マニュアル ===
const FlowHome = lazy(() => import("./pages/devflow/Home"));
const FlowWhatIsAgile = lazy(() => import("./pages/devflow/agile/WhatIsAgile"));
const FlowScrum = lazy(() => import("./pages/devflow/agile/Scrum"));
const FlowSprint = lazy(() => import("./pages/devflow/agile/Sprint"));
const FlowKanban = lazy(() => import("./pages/devflow/agile/Kanban"));
const FlowBacklog = lazy(() => import("./pages/devflow/pm/Backlog"));
const FlowEstimation = lazy(() => import("./pages/devflow/pm/Estimation"));
const FlowRoadmap = lazy(() => import("./pages/devflow/pm/Roadmap"));
const FlowCulture = lazy(() => import("./pages/devflow/devops/Culture"));
const FlowDora = lazy(() => import("./pages/devflow/devops/Dora"));
const FlowBranching = lazy(() => import("./pages/devflow/devops/Branching"));
const FlowWhyReview = lazy(() => import("./pages/devflow/review/WhyReview"));
const FlowPullRequest = lazy(() => import("./pages/devflow/review/PullRequest"));
const FlowPerspectives = lazy(() => import("./pages/devflow/review/Perspectives"));
const FlowReviewCulture = lazy(() => import("./pages/devflow/review/Culture"));
const FlowWhatIsDesignOps = lazy(() => import("./pages/devflow/designops/WhatIsDesignOps"));
const FlowDesignReview = lazy(() => import("./pages/devflow/designops/DesignReview"));
const FlowHandoff = lazy(() => import("./pages/devflow/designops/Handoff"));
const FlowDocumentation = lazy(() => import("./pages/devflow/team/Documentation"));
const FlowRetrospective = lazy(() => import("./pages/devflow/team/Retrospective"));
const FlowIncident = lazy(() => import("./pages/devflow/team/Incident"));
const ApiHttpMethods = lazy(() => import("./pages/api/rest-design/HttpMethods"));
const ApiStatusCodes = lazy(() => import("./pages/api/rest-design/StatusCodes"));
const ApiReqRes = lazy(() => import("./pages/api/rest-design/RequestResponse"));
const ApiPagination = lazy(() => import("./pages/api/rest-design/Pagination"));
const ApiErrors = lazy(() => import("./pages/api/rest-design/ErrorHandling"));
const ApiCaching = lazy(() => import("./pages/api/rest-design/Caching"));
const ApiIdempotency = lazy(() => import("./pages/api/rest-design/Idempotency"));
const ApiRateLimiting = lazy(() => import("./pages/api/build/RateLimiting"));
const ApiWebhooks = lazy(() => import("./pages/api/build/Webhooks"));
const ApiObservability = lazy(() => import("./pages/api/quality/Observability"));
const ApiDebugTools = lazy(() => import("./pages/api/quality/DebuggingTools"));
const ApiBackendFrontend = lazy(() => import("./pages/api/collaboration/BackendFrontend"));
const ApiDesignAndApi = lazy(() => import("./pages/api/collaboration/DesignAndApi"));
const ApiPracticeReact = lazy(() => import("./pages/api/practice/ReactApi"));
const ApiPracticeNext = lazy(() => import("./pages/api/practice/NextApi"));
const ApiPracticeVue = lazy(() => import("./pages/api/practice/VueApi"));
const ApiPracticeNuxt = lazy(() => import("./pages/api/practice/NuxtApi"));
const ApiWhatIsOpenApi = lazy(() => import("./pages/api/openapi/WhatIsOpenApi"));
const ApiDocStructure = lazy(() => import("./pages/api/openapi/DocumentStructure"));
const ApiSchemaComponents = lazy(() => import("./pages/api/openapi/SchemaComponents"));
const ApiSwaggerUi = lazy(() => import("./pages/api/openapi/SwaggerUi"));
const ApiSchemaFirst = lazy(() => import("./pages/api/openapi/SchemaFirst"));
const ApiMockServer = lazy(() => import("./pages/api/build/MockServer"));
const ApiValidation = lazy(() => import("./pages/api/build/Validation"));
const ApiAuth = lazy(() => import("./pages/api/build/Auth"));
const ApiVersioning = lazy(() => import("./pages/api/build/Versioning"));
const ApiContractTesting = lazy(() => import("./pages/api/quality/ContractTesting"));
const ApiLinting = lazy(() => import("./pages/api/quality/Linting"));
const ApiSecurity = lazy(() => import("./pages/api/quality/Security"));
const ApiBeyondRest = lazy(() => import("./pages/api/advanced/BeyondRest"));
const ApiSummary = lazy(() => import("./pages/api/advanced/Summary"));

function Loading() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

/** Suspenseの中に置く。遅延読み込みのページが表示されてから、見出しにidを付けて#の場所へ送るため */
function HeadingAnchors() {
  useAutoHeadingIds();
  return null;
}

function MainContent({ children }: { children: ReactNode }) {
  const { layoutMode } = useLayout();
  useManualTheme();
  useSeo();
  useRecordLastPage();
  return (
    // ワイドモードではサイドバーが引っ込むので、その分の左マージンも外す
    <main className={`flex-1 min-w-0 ${layoutMode === 'wide' ? 'layout-wide' : 'md:ml-64'}`}>
      <Suspense fallback={<Loading />}>
        {children}
        <HeadingAnchors />
      </Suspense>
    </main>
  );
}

function App() {
  return (
    <ThemeProvider>
      <PlatformProvider>
        <OSProvider>
          <LayoutProvider>
          <div className="flex min-h-screen bg-background text-foreground font-sans">
            <Navigation />
            <KeyboardNav />
            <MainContent>
              <Switch>
                {/* ランディング */}
                <Route path="/" component={Landing} />
                <Route path="/announcements" component={Announcements} />
                <Route path="/policy/chat-quota" component={PolicyChatQuota} />
                <Route path="/policy/privacy" component={PolicyPrivacy} />
                <Route path="/bug-report" component={BugReport} />
                {import.meta.env.DEV && <Route path="/dev/components" component={DevComponents} />}
                {import.meta.env.DEV && <Route path="/dev/test-results" component={DevTestResults} />}
                <Route path="/training" component={Training} />

                {/* === React マニュアル === */}
                <Route path="/react" component={ReactHome} />
                <Route path="/react/intro/setup" component={ReactSetup} />
                <Route path="/react/react-basics/hello-react" component={HelloReact} />
                <Route path="/react/react-basics/jsx" component={Jsx} />
                <Route path="/react/react-basics/components" component={Components} />
                <Route path="/react/react-basics/props" component={Props} />
                <Route path="/react/react-basics/typescript" component={TypeScriptBasics} />
                <Route path="/react/state-events/use-state" component={UseState} />
                <Route path="/react/state-events/events" component={Events} />
                <Route path="/react/state-events/conditional-list" component={ConditionalList} />
                <Route path="/react/state-events/forms" component={Forms} />
                <Route path="/react/hooks-deep/use-effect" component={UseEffect} />
                <Route path="/react/hooks-deep/use-context" component={UseContext} />
                <Route path="/react/hooks-deep/use-reducer" component={UseReducer} />
                <Route path="/react/hooks-deep/memo-callback" component={MemoCallback} />
                <Route path="/react/hooks-deep/custom-hooks" component={CustomHooks} />
                <Route path="/react/react19/hooks" component={React19Hooks} />
                <Route path="/react/react19/features" component={React19Features} />
                <Route path="/react/react19/upgrade" component={React19Upgrade} />
                <Route path="/react/css-basics/plain-css" component={PlainCss} />
                <Route path="/react/css-basics/css-in-js" component={CssInJs} />
                <Route path="/react/css-basics/styled-components" component={StyledComponents} />
                <Route path="/react/css-basics/emotion" component={EmotionPage} />
                <Route path="/react/css-basics/css-patterns" component={CssPatterns} />
                <Route path="/react/tailwind/intro" component={TailwindIntro} />
                <Route path="/react/tailwind/responsive-dark" component={ResponsiveDark} />
                <Route path="/react/tailwind/shadcn" component={Shadcn} />
                <Route path="/react/mui/intro" component={MuiIntro} />
                <Route path="/react/mui/components" component={MuiComponents} />
                <Route path="/react/mui/customization" component={MuiCustomization} />
                <Route path="/react/practice-app/api" component={Api} />
                <Route path="/react/practice-app/routing" component={Routing} />
                <Route path="/react/practice-app/portfolio" component={Portfolio} />
                <Route path="/react/practice-app/portfolio-sections" component={PortfolioSections} />
                <Route path="/react/practice-app/portfolio-finish" component={PortfolioFinish} />
                <Route path="/react/api-design/graphql" component={GraphQL} />
                <Route path="/react/api-design/openapi-swagger" component={OpenApiSwagger} />
                <Route path="/react/nextjs-basics/what-is-nextjs" component={WhatIsNextjs} />
                <Route path="/react/nextjs-basics/project-setup" component={ProjectSetup} />
                <Route path="/react/nextjs-basics/routing" component={NextRouting} />
                <Route path="/react/nextjs-basics/layout" component={ReactLayout} />
                <Route path="/react/nextjs-server/rsc" component={Rsc} />
                <Route path="/react/nextjs-server/client" component={ClientComponents} />
                <Route path="/react/nextjs-server/data-fetching" component={DataFetching} />
                <Route path="/react/nextjs-server/loading-error" component={LoadingError} />
                <Route path="/react/nextjs-practice/route-handlers" component={RouteHandlers} />
                <Route path="/react/nextjs-practice/server-actions" component={ServerActions} />
                <Route path="/react/nextjs-practice/middleware" component={Middleware} />
                <Route path="/react/nextjs-practice/optimization" component={Optimization} />
                <Route path="/react/nextjs-advanced/next15-features" component={Next15Features} />
                <Route path="/react/nextjs-advanced/next16-features" component={Next16Features} />
                <Route path="/react/nextjs-advanced/next15-ppr" component={Next15Ppr} />
                <Route path="/react/nextjs-css/tailwind-mui" component={TailwindMui} />
                <Route path="/react/nextjs-css/css-modules-sc" component={CssModulesSc} />
                <Route path="/react/deploy/vercel" component={Vercel} />
                <Route path="/react/deploy/summary" component={Summary} />
                <Route path="/react/storybook/intro" component={SbIntro} />
                <Route path="/react/storybook/setup" component={SbSetup} />
                <Route path="/react/storybook/structure" component={SbStructure} />
                <Route path="/react/storybook/css" component={SbCss} />
                <Route path="/react/storybook/figma" component={SbFigma} />
                <Route path="/react/storybook/advanced" component={SbAdvanced} />
                <Route path="/react/architecture/overview" component={ArchOverview} />
                <Route path="/react/architecture/design-system" component={DesignSystem} />
                <Route path="/react/architecture/maintenance" component={Maintenance} />
                <Route path="/react/css-layout/flexbox" component={Flexbox} />
                <Route path="/react/css-layout/grid" component={CssGrid} />
                <Route path="/react/ui-patterns/dialog" component={DialogPatterns} />
                <Route path="/react/ui-patterns/snackbar" component={SnackbarPatterns} />
                <Route path="/react/ui-patterns/form-group" component={FormGroup} />
                <Route path="/react/accessibility/semantic-aria" component={SemanticAria} />
                <Route path="/react/accessibility/table-design" component={TableDesign} />
                <Route path="/react/accessibility/form-a11y" component={FormA11y} />
                <Route path="/react/web-quality/ethics" component={WebEthics} />
                <Route path="/react/design-tokens/why-dark-mode" component={WhyDarkMode} />
                <Route path="/react/design-tokens/tokens-practice" component={TokensPractice} />
                <Route path="/react/design-tokens/dark-mode-impl" component={DarkModeImpl} />
                <Route path="/react/cdd-flow/component-driven" component={ComponentDriven} />
                <Route path="/react/cdd-flow/design-code-sync" component={DesignCodeSync} />
                <Route path="/react/cdd-flow/design-qa" component={DesignQA} />
                <Route path="/react/testing/overview" component={TestingOverview} />
                <Route path="/react/testing/vitest-unit" component={VitestUnit} />
                <Route path="/react/testing/rtl-components" component={RtlComponents} />
                <Route path="/react/testing/playwright-e2e" component={PlaywrightE2E} />
                <Route path="/react/testing/snapshot-visual" component={SnapshotVisual} />

                {/* === Git マニュアル === */}
                <Route path="/git" component={GitHome} />
                <Route path="/git/environment/prerequisites" component={GitPrerequisites} />
                <Route path="/git/environment/cursor" component={GitCursor} />
                <Route path="/git/environment/git" component={GitInstall} />
                <Route path="/git/environment/nodejs" component={GitNodejs} />
                <Route path="/git/github/account" component={GitAccount} />
                <Route path="/git/github/setup" component={GitSetup} />
                <Route path="/git/github/first-repo" component={GitFirstRepo} />
                <Route path="/git/github/markdown" component={GitMarkdown} />
                <Route path="/git/markdown-prompt/prompt-engineering" component={GitPromptEng} />
                <Route path="/git/workflow/commit" component={GitCommit} />
                <Route path="/git/workflow/push-pull" component={GitPushPull} />
                <Route path="/git/workflow/history" component={GitHistory} />
                <Route path="/git/workflow/branch" component={GitBranch} />
                <Route path="/git/react/setup" component={GitReactSetup} />
                <Route path="/git/react/modify" component={GitReactModify} />
                <Route path="/git/advanced/wsl2" component={GitWSL2} />
                <Route path="/git/advanced/wsl2-ssh" component={GitWSL2SSH} />
                <Route path="/git/advanced/github-cli" component={GitGitHubCLI} />
                <Route path="/git/advanced/linux-basics" component={GitLinuxBasics} />
                <Route path="/git/advanced/vscode" component={GitVSCode} />
                <Route path="/git/advanced/integration" component={GitIntegration} />
                <Route path="/git/ai-agent/overview" component={GitAIOverview} />
                <Route path="/git/ai-agent/claude-code-setup" component={GitClaudeSetup} />
                <Route path="/git/ai-agent/claude-code-basics" component={GitClaudeBasics} />
                <Route path="/git/ai-agent/cursor-cline" component={GitCursorCline} />
                <Route path="/git/ai-agent/sub-tools" component={GitSubTools} />
                <Route path="/git/github-actions/intro" component={GitActionsIntro} />
                <Route path="/git/github-actions/workflow-basics" component={GitActionsWorkflowBasics} />
                <Route path="/git/github-actions/triggers-jobs" component={GitActionsTriggersJobs} />
                <Route path="/git/github-actions/ci-practice" component={GitActionsCiPractice} />
                <Route path="/git/github-actions/secrets-permissions" component={GitActionsSecretsPermissions} />
                <Route path="/git/github-actions/secrets-cd" component={GitActionsSecretsCd} />
                <Route path="/git/github-actions/reuse-troubleshoot" component={GitActionsReuseTroubleshoot} />
                <Route path="/git/github-actions/reference" component={GitActionsReference} />
                <Route path="/git/flow-automation/why" component={GitFlowWhy} />
                <Route path="/git/flow-automation/templates" component={GitFlowTemplates} />
                <Route path="/git/flow-automation/auto-test-refactor" component={GitFlowAutoTestRefactor} />
                <Route path="/git/flow-automation/labels" component={GitFlowLabels} />
                <Route path="/git/flow-automation/assignment" component={GitFlowAssignment} />
                <Route path="/git/flow-automation/projects" component={GitFlowProjects} />
                <Route path="/git/flow-automation/notifications" component={GitFlowNotifications} />
                <Route path="/git/flow-automation/merge-governance" component={GitFlowMergeGovernance} />

                {/* === Three.js マニュアル === */}
                <Route path="/threejs" component={ThreejsHome} />
                <Route path="/threejs/basics/scene" component={ThreejsScene} />
                <Route path="/threejs/basics/camera" component={ThreejsCamera} />
                <Route path="/threejs/basics/renderer" component={ThreejsRenderer} />
                <Route path="/threejs/basics/geometry" component={ThreejsGeometry} />
                <Route path="/threejs/basics/material" component={ThreejsMaterial} />
                <Route path="/threejs/basics/light" component={ThreejsLight} />
                <Route path="/threejs/basics/animation" component={ThreejsAnimation} />
                <Route path="/threejs/applied/textures" component={ThreejsTextures} />
                <Route path="/threejs/applied/model-loading" component={ThreejsModelLoading} />
                <Route path="/threejs/applied/interaction" component={ThreejsInteraction} />
                <Route path="/threejs/applied/responsive" component={ThreejsResponsive} />
                <Route path="/threejs/applied/orbit-controls" component={ThreejsOrbitControls} />
                <Route path="/threejs/applied/post-processing" component={ThreejsPostProcessing} />
                <Route path="/threejs/practical/r3f-basics" component={ThreejsR3fBasics} />
                <Route path="/threejs/practical/r3f-drei" component={ThreejsR3fDrei} />
                <Route path="/threejs/practical/portfolio-scene" component={ThreejsPortfolioScene} />
                <Route path="/threejs/game-dev/overview" component={ThreejsGameOverview} />
                <Route path="/threejs/game-dev/aircraft" component={ThreejsAircraft} />
                <Route path="/threejs/game-dev/terrain" component={ThreejsTerrain} />
                <Route path="/threejs/game-dev/physics" component={ThreejsPhysics} />
                <Route path="/threejs/game-dev/camera" component={ThreejsGameCamera} />
                <Route path="/threejs/game-dev/hud-gameloop" component={ThreejsHudGameloop} />
                <Route path="/threejs/dataviz/overview" component={ThreejsDatavizOverview} />
                <Route path="/threejs/dataviz/grid-terrain" component={ThreejsDatavizGridTerrain} />
                <Route path="/threejs/dataviz/color-mapping" component={ThreejsDatavizColorMapping} />
                <Route path="/threejs/dataviz/shading" component={ThreejsDatavizShading} />
                <Route path="/threejs/dataviz/glsl-basics" component={ThreejsDatavizGlslBasics} />
                <Route path="/threejs/dataviz/underwater" component={ThreejsDatavizUnderwater} />
                <Route path="/threejs/dataviz/particles" component={ThreejsDatavizParticles} />
                <Route path="/threejs/dataviz/picking" component={ThreejsDatavizPicking} />
                <Route path="/threejs/dataviz/react" component={ThreejsDatavizReact} />
                <Route path="/threejs/dataviz/performance" component={ThreejsDatavizPerformance} />
                <Route path="/threejs/dataviz/workflow" component={ThreejsDatavizWorkflow} />
                <Route path="/threejs/ocean/gerstner" component={ThreejsOceanGerstner} />
                <Route path="/threejs/ocean/normals" component={ThreejsOceanNormals} />
                <Route path="/threejs/ocean/color" component={ThreejsOceanColor} />
                <Route path="/threejs/ocean/finish" component={ThreejsOceanFinish} />
                <Route path="/threejs/ocean/sky" component={ThreejsOceanSky} />
                <Route path="/threejs/ocean/fft" component={ThreejsOceanFft} />
                <Route path="/threejs/ocean/surface" component={ThreejsOceanSurface} />
                <Route path="/threejs/ocean/hdr" component={ThreejsOceanHdr} />
                <Route path="/threejs/ocean/voyage" component={ThreejsOceanVoyage} />
                <Route path="/threejs/modeling/lighthouse" component={ThreejsModelingLighthouse} />
                <Route path="/threejs/modeling/crane" component={ThreejsModelingCrane} />

                {/* === Claude Code マニュアル === */}
                {/* 学び方マニュアル */}
                <Route path="/learning" component={LearnWelcome} />
                <Route path="/learning/approach/first-encounter" component={LearnFirstEncounter} />
                <Route path="/learning/approach/principles-first" component={LearnPrinciplesFirst} />
                <Route path="/learning/approach/knowing-you-know" component={LearnKnowingYouKnow} />
                <Route path="/learning/sources/primary-sources" component={LearnPrimarySources} />
                <Route path="/learning/sources/official-catchup" component={LearnOfficialCatchup} />
                <Route path="/learning/sources/search-technique" component={LearnSearchTechnique} />
                <Route path="/learning/with-ai/how-to-ask" component={LearnHowToAsk} />
                <Route path="/learning/with-ai/where-ai-fails" component={LearnWhereAiFails} />
                <Route path="/learning/habits/when-stuck" component={LearnWhenStuck} />
                <Route path="/claude-code" component={CmWelcome} />
                <Route path="/claude-code/getting-started/why-claude-code" component={CmWhyClaudeCode} />
                <Route path="/claude-code/claude-intro/claude-code-intro" component={CmClaudeCodeIntro} />
                <Route path="/claude-code/claude-intro/install-setup" component={CmInstallSetup} />
                <Route path="/claude-code/claude-intro/slash-commands" component={CmSlashCommands} />
                <Route path="/claude-code/claude-core/explore-plan-code-commit" component={CmExplorePlanCodeCommit} />
                <Route path="/claude-code/claude-core/context-management" component={CmContextMgmt} />
                <Route path="/claude-code/claude-core/project-rules" component={CmProjectRules} />
                <Route path="/claude-code/claude-core/permission-modes" component={CmPermissionModes} />
                <Route path="/claude-code/claude-core/security-permissions" component={CmSecurity} />
                <Route path="/claude-code/claude-core/token-optimization" component={CmTokenOpt} />
                <Route path="/claude-code/claude-core/extended-thinking" component={CmExtThinking} />
                <Route path="/claude-code/mcp/mcp-setup" component={CmMCPSetup} />
                <Route path="/claude-code/mcp/mcp-practical" component={CmMCPPractical} />
                <Route path="/claude-code/agent-extensions/subagents" component={CmSubagents} />
                <Route path="/claude-code/agent-extensions/custom-skills" component={CmCustomSkills} />
                <Route path="/claude-code/agent-extensions/skills-deep-dive" component={CmSkillsDeepDive} />
                <Route path="/claude-code/ai-coding-agents/antigravity-cli" component={CmAntigravityCli} />
                {/* Gemini CLIのページはAntigravity CLIのページへ改めた。公開済みのURLなので転送を残す */}
                <Route path="/claude-code/ai-coding-agents/gemini-cli">
                  <Redirect to="/claude-code/ai-coding-agents/antigravity-cli" replace />
                </Route>
                <Route path="/claude-code/ai-coding-agents/openai-codex" component={CmOpenAiCodex} />
                <Route path="/claude-code/ai-coding-agents/github-copilot" component={CmGithubCopilot} />
                <Route path="/claude-code/ai-coding-agents/amazon-q-developer" component={CmAmazonQDeveloper} />
                <Route path="/claude-code/ai-coding-agents/choosing-tools" component={CmChoosingTools} />
                {/* 旧 tmux 系ルートの互換リダイレクト（削除済みページのブックマーク対策）。
                    ブックマークされている形は旧プレフィックスなので /claude-mux/ のまま残す。
                    下の総当たりリダイレクトより先に置いて、消えたページを入口へ戻す。 */}
                <Route path="/claude-mux/tmux-intro/*">
                  <Redirect to="/claude-code" replace />
                </Route>
                <Route path="/claude-mux/tmux-setup/*">
                  <Redirect to="/claude-code" replace />
                </Route>
                <Route path="/claude-mux/tmux-basics/*">
                  <Redirect to="/claude-code" replace />
                </Route>
                <Route path="/claude-mux/tmux-customize/*">
                  <Redirect to="/claude-code" replace />
                </Route>
                <Route path="/claude-mux/integration/*">
                  <Redirect to="/claude-code" replace />
                </Route>
                <Route path="/claude-mux/reference/session-management">
                  <Redirect to="/claude-code" replace />
                </Route>
                {/* /claude-mux/… を /claude-code/… へ。mux は tmux の名残で、tmux の章を
                    外した時点で意味を失っていた。外部リンクと
                    ブックマークを壊さないため、この転送は恒久的に残す。 */}
                <Route path="/claude-mux/*">
                  {(params) => (
                    // Redirectはマウント時に1度だけ転送する。転送先がさらに転送するとき
                    // （/claude-mux/cmux/...）に作り直されるよう、keyで別の要素にする
                    <Redirect
                      key="claude-mux"
                      to={`/claude-code${params["*"] ? `/${params["*"]}` : ""}`}
                      replace
                    />
                  )}
                </Route>
                <Route path="/claude-mux">
                  <Redirect to="/claude-code" replace />
                </Route>
                <Route path="/claude-code/reference/tmux-cheatsheet">
                  <Redirect to="/claude-code/reference/claude-cheatsheet" replace />
                </Route>
                <Route path="/claude-code/claude-core/context-engineering" component={CmContextEngineering} />
                <Route path="/claude-code/best-practices/harness-engineering" component={CmHarnessEngineering} />
                <Route path="/claude-code/multi-ai/file-map" component={CmFileMap} />
                <Route path="/claude-code/multi-ai/agent-docs" component={CmAgentDocs} />
                <Route path="/claude-code/multi-ai/design-md" component={CmDesignMd} />
                {/* cmuxの章は外した。公開済みのURLなので、内容が最も近いページへ転送する。
                    転送先はstorage-migration.tsのPATH_RENAMESと揃える。 */}
                <Route path="/claude-code/cmux/cmux-intro">
                  <Redirect to="/claude-code/multi-ai/multi-ai-coexistence" replace />
                </Route>
                <Route path="/claude-code/cmux/cmux-setup">
                  <Redirect to="/claude-code/multi-ai/multi-ai-coexistence" replace />
                </Route>
                <Route path="/claude-code/cmux/agent-teams">
                  <Redirect to="/claude-code/ide-agent-teams/agent-orchestration" replace />
                </Route>
                <Route path="/claude-code/cmux/browser-api">
                  <Redirect to="/claude-code/best-practices/browser-verification" replace />
                </Route>
                <Route path="/claude-code/cmux/worktrees">
                  <Redirect to="/claude-code/ide-agent-teams/agent-orchestration" replace />
                </Route>
                <Route path="/claude-code/reference/troubleshooting" component={CmTroubleshooting} />
                <Route path="/claude-code/reference/claude-cheatsheet" component={CmClaudeCheatsheet} />
                <Route path="/claude-code/best-practices/effective-workflows" component={CmEffectiveWorkflows} />
                <Route path="/claude-code/best-practices/verification-and-trust" component={CmVerificationAndTrust} />
                <Route path="/claude-code/best-practices/browser-verification" component={CmBrowserVerification} />
                <Route path="/claude-code/best-practices/spec-driven-dev" component={CmSpecDrivenDev} />
                <Route path="/claude-code/best-practices/testing-debugging" component={CmTestingDebugging} />
                <Route path="/claude-code/hooks-advanced/hooks-guide" component={CmHooksGuide} />
                <Route path="/claude-code/hooks-advanced/hooks-recipes" component={CmHooksRecipes} />
                <Route path="/claude-code/ci-cd/github-actions" component={CmGitHubActions} />
                <Route path="/claude-code/ci-cd/headless-mode" component={CmHeadlessMode} />
                <Route path="/claude-code/ide-agent-teams/ide-integration" component={CmIdeIntegration} />
                <Route path="/claude-code/ide-agent-teams/agent-orchestration" component={CmAgentOrch} />
                <Route path="/claude-code/ide-agent-teams/plugins-ecosystem" component={CmPluginsEco} />
                <Route path="/claude-code/multi-ai/multi-ai-coexistence" component={CmMultiAI} />
                <Route path="/claude-code/multi-ai/three-cli-flow" component={CmThreeCliFlow} />
                <Route path="/claude-code/multi-ai/three-cli-review-script" component={CmThreeCliReviewScript} />
                <Route path="/claude-code/multi-ai/single-source-of-truth" component={CmSingleSource} />

                {/* === AI / Python / 機械学習マニュアル === */}
                <Route path="/ai-ml" component={AiMlHome} />
                <Route path="/ai-ml/ai-overview/landscape" component={AiLandscape} />
                <Route path="/ai-ml/ai-overview/ml-concepts" component={AiMlConcepts} />
                <Route path="/ai-ml/python-ml/python-setup" component={AiPythonSetup} />
                <Route path="/ai-ml/python-ml/python-basics" component={AiPythonBasics} />
                <Route path="/ai-ml/python-ml/data-libraries" component={AiDataLibraries} />
                <Route path="/ai-ml/python-ml/python-practice" component={AiPythonPractice} />
                <Route path="/ai-ml/ml-fundamentals/supervised" component={AiSupervised} />
                <Route path="/ai-ml/ml-fundamentals/deep-learning" component={AiDeepLearning} />
                <Route path="/ai-ml/lmops/llm-basics" component={AiLlmBasics} />
                <Route path="/ai-ml/lmops/lmops-workflow" component={AiLmopsWorkflow} />
                <Route path="/ai-ml/jev/jev-overview" component={AiJevOverview} />
                <Route path="/ai-ml/jev/jev-account" component={AiJevAccount} />
                <Route path="/ai-ml/jev/jev-setup" component={AiJevSetup} />
                <Route path="/ai-ml/jev/jev-primitives" component={AiJevPrimitives} />
                <Route path="/ai-ml/jev/jev-state-design" component={AiJevStateDesign} />
                <Route path="/ai-ml/jev/jev-app-ideas" component={AiJevAppIdeas} />
                <Route path="/ai-ml/jev/jev-triage-app" component={AiJevTriageApp} />
                <Route path="/ai-ml/jev/jev-chart-picker-app" component={AiJevChartPickerApp} />
                <Route path="/ai-ml/jev/jev-dashboard-app" component={AiJevDashboardApp} />
                <Route path="/ai-ml/jev/jev-design-search-app" component={AiJevDesignSearchApp} />
                <Route path="/ai-ml/jev/jev-flight-app" component={AiJevFlightApp} />
                <Route path="/ai-ml/jev/jev-advanced" component={AiJevAdvanced} />
                <Route path="/ai-ml/jev/jev-adoption" component={AiJevAdoption} />
                <Route path="/ai-ml/jev/jev-deploy" component={AiJevDeploy} />

                {/* === UX デザインマニュアル === */}
                <Route path="/ux-design" component={UxHome} />
                <Route path="/ux-design/ux-foundations/what-is-ux" component={UxWhatIsUx} />
                <Route path="/ux-design/ux-foundations/design-process" component={UxDesignProcess} />
                <Route path="/ux-design/ux-foundations/design-thinking" component={UxDesignThinking} />
                <Route path="/ux-design/research/user-research" component={UxUserResearch} />
                <Route path="/ux-design/research/persona-journey" component={UxPersonaJourney} />
                <Route path="/ux-design/ia-wireframe/information-architecture" component={UxIA} />
                <Route path="/ux-design/ia-wireframe/wireframe" component={UxWireframe} />
                <Route path="/ux-design/ui-design/visual-design" component={UxVisualDesign} />
                <Route path="/ux-design/ui-design/design-system" component={UxDesignSystem} />
                <Route path="/ux-design/prototyping/figma-prototype" component={UxFigmaPrototype} />
                <Route path="/ux-design/for-designers/design-tokens-for-designers" component={UxDesignTokensForDesigners} />
                <Route path="/ux-design/for-designers/component-thinking" component={UxComponentThinking} />
                <Route path="/ux-design/for-designers/ai-collaboration-with-tokens" component={UxAiCollaborationWithTokens} />
                <Route path="/ux-design/evaluation/usability-testing" component={UxUsabilityTesting} />

                {/* === API 設計マニュアル === */}
                <Route path="/api" component={ApiHome} />
                <Route path="/api/quickstart" component={ApiQuickstart} />
                <Route path="/api/basics/what-is-api" component={ApiWhatIs} />
                <Route path="/api/basics/http" component={ApiHttp} />
                <Route path="/api/basics/rest" component={ApiRest} />
                <Route path="/api/basics/resources" component={ApiResources} />
                <Route path="/api/data-modeling/er-diagram" component={ApiErDiagram} />
                <Route path="/api/data-modeling/normalization" component={ApiNormalization} />
                <Route path="/api/data-modeling/design-flow" component={ApiDesignFlow} />
                <Route path="/api/data-modeling/worked-example" component={ApiWorkedExample} />
                <Route path="/api/rest-design/http-methods" component={ApiHttpMethods} />
                <Route path="/api/rest-design/status-codes" component={ApiStatusCodes} />
                <Route path="/api/rest-design/request-response" component={ApiReqRes} />
                <Route path="/api/rest-design/pagination" component={ApiPagination} />
                <Route path="/api/rest-design/error-handling" component={ApiErrors} />
                <Route path="/api/rest-design/caching" component={ApiCaching} />
                <Route path="/api/rest-design/idempotency" component={ApiIdempotency} />
                <Route path="/api/openapi/what-is-openapi" component={ApiWhatIsOpenApi} />
                <Route path="/api/openapi/document-structure" component={ApiDocStructure} />
                <Route path="/api/openapi/schema-components" component={ApiSchemaComponents} />
                <Route path="/api/openapi/swagger-ui" component={ApiSwaggerUi} />
                <Route path="/api/openapi/schema-first" component={ApiSchemaFirst} />
                <Route path="/api/build/mock-server" component={ApiMockServer} />
                <Route path="/api/build/validation" component={ApiValidation} />
                <Route path="/api/build/auth" component={ApiAuth} />
                <Route path="/api/build/rate-limiting" component={ApiRateLimiting} />
                <Route path="/api/build/webhooks" component={ApiWebhooks} />
                <Route path="/api/build/versioning" component={ApiVersioning} />
                <Route path="/api/quality/contract-testing" component={ApiContractTesting} />
                <Route path="/api/quality/linting" component={ApiLinting} />
                <Route path="/api/quality/security" component={ApiSecurity} />
                <Route path="/api/quality/observability" component={ApiObservability} />
                <Route path="/api/quality/debugging-tools" component={ApiDebugTools} />
                <Route path="/api/collaboration/backend-frontend" component={ApiBackendFrontend} />
                <Route path="/api/collaboration/design-and-api" component={ApiDesignAndApi} />
                <Route path="/api/practice/react" component={ApiPracticeReact} />
                <Route path="/api/practice/nextjs" component={ApiPracticeNext} />
                <Route path="/api/practice/vue" component={ApiPracticeVue} />
                <Route path="/api/practice/nuxt" component={ApiPracticeNuxt} />
                <Route path="/api/advanced/beyond-rest" component={ApiBeyondRest} />
                <Route path="/api/advanced/summary" component={ApiSummary} />

                {/* === Vue / Nuxt マニュアル === */}
                <Route path="/vue" component={VueHome} />
                <Route path="/vue/basics/setup" component={VueSetup} />
                <Route path="/vue/basics/template-syntax" component={VueTemplateSyntax} />
                <Route path="/vue/basics/reactivity" component={VueReactivity} />
                <Route path="/vue/basics/components" component={VueComponents} />
                <Route path="/vue/basics/props-emits" component={VuePropsEmits} />
                <Route path="/vue/composition/script-setup" component={VueScriptSetup} />
                <Route path="/vue/composition/computed-watch" component={VueComputedWatch} />
                <Route path="/vue/composition/lifecycle" component={VueLifecycle} />
                <Route path="/vue/composition/composables" component={VueComposables} />
                <Route path="/vue/composition/provide-inject" component={VueProvideInject} />
                <Route path="/vue/state-routing/router" component={VueRouter} />
                <Route path="/vue/state-routing/pinia" component={VuePinia} />
                <Route path="/vue/styling/sfc-styling" component={VueSfcStyling} />
                <Route path="/vue/nuxt-basics/what-is-nuxt" component={VueWhatIsNuxt} />
                <Route path="/vue/nuxt-basics/routing-layouts" component={VueRoutingLayouts} />
                <Route path="/vue/nuxt-basics/data-fetching" component={VueDataFetching} />
                <Route path="/vue/nuxt-server/server-api" component={VueServerApi} />
                <Route path="/vue/nuxt-server/rendering-modes" component={VueRenderingModes} />
                <Route path="/vue/nuxt-server/middleware-plugins" component={VueMiddlewarePlugins} />
                <Route path="/vue/nuxt-server/deploy" component={VueDeploy} />
                <Route path="/vue/advanced/latest-features" component={VueLatestFeatures} />
                <Route path="/p5js" component={P5Home} />
                <Route path="/p5js/basics/first-sketch" component={P5FirstSketch} />
                <Route path="/p5js/basics/shapes-color" component={P5ShapesColor} />
                <Route path="/p5js/basics/motion-interaction" component={P5MotionInteraction} />
                <Route path="/p5js/basics/loops-patterns" component={P5LoopsPatterns} />
                <Route path="/p5js/basics/transform" component={P5Transform} />
                <Route path="/p5js/math/functions-easing" component={P5FunctionsEasing} />
                <Route path="/p5js/math/trigonometry" component={P5Trigonometry} />
                <Route path="/p5js/math/vectors-forces" component={P5VectorsForces} />
                <Route path="/p5js/random/randomness" component={P5Randomness} />
                <Route path="/p5js/random/noise" component={P5Noise} />
                <Route path="/p5js/random/particles" component={P5Particles} />
                <Route path="/p5js/media/image-pixels" component={P5ImagePixels} />
                <Route path="/p5js/media/typography" component={P5Typography} />
                <Route path="/p5js/media/camera" component={P5Camera} />
                <Route path="/p5js/media/sound" component={P5Sound} />
                <Route path="/p5js/systems/fractals" component={P5Fractals} />
                <Route path="/p5js/systems/lsystem-automata" component={P5LsystemAutomata} />
                <Route path="/p5js/systems/composition" component={P5Composition} />
                <Route path="/p5js/three-d/webgl-basics" component={P5WebglBasics} />
                <Route path="/p5js/three-d/shaders" component={P5Shaders} />
                <Route path="/p5js/game/game-loop" component={P5GameLoop} />
                <Route path="/p5js/game/game-polish" component={P5GamePolish} />
                <Route path="/p5js/lab/falling-bodies" component={P5FallingBodies} />
                <Route path="/p5js/lab/fluids" component={P5Fluids} />
                <Route path="/p5js/lab/seismic" component={P5Seismic} />
                <Route path="/p5js/lab/acoustics" component={P5Acoustics} />
                <Route path="/p5js/publish/export" component={P5Export} />
                <Route path="/p5js/publish/share" component={P5Share} />
                <Route path="/go" component={GoHome} />
                <Route path="/go/basics/setup" component={GoSetup} />
                <Route path="/go/basics/syntax" component={GoSyntax} />
                <Route path="/go/basics/functions" component={GoFunctions} />
                <Route path="/go/basics/collections" component={GoCollections} />
                <Route path="/go/types/structs-methods" component={GoStructsMethods} />
                <Route path="/go/types/interfaces" component={GoInterfaces} />
                <Route path="/go/types/generics" component={GoGenerics} />
                <Route path="/go/types/errors" component={GoErrors} />
                <Route path="/go/concurrency/fetch" component={GoFetch} />
                <Route path="/go/concurrency/goroutines-channels" component={GoGoroutinesChannels} />
                <Route path="/go/concurrency/context-sync" component={GoContextSync} />
                <Route path="/go/practice/modules-tooling" component={GoModulesTooling} />
                <Route path="/go/practice/testing" component={GoTesting} />
                <Route path="/go/practice/http-server" component={GoHttpServer} />
                <Route path="/go/practice/notify" component={GoNotify} />
                <Route path="/go/practice/discover" component={GoDiscover} />
                <Route path="/rust" component={RustHome} />
                <Route path="/rust/ownership/move" component={RustMove} />
                <Route path="/rust/ownership/borrow" component={RustBorrow} />
                <Route path="/rust/model/setup" component={RustSetup} />
                <Route path="/rust/model/split" component={RustSplit} />
                <Route path="/rust/model/struct" component={RustStruct} />
                <Route path="/rust/errors/option" component={RustOption} />
                <Route path="/rust/errors/result" component={RustResult} />
                <Route path="/rust/errors/file" component={RustFile} />
                <Route path="/rust/summary/totals" component={RustTotals} />
                <Route path="/rust/summary/recurring" component={RustRecurring} />
                <Route path="/rust/summary/tests" component={RustTests} />
                <Route path="/rust/web/wasm" component={RustWasm} />
                <Route path="/rust/web/page" component={RustWebPage} />
                <Route path="/rust/web/publish" component={RustPublish} />
                <Route path="/rust/web/raises" component={RustRaises} />
                <Route path="/laravel-rust" component={LaravelRustHome} />
                <Route path="/laravel-rust/build/hello-world" component={LaravelRustHelloWorld} />
                <Route path="/laravel-rust/build/customers" component={LaravelRustCustomers} />
                <Route path="/security" component={SecurityHome} />
                <Route path="/security/intro/overview" component={SecurityOverview} />
                <Route path="/security/intro/law-ethics" component={SecurityLawEthics} />
                <Route path="/security/basics/http-session" component={SecurityHttpSession} />
                <Route path="/security/basics/origin-site" component={SecurityOriginSite} />
                <Route path="/security/injection/sql-injection" component={SecuritySqlInjection} />
                <Route path="/security/injection/xss" component={SecurityXss} />
                <Route path="/security/injection/os-command" component={SecurityOsCommand} />
                <Route path="/security/access/idor" component={SecurityIdor} />
                <Route path="/security/access/path-traversal" component={SecurityPathTraversal} />
                <Route path="/security/access/csrf" component={SecurityCsrf} />
                <Route path="/security/access/ssrf" component={SecuritySsrf} />
                <Route path="/security/auth/session" component={SecuritySession} />
                <Route path="/security/auth/jwt" component={SecurityJwt} />
                <Route path="/security/auth/passwords" component={SecurityPasswords} />
                <Route path="/security/ops/supply-chain" component={SecuritySupplyChain} />
                <Route path="/security/ops/ai-agents" component={SecurityAiAgents} />
                <Route path="/security/ops/logging-errors" component={SecurityLoggingErrors} />
                <Route path="/security/ops/lifecycle" component={SecurityLifecycle} />

                {/* === バックエンド / インフラ / DevOps マニュアル === */}
                <Route path="/infra" component={InfraHome} />
                <Route path="/infra/foundations/landscape" component={InfraLandscape} />
                <Route path="/infra/foundations/compute-models" component={InfraComputeModels} />
                <Route path="/infra/foundations/choosing" component={InfraChoosing} />
                <Route path="/infra/hosting/vercel" component={InfraVercel} />
                <Route path="/infra/hosting/netlify" component={InfraNetlify} />
                <Route path="/infra/hosting/cloudflare-pages" component={InfraCloudflarePages} />
                <Route path="/infra/hosting/comparison" component={InfraHostingComparison} />
                <Route path="/infra/edge/cdn-basics" component={InfraCdnBasics} />
                <Route path="/infra/edge/cloudflare" component={InfraCloudflare} />
                <Route path="/infra/edge/edge-functions" component={InfraEdgeFunctions} />
                <Route path="/infra/baas/what-is-baas" component={InfraWhatIsBaas} />
                <Route path="/infra/baas/supabase" component={InfraSupabase} />
                <Route path="/infra/baas/firebase" component={InfraFirebase} />
                <Route path="/infra/baas/comparison" component={InfraBaasComparison} />
                <Route path="/infra/database/relational" component={InfraRelational} />
                <Route path="/infra/database/serverless-db" component={InfraServerlessDb} />
                <Route path="/infra/database/orm" component={InfraOrm} />
                <Route path="/infra/database/beyond-relational" component={InfraBeyondRelational} />
                <Route path="/infra/bff/what-is-bff" component={InfraWhatIsBff} />
                <Route path="/infra/bff/auth" component={InfraAuth} />
                <Route path="/infra/bff/api-gateway" component={InfraApiGateway} />
                <Route path="/infra/devops/cicd" component={InfraCicd} />
                <Route path="/infra/devops/iac" component={InfraIac} />
                <Route path="/infra/devops/containers" component={InfraContainers} />
                <Route path="/infra/observability/monitoring" component={InfraMonitoring} />
                <Route path="/infra/observability/sre" component={InfraSre} />
                <Route path="/infra/aws/overview" component={InfraAwsOverview} />
                <Route path="/infra/aws/iam-account" component={InfraAwsIam} />
                <Route path="/infra/aws/network-vpc" component={InfraAwsNetwork} />
                <Route path="/infra/aws/compute" component={InfraAwsCompute} />
                <Route path="/infra/aws/storage-cdn" component={InfraAwsStorage} />
                <Route path="/infra/aws/database" component={InfraAwsDatabase} />
                <Route path="/infra/aws/cost-ops" component={InfraAwsCostOps} />

                {/* === 開発フロー / チーム / DesignOps マニュアル === */}
                <Route path="/devflow" component={FlowHome} />
                <Route path="/devflow/agile/what-is-agile" component={FlowWhatIsAgile} />
                <Route path="/devflow/agile/scrum" component={FlowScrum} />
                <Route path="/devflow/agile/sprint" component={FlowSprint} />
                <Route path="/devflow/agile/kanban" component={FlowKanban} />
                <Route path="/devflow/pm/backlog" component={FlowBacklog} />
                <Route path="/devflow/pm/estimation" component={FlowEstimation} />
                <Route path="/devflow/pm/roadmap" component={FlowRoadmap} />
                <Route path="/devflow/devops/culture" component={FlowCulture} />
                <Route path="/devflow/devops/dora" component={FlowDora} />
                <Route path="/devflow/devops/branching" component={FlowBranching} />
                <Route path="/devflow/review/why-review" component={FlowWhyReview} />
                <Route path="/devflow/review/pull-request" component={FlowPullRequest} />
                <Route path="/devflow/review/perspectives" component={FlowPerspectives} />
                <Route path="/devflow/review/culture" component={FlowReviewCulture} />
                <Route path="/devflow/designops/what-is-designops" component={FlowWhatIsDesignOps} />
                <Route path="/devflow/designops/design-review" component={FlowDesignReview} />
                <Route path="/devflow/designops/handoff" component={FlowHandoff} />
                <Route path="/devflow/team/documentation" component={FlowDocumentation} />
                <Route path="/devflow/team/retrospective" component={FlowRetrospective} />
                <Route path="/devflow/team/incident" component={FlowIncident} />

                {/* 404 */}
                <Route component={NotFound} />
              </Switch>
            </MainContent>
          </div>
          <HelpModal />
          <SettingsPopup />
          <ChatWidget />
          <AchievementToastContainer />
          {/* Vercel Web Analytics。本番ビルドだけに載せる。
              dev で描画すると debug スクリプトが読まれてコンソールが埋まり、
              NODE_ENV の検出に失敗した場合はローカルの閲覧まで計上されてしまう。
              route を渡さない = 自動計測を有効のままにする（SPA の遷移は
              Vercel 側のスクリプトが history を見て拾う）。
              Speed Insights は現在のプランで有効化できないため入れていない。 */}
          {import.meta.env.PROD && <Analytics />}
          </LayoutProvider>
        </OSProvider>
      </PlatformProvider>
    </ThemeProvider>
  );
}

export default App;
