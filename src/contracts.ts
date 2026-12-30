// @flivideo/core/contracts — the browser-safe entry (v0.7.2). Everything here reaches only zod: no node:* anywhere in
// its import graph (pinned by test/architecture.test.ts), so a renderer or any Vite browser bundle can import the
// schemas, refusal codes, the capability contract and the lifecycle shapes. The main entry re-exports all of it.

export {
  FliCoreError,
  InvalidFile,
  readFileResult,
  validFile,
  type ReadFileResult,
  type ValidFile,
} from './results.js';

export {
  KebabSlug,
  ProjectCode,
  ProjectFolder,
  parseProjectFolder,
  projectFolderName,
} from './project-folder.js';

export { Recording, RecordingTag, parseRecording, recordingFileName } from './recording.js';

export { Stamp, stampOf } from './stamp.js';

export { SELECTION_SETTING_DEFAULT, SelectionSetting } from './selection-shape.js';

// Browser-safe shapes for contracts that load in a browser (v0.56.0): the files' readers and writers stay on the node
// entry; these are the same schema objects it exports.
export {
  YouTubeChannel,
  YouTubePlaylist,
  YouTubeSyncRecord,
  YouTubeVideo,
} from './youtube-shape.js';
export { Resource } from './resource-shape.js';
export { BrandYouTubeSettings } from './brand-youtube-shape.js';

export {
  NOTES_FILE,
  NOTE_ENTITY,
  NOTE_REFUSALS,
  NOTE_EXCERPT_CONTEXT,
  NOTE_FULL_LIMIT,
  ChangeInput,
  ChangeSnapshot,
  NoteChannel,
  NoteExcerpt,
  NoteFilter,
  NoteForm,
  NoteInput,
  LifeState,
  NoteKind,
  NoteLinks,
  NoteProducer,
  NoteRecord,
  NoteRefusal,
  NoteScope,
  NoteState,
  NoteStatus,
  NoteTarget,
  NoteWhere,
  ResolveAskInput,
  SETTLE_FIELD,
  SettleInput,
  isSettleLine,
  matchesNote,
  noteChannelOf,
  noteRecordOf,
  noteStates,
  snapshotChange,
  type SnapshotOptions,
} from './note-record.js';

export {
  TELL_DELIVERY_FIELD,
  TELL_ENTITY,
  TELL_MAX_CHARS,
  TELL_META_KEY,
  TellDelivery,
  TellMessage,
  TellMoment,
  TellOpen,
  TellOutcome,
  TellPosition,
  TellSaid,
  TellTo,
  tellDeliveryChange,
  tellLine,
  tellNoteInput,
  type TellLineOptions,
  type TellNoteOptions,
} from './tell.js';

export {
  AppFile,
  AppName,
  AppSubject,
  IDENTITY_FILE,
  appFileName,
  parseAppFile,
} from './app-file.js';

export {
  CapabilityKind,
  CapabilityMeta,
  CapabilityDataFile,
  CapabilityEvent,
  CapabilityName,
  CallOption,
  KebabCapabilityName,
  aliasesOf,
  nonKebabNames,
  verbResolver,
  type DefineCapabilitiesOptions,
  ExpectedDuration,
  ON_WORD_MIN_WORDS,
  OnWord,
  OnWordStamp,
  PRINCIPAL_HEADER,
  PermissionState,
  PrincipalKind,
  PrincipalName,
  SideEffects,
  authorize,
  defineCapabilities,
  defineCapability,
  describeCapabilities,
  familyOf,
  isHumanOnly,
  onWordInput,
  onWordOf,
  onWordStamp,
  permissionOf,
  permissionSummary,
  principalFor,
  principalKind,
  requiredFields,
  type Authorization,
  type CapabilityContract,
  type HumanOnlyPolicy,
  type HumanOnlyWhen,
} from './capability.js';

export {
  CommandAccess,
  CommandInput,
  CommandUsage,
  DESCRIBE_SCHEMA,
  DescribeDocument,
  DescribedCommand,
  DescribedPart,
  PartFacts,
  UsageRecord,
  accessOf,
  commandOf,
  describeApp,
  exampleOf,
  typeOfSchema,
  type DescribeAppOptions,
  type DescribePartOptions,
} from './describe.js';

export {
  AppBusyDetails,
  BusyWork,
  CapabilityRefusal,
  FAILURE_CODE_RANGE,
  FailureCodeTable,
  ForbiddenDetails,
  JSONRPC_CODES,
  MissingDetails,
  Refusal,
  SUITE_FAILURE_CODES,
  SUITE_REFUSAL_DETAILS,
  assertAppendOnly,
  defineFailureCodes,
  failureCode,
  nextFailureCode,
  type SuiteFailureMode,
} from './failure-codes.js';

export {
  JsonRpcRequest,
  OpenRpcDocument,
  OpenRpcServer,
  X_RESULT_SHAPE,
  answerJsonRpc,
  resultValueSchema,
  openRpcText,
  toOpenRpc,
  type CallAnswer,
  type JsonRpcOptions,
  type OpenRpcOptions,
  recordRefused,
  tellRefused,
  type RefusedRequest,
} from './openrpc.js';

export { renderApiPage, type ApiPageOptions } from './api-page.js';

export {
  AppScriptOpen,
  LIFECYCLE_CAPABILITIES,
  LifecycleVerb,
  SystemQuitInput,
  SystemQuitOutput,
  SystemStatus,
  appScriptArgs,
} from './lifecycle.js';
export { BusyAnswer, readBusy, type BusyReading } from './busy-shape.js';

export {
  FORWARD_SPEEDS,
  MAX_SHUTTLE,
  ShuttleState,
  jkl,
  shuttle,
  shuttleLabel,
  speedWindow,
  type JklKey,
  type ShuttleAction,
  type SpeedWindow,
} from './transport.js';

export {
  HELP_SCREENS,
  HelpGroup,
  HelpRow,
  HelpScreen,
  HelpScreenId,
  searchHelp,
  speedTip,
  tip,
} from './help.js';

export { FILLER_LISTS, FillerLang, FillerUse, fillerBare, type FillerList } from './fillers.js';

/**
 * The zod this package is built with (v4). Declare capability inputs and outputs with it when the app itself is on
 * zod 3 (Teletubby, FliCut): a zod 3 schema is not a `z.ZodType` here, and a copy of zod 4 from elsewhere may not be.
 */
export { z } from 'zod';

export {
  GUIDE_REQUIRED,
  GUIDE_SCHEMA,
  GuideDoc,
  GuideDocAppliesTo,
  GuideDocLayer,
  GuideDocLevel,
  GuideDocType,
  guideDocSchema,
  GUIDE_DOC_TYPES,
  isGuideType,
  GUIDE_META_KEYS,
  GUIDE_TYPE_ALIASES,
  normaliseGuideType,
  isGuide,
  parseGuide,
  splitFrontmatter,
  type ParsedGuide,
  type ParseGuideOptions,
} from './guide-doc.js';

// Colour measure-and-fix (browser-safe).
export * from './colour/index.js';

// ── Events: every call recorded, ids only (v0.48.0). The pure half; the emitter is in the main entry. ──

export {
  OWNER_ANNOUNCE_SCHEMA,
  OwnerAnnounce,
  TOOL_EVENT_SCHEMA,
  ToolEvent,
  ToolEventIds,
  eventKind,
  headSchema,
  idsSchema,
  ownerAnnounceSchema,
  outcomeError,
  ownerId,
  publishEventSchema,
  seqAtSchema,
  wireEventSchema,
  wirePageSchema,
  type EventKind,
  type PublishEvent,
  type WireEvent,
  eventMode,
  eventRef,
  MAX_REFS,
  type EventMode,
  type EventRef,
} from './event-schema.js';

export {
  USUAL_ID_PARAMS,
  X_LOG_SAFE,
  looksSecret,
  markUsualIds,
  withUsualIds,
} from './log-safe.js';

export { X_LOG_REF, logRefMarks, logRefProblem } from './log-ref.js';

export {
  ON_BEHALF_HEADER,
  TRACE_HEADER,
  callHeaders,
  idsOfCaller,
  newTraceId,
  readCallIds,
  type WireHeaders,
  RUN_HEADER,
  sentCallIds,
} from './wire.js';

// ── The door standard (v0.51.0): who is calling, refusals before the seam, rpc.discover, long jobs. ──

export {
  ANONYMOUS_PRINCIPAL,
  decidePrincipal,
  type DecidePrincipalOptions,
  type PrincipalDecision,
  type PrincipalProof,
} from './principal.js';

export {
  doorRefusal,
  kebabFailureMode,
  type DoorRefusal,
  type DoorRefusalOptions,
} from './refusal.js';

export {
  DISCOVER_CAPABILITIES,
  DISCOVER_VERB,
  DiscoverOutput,
  discoverHandlers,
} from './discover.js';

export {
  LONG_JOB_ENDED,
  LONG_JOB_MAX_WAIT_MS,
  LongJob,
  LongJobCancelInput,
  LongJobCancelOutput,
  LongJobListInput,
  LongJobListOutput,
  LongJobRunId,
  LongJobStarted,
  LongJobState,
  LongJobStatusInput,
} from './long-job.js';

export {
  GAP_FILED,
  GAP_NOT_FILED,
  GAP_RECORD_SCHEMA,
  GAP_STOP,
  GapKind,
  GapRecord,
  fileGap,
  newGap,
  type GapInput,
  type GapSink,
} from './gap.js';
