# Schema mirror

> Generated from the code, not written about it. Do not hand-edit — every line below is anchored to a `file:line` and is re-derived on every run. `verify_mirror.py` fails when this page no longer matches its JSON. To record a gap the extractor cannot find, use `docs/schema-mirror.known-gaps.json`.

- **stack** `typescript` · **extractor** `extract_typescript.py`
- **commit** `510bbb2ebc0d` · **generated** 2026-11-30T14:59:42+00:00
- **scope** include `*.ts`, `*.tsx` · exclude `*.test.ts`, `*.test.tsx`, `*.spec.ts`, `*.spec.tsx`, `*.stories.tsx`, `*.config.ts`, `*/test/*`, `*/tests/*`, `*/__tests__/*`, `*/e2e/*`, `*/__mocks__/*`, `*/fixtures/*`, `*.d.ts`, `*/dist/*`, `*/build/*`, `*/out/*`
- **zod bound** in 55 file(s) by a direct import, 0 through a re-export, 0 by call shape only

| shapes | declared sets | derived sets | gaps | declared but not read | findings |
|---|---|---|---|---|---|
| 513 | 148 | 13 | 11 | 79 | 13 |

> **Read the gaps, the census and the never-read list before trusting the shape.** Derived sets have no declaring symbol and will drift silently. Gaps are things this mirror could not reach — they are not absences in the code.

## Index

Top-level entries by file, with the line each is declared on. Search the page for the name.

- `src/announce.ts` — `AnnounceOptions` :15
- `src/api-page.ts` — `ApiPageOptions` :16
- `src/app-file.ts` — `AppName` :15 · `AppSubject` :19 · `AppFile` :26
- `src/brand-folders.ts` — `BrandSettingsFolder` :19 · `BrandPackCandidate` :61
- `src/brand-settings.ts` — `TranscriptionChoice` :16 · `BrandPublishSettings` :30 · `BrandYouTubeSettings` :47 · `BrandStudioDefaults` :59 · `BrandResearchSettings` :75 · `BrandSettings` :83 · `WriteBrandSettingsResult` :118 · `UpdateBrandSettingsResult` :152 · `UpdateBrandSettingsOptions` :173
- `src/brands.ts` — `Brand` :9 · `RegistryEntry` :20 · `BrandsFile` :28 · `SkippedBrand` :32 · `BrandsRead` :35 · `ReadBrandsResult` :45 · `ReadBrandsOptions` :48 · `ResolveBrandRootOptions` :92
- `src/capability.ts` — `PrincipalKind` (set) :23 · `PrincipalName` :26 · `CapabilityKind` (set) :61 · `SideEffects` (set) :65 · `ExpectedDuration` (set) :73 · `CapabilityName` :77 · `HumanOnlyWhen` :85 · `PermissionState` (set) :103 · `OnWord` :117 · `OnWordStamp` :151 · `CapabilityDataFile` :185 · `CapabilityEvent` :192 · `CapabilityContract` :199 · `Authorization` :288 · `CapabilityMeta` :379
- `src/classify.ts` — `ProjectZone` (set) :11 · `ASSEMBLY_FOLDERS` (set) :72 · `LEGACY_FOLDERS` (set) :75 · `MOTION_MACHINERY` (set) :146 · `ProjectTier` (set) :160 · `OverlayRole` (set) :171 · `ProjectEntry` :174 · `OverlayPaths` :221 · `ProjectLayout` (set) :330 · `ProjectLayoutPaths` :333
- `src/colour/fallback.ts` — `FallbackSourceColour` :46 · `ProbedColourStream` :58 · `ColourChains` :243 · `ColourLut` :250 · `ColourOutputKind` (set) :319 · `ColourCheck` :321
- `src/colour/lab.ts` — `ColourPrimaries` (set) :16
- `src/colour/loop.ts` — `ColourReason` :24 · `ColourPrediction` :32 · `ColourProposal` :41 · `ProposeColourOptions` :52 · `Pair` :60
- `src/colour/recipe.ts` — `ColourXy` :7 · `WhiteBalance` :9 · `TechnicalGrade` :16 · `ColourProfile` (set) :25 · `ColourRound` :29 · `ColourDecision` (set) :39 · `ColourApproval` :42 · `ColourRecipe` :50
- `src/colour/regions.ts` — `ColourRect` :9 · `RgbFrame` :25 · `FrameStats` :129 · `PickPatchOptions` :168
- `src/colour/report.ts` — `ColourRegionName` (set) :29 · `Lab` :32 · `ColourRegionValue` :34 · `ColourItem` :48 · `ColourVerdict` (set) :63 · `ColourRegionSource` (set) :66 · `ColourFrameMeasure` :69 · `ClippedShare` :83 · `ColourMeasureReport` :104 · `JudgeColourOptions` :164 · `JudgedColour` :175
- `src/control-file.ts` — `ControlFile` :18 · `ControlFileRead` :32 · `ControlFileOptions` :41
- `src/conversations.ts` — `ConversationOptions` :37 · `LiveConversation` :47 · `ConversationList` :62 · `AT_PROMPT_STATUSES` (set) :94 · `SessionFile` :96 · `ConversationRefusal` (set) :207 · `SendResult` :217 · `SendOptions` :236 · `TranscriptRow` :347 · `ConversationMessage` :384 · `ConversationTail` :391
- `src/describe.ts` — `DESCRIBE_SCHEMA` :21 · `CommandAccess` (set) :24 · `CommandInput` :27 · `CommandUsage` :36 · `DescribedCommand` :45 · `DataFileAccess` (set) :79 · `DescribedDataFile` :80 · `DescribedEvent` :88 · `DescribedSetting` :96 · `DescribedLink` :104 · `PartFacts` :107 · `DescribedPart` :122 · `DescribedApp` :135 · `DescribeDocument` :144 · `Json` :171 · `type (switch)` (set) :217 · `UsageRecord` :291 · `DescribePartOptions` :300 · `DescribeAppOptions` :310
- `src/estate.ts` — `scanned()` :18 · `MemberProject` :32 · `OtherFolder` :42 · `ArchivedEntry` :54 · `ProjectListing` :67 · `ProjectFound` :191 · `ProjectAmbiguous` :197 · `ProjectNotAProject` :203 · `ProjectNotFound` :208 · `ProjectUnscanned` :209 · `ProjectRefusal` :217 · `ResolveProjectResult` :225 · `NextCodeResult` :282
- `src/event-schema.ts` — `TOOL_EVENT_SCHEMA` :9 · `shortText` :14 · `timestamp` :15 · `seqNumber` :17 · `headNumber` :18 · `idsSchema` :23 · `eventKind` (set) :31 · `wireEventSchema` :38 · `wirePageSchema` :69 · `headSchema` :76 · `seqAtSchema` :85 · `ParsedWireEvent` :100 · `OWNER_ANNOUNCE_SCHEMA` :129 · `ownerId` :132 · `httpUrl` :135 · `ownerAnnounceSchema` :137
- `src/failure-codes.ts` — `FailureCodeTable` :52 · `Refusal` :132 · `ForbiddenDetails` :140 · `MissingDetails` :153 · `BusyWork` :157 · `AppBusyDetails` :164
- `src/flitools.ts` — `TranscriptFiles` :15 · `TranscriptJobStatus` (set) :18 · `TranscriptJob` :22 · `TranscriptFound` :37 · `FliToolsAnswer` :46 · `FliToolsOptions` :51 · `TranscribeOptions` :70 · `FliToolsEndpoint` :79 · `FliToolsJobBase` :222 · `FLITOOLS_JOB_FAMILIES` (set) :232 · `WaitForJobOptions` :240
- `src/fs-utils.ts` — `NO_HARD_LINKS` (set) :44
- `src/gitignore-rules.ts` — `GITIGNORE_BASE_VERSION` :19 · `Tag` :24 · `GitignoreOverlayRule` :38 · `GitignoreGroup` :45 · `GitignoreRenderOptions` :166 · `Located` :199 · `GitignoreRenderResult` :243 · `GitignoreCheckResult` :339
- `src/gitignore.ts` — `TrackedIgnored` :23 · `GitignoreOptions` :31 · `GitignoreRefusal` :42 · `GitignoreRenderedFile` :49 · `GitignoreCheckedFile` :57 · `GitignoreResult` :63
- `src/groups.ts` — `GroupMember` :37 · `GroupFile` :51 · `GroupHome` (set) :65 · `Group` :69 · `ReadGroupResult` :81 · `GroupListing` :93 · `GroupRefusalReason` (set) :230 · `GroupRefusal` :242 · `ChangeGroupResult` :251 · `ChangeGroupOptions` :257 · `GroupRef` :525 · `Changed` :526
- `src/guide-doc.ts` — `GUIDE_SCHEMA` :20 · `GuideDocLevel` (set) :42 · `GuideDocAppliesTo` :44 · `GuideDocLayer` (set) :53 · `OptText` :75 · `GUIDE_REQUIRED` (set) :78 · `guideDocWith()` :90 · `ParsedGuide` :121 · `ParseGuideOptions` :147
- `src/help.ts` — `HelpScreenId` (set) :9 · `HelpRow` :21 · `HelpGroup` :24 · `HelpScreen` :27
- `src/hooks-setup.ts` — `HooksSetup` :16
- `src/identity.ts` — `ProjectAspect` (set) :13 · `ProjectShape` (set) :23 · `ProjectLanguage` :28 · `ProjectIdentity` :31 · `Refused()` :57 · `WriteIdentityResult` :65 · `AdoptIdentityResult` :178 · `AdoptIdentityInput` :193
- `src/lab-path.ts` — `PathSegment` :8 · `LabPathInput` :16 · `ResolvedLabPath` :84
- `src/lifecycle.ts` — `LifecycleVerb` (set) :18 · `SystemStatus` :21 · `SystemQuitInput` :34 · `SystemQuitOutput` :40 · `AppScriptOpen` :84
- `src/locked-change.ts` — `LockedRefusalReason` (set) :13 · `LockedChangeResult` :16 · `LockedChangeOptions` :19
- `src/log-safe.ts` — `Def` :31
- `src/machine.ts` — `AbsolutePath` :7 · `MachineSettings` :12 · `ResolvedMachineSettings` :24 · `MachineSettingsOptions` :27 · `MachineSettingsResult` :32
- `src/manifest-index.ts` — `Method` :20 · `VerbTraits` :72 · `Traits` :79
- `src/map-page.ts` — `MapPageOptions` :14
- `src/mcp-server.ts` — `MCP_PROTOCOL_VERSION` :22 · `META_VERSION` :38 · `McpServerOptions` :42 · `McpServer` :62 · `ToolResult` :83 · `CACHEABLE` (set) :105 · `Skew` (set) :119 · `method (switch)` (set) :362 · `StdioOptions` :469
- `src/mcp-tools.ts` — `McpTool` :9 · `McpToolSet` :25 · `McpToolOptions` :39
- `src/note-record.ts` — `NoteKind` (set) :30 · `NoteChannel` (set) :34 · `NoteStatus` (set) :38 · `LifeState` (set) :45 · `NoteScope` (set) :49 · `Name` :52 · `NoteTarget` :58 · `NoteWhere` :88 · `NoteProducer` :98 · `NoteLinks` :106 · `NoteForm` (set) :129 · `NoteExcerpt` :133 · `NoteRecord` :147 · `NoteInput` :194 · `ChangeInput` :211 · `SettleInput` :234 · `ResolveAskInput` :270 · `SnapshotOptions` :318 · `ChangeSnapshot` :325 · `NoteState` :411 · `NoteRefusal` (set) :484 · `NoteFilter` :488
- `src/notes.ts` — `AddNoteResult` :44 · `AddNoteOptions` :57 · `NoteLineProblem` :292 · `NotesRead` :295 · `ScannedNote` :356 · `NotesScan` :365 · `ScanNotesOptions` :376
- `src/observer.ts` — `ObserverOptions` :27 · `CallObserver` :40
- `src/open-args.ts` — `OpenContext` :11 · `OpenArgs` :27 · `OpenArgName` (set) :36 · `RawOpenArgs` :40 · `ParseOpenArgsOptions` :53 · `ParsedOpenArgs` :58
- `src/open-context.ts` — `OpenContextResult` :16 · `ResolveOpenContextOptions` :33
- `src/openrpc.ts` — `OpenRpcServer` :19 · `OpenRpcDocument` :30 · `OpenRpcOptions` :53 · `JsonRpcRequest` :182 · `CallAnswer` :191 · `JsonRpcOptions` :193
- `src/project-folder.ts` — `ProjectCode` :5 · `KebabSlug` :11 · `ProjectFolder` :15
- `src/publish.ts` — `PublishPiece` (set) :44 · `PublishState` (set) :64 · `PUBLISH_RULES` (set) :78 · `EditApp` (set) :91 · `Iso` :94 · `PublishExport` :97 · `PublishEdit` :122 · `PublishLaunch` :126 · `PublishFacts` :138 · `PublishRow` :149 · `PublishReadiness` :170 · `LIVE` (set) :216 · `PUBLISH_PLATFORMS` (set) :702 · `PublishedVideo` :705
- `src/publisher.ts` — `PublisherOptions` :24 · `PublisherStats` :44 · `Publisher` :53 · `LOOPBACK_HOSTS` (set) :63 · `Outcome` (set) :97 · `NOT_THERE` (set) :100
- `src/recipe-paths.ts` — `RecipePathProblem` (set) :15 · `RecipePathWarning` :18 · `SKIP` (set) :77
- `src/recording-sets.ts` — `SetRole` (set) :28 · `SetId` :31 · `SetEntry` :36 · `SetsFile` :44 · `ProjectSet` :47 · `MediaLocation` :227
- `src/recording.ts` — `RecordingTag` :14 · `Recording` :18
- `src/renders.ts` — `PathSegment` :15 · `RendersPathInput` :23 · `RendersTool` :52 · `RendersTally` :59 · `ClearRendersResult` :121
- `src/resources.ts` — `Text` :25 · `Key` :26 · `ResourceValue` (set) :31 · `ResourceChoose` (set) :47 · `ResourceStatus` (set) :50 · `ResourceAudience` (set) :53 · `ResourceGroup` :56 · `ResourceKind` :64 · `ResourceOff` :79 · `ResourceVideo` :85 · `ResourceRef` :90 · `Resource` :97 · `ResourcesFile` :118 · `ResourceRegistry` :147 · `ReadResourcesOptions` :156 · `ResourcesRead` :162 · `ResourceInput` :285 · `ResourceChange` :309 · `ResourcePatch` :387 · `WriteResourcesResult` :531
- `src/results.ts` — `InvalidFile` :4 · `validFile()` :13 · `readFileResult()` :19
- `src/reveal.ts` — `RevealResult` :13 · `RevealOptions` :24
- `src/rollup.ts` — `Window` :17 · `RollUp` :38
- `src/series.ts` — `SeriesMember` :23 · `SeriesFile` :33 · `SeriesListing` :75 · `Refusal` :103 · `ChangeSeriesResult` :118 · `ChangeSeriesOptions` :124 · `SeriesRef` :243 · `Changed` :244
- `src/serve.ts` — `ServeCaller` :100
- `src/skill-cli.ts` — `SkillCliOptions` :14
- `src/skill-files.ts` — `NOT_SERVED` (set) :13 · `SkillFileBytes` :15
- `src/skill-source.ts` — `SkillRule` (set) :36 · `SkillProblem` :48 · `SkillLock` :57 · `SkillConfig` :64 · `SkillOptions` :79 · `Line` :298 · `Example` :299 · `Prose` :300 · `Mention` :346 · `Reading` :347 · `StaleStamp` :466 · `ProvenShapes[]` :639
- `src/stamp.ts` — `Stamp` :9
- `src/tell.ts` — `Name` :22 · `TellOpen` :25 · `TellPosition` :33 · `TellMoment` :40 · `TellSaid` :54 · `TellTo` :61 · `TellMessage` :68 · `TellOutcome` (set) :100 · `TellDelivery` :103 · `TellNoteOptions` :112 · `TellLineOptions` :164
- `src/testing.ts` — `EventRecorder` :24 · `KitOptions` :38 · `KitReport` :50 · `DoorOptions` :121 · `DoorReport` :134 · `FailureOptions` :156 · `TroubleMode` (set) :275 · `TroubledService` :277 · `TroubleOptions` :296 · `McpDriveOptions` :362 · `McpReply` :372
- `src/transport.ts` — `ShuttleState` :15 · `JklKey` (set) :27 · `ShuttleAction` (set) :45 · `SpeedWindow` :78
- `src/ui/SpeedControl.tsx` — `SpeedControlProps` :12
- `src/ui/remembered-speed.ts` — `RememberedSpeedOptions` :6 · `RememberedSpeed` :13
- `src/usage.ts` — `USAGE_SCHEMA` :20 · `UsageFile` :22 · `UsageTelemetryOptions` :35
- `src/video-file.ts` — `Ext` :23 · `VideoFileKind` (set) :25 · `WholeVideoApp` (set) :32 · `VideoPart` (set) :36 · `VideoFile` :39 · `UnknownVideoFile` :49 · `RetiredVideoTag` (set) :57 · `LegacyVideoFile` :61 · `ParsedVideoFile` :70 · `VideoFolder` :115 · `VideoFolderName` :127
- `src/whole-video.ts` — `WholeVideoOwner` :24 · `MAKERS` (set) :32
- `src/window-state.ts` — `WindowRect` :17 · `SavedWindow` :25 · `WindowStateFile` :33 · `DisplayArea` :40 · `PlaceOptions` :48 · `TrackedWindow` :251 · `TrackOptions` :260
- `src/words.ts` — `WordLevel` (set) :25 · `Text` :29 · `WordName` :32 · `WordRule` :40 · `WordFiller` :44 · `WordKind` (set) :52 · `WordOff` :56 · `WordsFile` :59 · `WordInput` :72 · `WordRef` :95 · `MergedWords` :99 · `WordsRead` :108 · `ReadWordsOptions` :121 · `WriteWordsResult` :287 · `ChangeWordsResult` :320 · `ChangeWordsOptions` :335
- `src/youtube.ts` — `YouTubeChannel` :36 · `YouTubePlaylistItem` :52 · `YouTubePlaylist` :61 · `YouTubePlaylistsFile` :76 · `YouTubeVideo` :83 · `YouTubeSyncCounts` :103 · `YouTubeSyncRecord` :111 · `YouTubeVideoListing` :160 · `SyncYouTubeOptions` :445 · `SyncYouTubeResult` :458

## Never read by this extractor

These constructs are outside what this extractor reads **on every run, in every repo**. A page with no gaps is still partial by exactly this list.

- classes - a class's fields are never mirrored (the census lists each one)
- generic, mapped and conditional type aliases
- template-literal types, and unions that contain one
- unions of object types where a variant has no discriminator, type name or property of its own (listed as gaps where met)
- aliases of another type or value (`X = Y`), and utility-type aliases (`Pick<>`, `Omit<>`, `Record<>`)
- `keyof typeof X` / indexed-access types, unless X itself is read as a closed set
- results of `.pick` / `.omit` / `.partial` / `.required` (listed as gaps where met)
- zod schemas built inside function bodies, other than a function that returns one zod expression
- the parameterised result of a schema helper or factory call (listed as gaps where met)
- constants that are not exported (the census does not count them)
- `*.d.ts` files and build output (`dist/`, `build/`, `out/`) - excluded by default
- regex-encoded sets, JSON Schema files, and the data actually on disk

## Coverage census

**782** top-level declarations counted = **677** mirrored + **26** listed as gaps + **79** declared but not read.

Counted: every top-level interface, enum, class and type alias (exported or not) and every exported constant, in the files in scope.
Not counted, as not schema-bearing: 24 functions, 5 function types, 96 literal constants.

| file | declared | mirrored | gaps | not read |
|---|---|---|---|---|
| `src/announce.ts` | 2 | 1 | 0 | **1** |
| `src/brand-folders.ts` | 7 | 4 | 0 | **3** |
| `src/capability.ts` | 29 | 26 | 0 | **3** |
| `src/classify.ts` | 19 | 17 | 0 | **2** |
| `src/colour/fallback.ts` | 7 | 6 | 0 | **1** |
| `src/colour/grade.ts` | 2 | 0 | 0 | **2** |
| `src/colour/lab.ts` | 6 | 2 | 0 | **4** |
| `src/colour/loop.ts` | 8 | 7 | 0 | **1** |
| `src/colour/recipe.ts` | 16 | 15 | 0 | **1** |
| `src/colour/regions.ts` | 9 | 6 | 0 | **3** |
| `src/colour/report.ts` | 20 | 18 | 0 | **2** |
| `src/estate.ts` | 15 | 14 | 0 | **1** |
| `src/event-schema.ts` | 23 | 19 | 2 | **2** |
| `src/failure-codes.ts` | 18 | 12 | 0 | **6** |
| `src/gitignore-rules.ts` | 13 | 10 | 0 | **3** |
| `src/groups.ts` | 19 | 17 | 0 | **2** |
| `src/guide-doc.ts` | 16 | 9 | 2 | **5** |
| `src/help.ts` | 9 | 8 | 0 | **1** |
| `src/identity.ts` | 15 | 12 | 2 | **1** |
| `src/lifecycle.ts` | 11 | 10 | 0 | **1** |
| `src/log-safe.ts` | 2 | 1 | 0 | **1** |
| `src/manifest-index.ts` | 3 | 1 | 0 | **2** |
| `src/mcp-server.ts` | 9 | 5 | 0 | **4** |
| `src/mcp-tools.ts` | 6 | 5 | 0 | **1** |
| `src/note-record.ts` | 42 | 41 | 0 | **1** |
| `src/notes.ts` | 13 | 12 | 0 | **1** |
| `src/open-args.ts` | 12 | 11 | 0 | **1** |
| `src/publish.ts` | 29 | 24 | 0 | **5** |
| `src/renders.ts` | 9 | 8 | 0 | **1** |
| `src/resources.ts` | 44 | 33 | 8 | **3** |
| `src/results.ts` | 5 | 2 | 0 | **3** |
| `src/series.ts` | 12 | 9 | 2 | **1** |
| `src/serve.ts` | 2 | 1 | 0 | **1** |
| `src/skill-files.ts` | 2 | 1 | 0 | **1** |
| `src/transport.ts` | 6 | 5 | 0 | **1** |
| `src/ui/remembered-speed.ts` | 3 | 2 | 0 | **1** |
| `src/usage.ts` | 4 | 3 | 0 | **1** |
| `src/wire.ts` | 1 | 0 | 0 | **1** |
| `src/words.ts` | 31 | 28 | 2 | **1** |
| `src/youtube.ts` | 28 | 19 | 6 | **3** |

## Closed sets — declared

One symbol states each set. Adding a member changes that symbol, so these cannot drift.

### `src/brand-folders.BrandPackCandidate.from` — `src/brand-folders.ts:63`

*`z.enum` `from` - a single declaring symbol*

| value | declared at |
|---|---|
| `brand-repo` | `src/brand-folders.ts:63` |
| `user-config` | `src/brand-folders.ts:63` |

### `src/brand-settings.WriteBrandSettingsResult.kind` — `src/brand-settings.ts:118-126`

*the `kind` discriminator of the union `WriteBrandSettingsResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `written` | `src/brand-settings.ts:119` |
| `refused` | `src/brand-settings.ts:121` |

### `src/brand-settings.WriteBrandSettingsResult[kind=refused].reason` — `src/brand-settings.ts:122`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid-input` | `src/brand-settings.ts:122` |
| `io-error` | `src/brand-settings.ts:122` |

### `src/brand-settings.UpdateBrandSettingsResult.kind` — `src/brand-settings.ts:152-170`

*the `kind` discriminator of the union `UpdateBrandSettingsResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `written` | `src/brand-settings.ts:154` |
| `refused` | `src/brand-settings.ts:161` |

### `src/brand-settings.UpdateBrandSettingsResult[kind=refused].reason` — `src/brand-settings.ts:166`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid-input` | `src/brand-settings.ts:166` |
| `io-error` | `src/brand-settings.ts:166` |
| `unusable-file` | `src/brand-settings.ts:166` |
| `busy` | `src/brand-settings.ts:166` |

### `src/brands.ReadBrandsResult.kind` — `src/brands.ts:45`

*the `kind` discriminator of the union `ReadBrandsResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `valid` | `src/brands.ts:36` |
| `invalid` | `src/results.ts:5` |

### `src/capability.PrincipalKind` — `src/capability.ts:23`

Who is calling, by kind. The principal NAME is `human` or `human:<surface>`, `agent:<name>` (or `agent:<seat>@<rig>`,

*`z.enum` `PrincipalKind` - a single declaring symbol*

*aliases* `PrincipalKind` `src/capability.ts:24`

| value | declared at |
|---|---|
| `human` | `src/capability.ts:23` |
| `agent` | `src/capability.ts:23` |
| `cli` | `src/capability.ts:23` |

### `src/capability.CapabilityKind` — `src/capability.ts:61`

*`z.enum` `CapabilityKind` - a single declaring symbol*

*aliases* `CapabilityKind` `src/capability.ts:62`

| value | declared at |
|---|---|
| `query` | `src/capability.ts:61` |
| `command` | `src/capability.ts:61` |
| `task` | `src/capability.ts:61` |
| `event` | `src/capability.ts:61` |

### `src/capability.SideEffects` — `src/capability.ts:65-70`

What calling it does to the world: nothing, an edit that can be taken back, one that cannot, or something outside.

*`z.enum` `SideEffects` - a single declaring symbol*

*aliases* `SideEffects` `src/capability.ts:71`

| value | declared at |
|---|---|
| `read-only` | `src/capability.ts:66` |
| `reversible-write` | `src/capability.ts:67` |
| `destructive` | `src/capability.ts:68` |
| `external-side-effect` | `src/capability.ts:69` |

### `src/capability.ExpectedDuration` — `src/capability.ts:73`

*`z.enum` `ExpectedDuration` - a single declaring symbol*

*aliases* `ExpectedDuration` `src/capability.ts:74`

| value | declared at |
|---|---|
| `fast` | `src/capability.ts:73` |
| `slow` | `src/capability.ts:73` |

### `src/capability.HumanOnlyWhen.state` — `src/capability.ts:89`

What a call `when` picks out is: `human` (default, an agent is refused) or `agent-on-word` (an agent needs `onWord`).

*literal union type of `state` - a single declaring symbol*

| value | declared at |
|---|---|
| `human` | `src/capability.ts:89` |
| `agent-on-word` | `src/capability.ts:89` |

### `src/capability.PermissionState` — `src/capability.ts:103`

THE THREE STATES (David, 22 Nov 2026: "agents refused, agents allowed, agents with the human in the loop").

*`z.enum` `PermissionState` - a single declaring symbol*

*aliases* `PermissionState` `src/capability.ts:104`

| value | declared at |
|---|---|
| `human` | `src/capability.ts:103` |
| `agent` | `src/capability.ts:103` |
| `agent-on-word` | `src/capability.ts:103` |

### `src/capability.CapabilityDataFile.access` — `src/capability.ts:187`

*`z.enum` `access` - a single declaring symbol*

| value | declared at |
|---|---|
| `read` | `src/capability.ts:187` |
| `write` | `src/capability.ts:187` |

### `src/capability.Authorization.ok` — `src/capability.ts:288-290`

*the `ok` discriminator of union type `Authorization` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `true` | `src/capability.ts:289` |
| `false` | `src/capability.ts:290` |

### `src/classify.ProjectZone` — `src/classify.ts:11-45`

Which zone of the project layout (spec §3, roadmap §1) a path inside a project belongs to.

*`z.enum` `ProjectZone` - a single declaring symbol*

*aliases* `ProjectZone` `src/classify.ts:50`

| value | declared at |
|---|---|
| `identity` | `src/classify.ts:12` |
| `app-decisions` | `src/classify.ts:13` |
| `recordings` | `src/classify.ts:14` |
| `transcripts` | `src/classify.ts:15` |
| `cast` | `src/classify.ts:16` |
| `voice` | `src/classify.ts:18` |
| `avatar` | `src/classify.ts:19` |
| `script` | `src/classify.ts:20` |
| `motion` | `src/classify.ts:22` |
| `overlay` | `src/classify.ts:28` |
| `framing` | `src/classify.ts:30` |
| `assembly` | `src/classify.ts:32` |
| `renders` | `src/classify.ts:34` |
| `videos` | `src/classify.ts:35` |
| `legacy` | `src/classify.ts:36` |
| `trash` | `src/classify.ts:38` |
| `sets` | `src/classify.ts:43` |
| `other` | `src/classify.ts:44` |

### `src/classify.ProjectTier` — `src/classify.ts:160-167`

How much a path matters (the plan §1.1 tier test: "if you deleted it, could you get it back by re-running a tool?"):

*`z.enum` `ProjectTier` - a single declaring symbol*

*aliases* `ProjectTier` `src/classify.ts:168`

| value | declared at |
|---|---|
| `authored` | `src/classify.ts:161` |
| `input` | `src/classify.ts:162` |
| `generated` | `src/classify.ts:163` |
| `regenerable` | `src/classify.ts:164` |
| `output` | `src/classify.ts:165` |
| `other` | `src/classify.ts:166` |

### `src/classify.OverlayRole` — `src/classify.ts:171`

What a file under `overlay/` is (B ruling): `beats.json` and `framing.json` are authored, `spec.json` is generated.

*`z.enum` `OverlayRole` - a single declaring symbol*

*aliases* `OverlayRole` `src/classify.ts:172`

| value | declared at |
|---|---|
| `beats` | `src/classify.ts:171` |
| `framing` | `src/classify.ts:171` |
| `spec` | `src/classify.ts:171` |
| `variant-file` | `src/classify.ts:171` |

### `src/classify.ProjectLayout` — `src/classify.ts:330`

*`z.enum` `ProjectLayout` - a single declaring symbol*

*aliases* `ProjectLayout` `src/classify.ts:331`

| value | declared at |
|---|---|
| `hub` | `src/classify.ts:330` |
| `legacy` | `src/classify.ts:330` |

### `src/colour/fallback.FallbackSourceColour.kind` — `src/colour/fallback.ts:48`

`hlg` / `pq` = HDR, `wide` = SDR in a wider gamut: all converted. `sdr` = BT.709 / BT.601.

*literal union type of `kind` - a single declaring symbol*

| value | declared at |
|---|---|
| `hlg` | `src/colour/fallback.ts:48` |
| `pq` | `src/colour/fallback.ts:48` |
| `wide` | `src/colour/fallback.ts:48` |
| `sdr` | `src/colour/fallback.ts:48` |

### `src/colour/fallback.FallbackSourceColour.range` — `src/colour/fallback.ts:53`

*literal union type of `range` - a single declaring symbol*

| value | declared at |
|---|---|
| `tv` | `src/colour/fallback.ts:53` |
| `pc` | `src/colour/fallback.ts:53` |

### `src/colour/fallback.ColourOutputKind` — `src/colour/fallback.ts:319`

*literal union type alias `ColourOutputKind` - a single declaring symbol*

| value | declared at |
|---|---|
| `video` | `src/colour/fallback.ts:319` |
| `still` | `src/colour/fallback.ts:319` |

### `src/colour/lab.ColourPrimaries` — `src/colour/lab.ts:16`

*`z.enum` `ColourPrimaries` - a single declaring symbol*

*aliases* `ColourPrimaries` `src/colour/lab.ts:17`

| value | declared at |
|---|---|
| `bt709` | `src/colour/lab.ts:16` |
| `bt2020` | `src/colour/lab.ts:16` |
| `smpte432` | `src/colour/lab.ts:16` |

### `src/colour/loop.ColourReason.field` — `src/colour/loop.ts:25`

*`z.enum` `field` - a single declaring symbol*

| value | declared at |
|---|---|
| `exposureStops` | `src/colour/loop.ts:25` |
| `whiteBalance` | `src/colour/loop.ts:25` |

### `src/colour/loop.ColourPrediction.region` — `src/colour/loop.ts:33`

*`z.enum` `region` - a single declaring symbol*

| value | declared at |
|---|---|
| `skin` | `src/colour/loop.ts:33` |
| `background` | `src/colour/loop.ts:33` |
| `neutral` | `src/colour/loop.ts:33` |

### `src/colour/loop.ProposeColourOptions.method` — `src/colour/loop.ts:57`

The white balance method for a first correction. Default bradford.

*literal union type of `method` - a single declaring symbol*

| value | declared at |
|---|---|
| `bradford` | `src/colour/loop.ts:57` |
| `von-kries` | `src/colour/loop.ts:57` |

### `src/colour/recipe.WhiteBalance.method` — `src/colour/recipe.ts:10`

*`z.enum` `method` - a single declaring symbol*

| value | declared at |
|---|---|
| `bradford` | `src/colour/recipe.ts:10` |
| `von-kries` | `src/colour/recipe.ts:10` |

### `src/colour/recipe.ColourProfile` — `src/colour/recipe.ts:25`

*`z.enum` `ColourProfile` - a single declaring symbol*

*aliases* `ColourProfile` `src/colour/recipe.ts:26`

| value | declared at |
|---|---|
| `sdr` | `src/colour/recipe.ts:25` |
| `wide` | `src/colour/recipe.ts:25` |
| `hlg` | `src/colour/recipe.ts:25` |
| `pq` | `src/colour/recipe.ts:25` |

### `src/colour/recipe.ColourRound.verdict` — `src/colour/recipe.ts:35`

*`z.enum` `verdict` - a single declaring symbol*

| value | declared at |
|---|---|
| `pass` | `src/colour/recipe.ts:35` |
| `fail` | `src/colour/recipe.ts:35` |
| `not-measured` | `src/colour/recipe.ts:35` |

### `src/colour/recipe.ColourDecision` — `src/colour/recipe.ts:39`

*`z.enum` `ColourDecision` - a single declaring symbol*

*aliases* `ColourDecision` `src/colour/recipe.ts:40`

| value | declared at |
|---|---|
| `continue` | `src/colour/recipe.ts:39` |
| `pass` | `src/colour/recipe.ts:39` |
| `needs-person` | `src/colour/recipe.ts:39` |

### `src/colour/recipe.ColourRecipe.status` — `src/colour/recipe.ts:65`

*`z.enum` `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `proposed` | `src/colour/recipe.ts:65` |
| `approved` | `src/colour/recipe.ts:65` |

### `src/colour/report.ColourRegionName` — `src/colour/report.ts:29`

*`z.enum` `ColourRegionName` - a single declaring symbol*

*aliases* `ColourRegionName` `src/colour/report.ts:30`

| value | declared at |
|---|---|
| `skin` | `src/colour/report.ts:29` |
| `background` | `src/colour/report.ts:29` |
| `neutral` | `src/colour/report.ts:29` |

### `src/colour/report.ColourItem.metric` — `src/colour/report.ts:52`

*`z.enum` `metric` - a single declaring symbol*

| value | declared at |
|---|---|
| `delta-e` | `src/colour/report.ts:52` |
| `hue` | `src/colour/report.ts:52` |
| `lightness` | `src/colour/report.ts:52` |
| `chroma` | `src/colour/report.ts:52` |
| `clipped-rise` | `src/colour/report.ts:52` |
| `exposure` | `src/colour/report.ts:52` |

### `src/colour/report.ColourItem.status` — `src/colour/report.ts:58`

*`z.enum` `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `pass` | `src/colour/report.ts:58` |
| `fail` | `src/colour/report.ts:58` |
| `not-measured` | `src/colour/report.ts:58` |

### `src/colour/report.ColourVerdict` — `src/colour/report.ts:63`

*`z.enum` `ColourVerdict` - a single declaring symbol*

*aliases* `ColourVerdict` `src/colour/report.ts:64`

| value | declared at |
|---|---|
| `pass` | `src/colour/report.ts:63` |
| `fail` | `src/colour/report.ts:63` |
| `not-measured` | `src/colour/report.ts:63` |

### `src/colour/report.ColourRegionSource` — `src/colour/report.ts:66`

*`z.enum` `ColourRegionSource` - a single declaring symbol*

*aliases* `ColourRegionSource` `src/colour/report.ts:67`

| value | declared at |
|---|---|
| `vision` | `src/colour/report.ts:66` |
| `auto` | `src/colour/report.ts:66` |
| `given` | `src/colour/report.ts:66` |
| `reference` | `src/colour/report.ts:66` |

### `src/colour/report.ClippedShare.against` — `src/colour/report.ts:87`

*`z.enum` `against` - a single declaring symbol*

| value | declared at |
|---|---|
| `reference` | `src/colour/report.ts:87` |
| `ungraded` | `src/colour/report.ts:87` |

### `src/control-file.ControlFileRead.kind` — `src/control-file.ts:32-38`

*the `kind` discriminator of `z.discriminatedUnion` `ControlFileRead` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `live` | `src/control-file.ts:33` |
| `stale` | `src/control-file.ts:35` |
| `absent` | `src/control-file.ts:36` |
| `invalid` | `src/control-file.ts:37` |

### `src/conversations.ConversationRefusal` — `src/conversations.ts:207-214`

*`z.enum` `ConversationRefusal` - a single declaring symbol*

*aliases* `ConversationRefusal` `src/conversations.ts:215`

| value | declared at |
|---|---|
| `no-such-conversation` | `src/conversations.ts:208` |
| `not-at-prompt` | `src/conversations.ts:209` |
| `nothing-to-send` | `src/conversations.ts:210` |
| `too-long` | `src/conversations.ts:211` |
| `unsafe-start` | `src/conversations.ts:212` |
| `delivery-failed` | `src/conversations.ts:213` |

### `src/conversations.SendResult[0].outcome` — `src/conversations.ts:219`

*`z.enum` `outcome` - a single declaring symbol*

| value | declared at |
|---|---|
| `confirmed` | `src/conversations.ts:219` |
| `typed-unconfirmed` | `src/conversations.ts:219` |

### `src/conversations.ConversationMessage.role` — `src/conversations.ts:385`

*`z.enum` `role` - a single declaring symbol*

| value | declared at |
|---|---|
| `user` | `src/conversations.ts:385` |
| `assistant` | `src/conversations.ts:385` |

### `src/describe.CommandAccess` — `src/describe.ts:24`

How a command touches the world, in the three words a person uses.

*`z.enum` `CommandAccess` - a single declaring symbol*

*aliases* `CommandAccess` `src/describe.ts:25`

| value | declared at |
|---|---|
| `read` | `src/describe.ts:24` |
| `write` | `src/describe.ts:24` |
| `long-job` | `src/describe.ts:24` |

### `src/describe.DataFileAccess` — `src/describe.ts:79`

*`z.enum` `DataFileAccess` - a single declaring symbol*

| value | declared at |
|---|---|
| `read` | `src/describe.ts:79` |
| `write` | `src/describe.ts:79` |
| `read-write` | `src/describe.ts:79` |

### `src/describe.DescribedPart.kind` — `src/describe.ts:123`

*`z.enum` `kind` - a single declaring symbol*

| value | declared at |
|---|---|
| `core` | `src/describe.ts:123` |
| `extension` | `src/describe.ts:123` |

### `src/describe.DescribePartOptions.kind` — `src/describe.ts:302`

*literal union type of `kind` - a single declaring symbol*

| value | declared at |
|---|---|
| `core` | `src/describe.ts:302` |
| `extension` | `src/describe.ts:302` |

### `src/estate.scanned().state` — `src/estate.ts:18-28`

*the `state` discriminator of `z.discriminatedUnion` `scanned()` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `scanned` | `src/estate.ts:20` |
| `unscanned` | `src/estate.ts:22` |

### `src/estate.ArchivedEntry.kind` — `src/estate.ts:54-64`

*the `kind` discriminator of `z.discriminatedUnion` `ArchivedEntry` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `range` | `src/estate.ts:56` |
| `project` | `src/estate.ts:62` |
| `other` | `src/estate.ts:63` |

### `src/estate.ProjectFound.matchedBy` — `src/estate.ts:194`

*`z.enum` `matchedBy` - a single declaring symbol*

| value | declared at |
|---|---|
| `folder` | `src/estate.ts:194` |
| `id` | `src/estate.ts:194` |
| `code` | `src/estate.ts:194` |

### `src/estate.ProjectAmbiguous.matchedBy` — `src/estate.ts:200`

*`z.enum` `matchedBy` - a single declaring symbol*

| value | declared at |
|---|---|
| `id` | `src/estate.ts:200` |
| `code` | `src/estate.ts:200` |

### `src/estate.ProjectRefusal.kind` — `src/estate.ts:217-222`

*the `kind` discriminator of `z.discriminatedUnion` `ProjectRefusal` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `ambiguous` | `src/estate.ts:198` |
| `not-a-project` | `src/estate.ts:204` |
| `not-found` | `src/estate.ts:208` |
| `unscanned` | `src/estate.ts:210` |

### `src/estate.ResolveProjectResult.kind` — `src/estate.ts:225-231`

*the `kind` discriminator of `z.discriminatedUnion` `ResolveProjectResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `found` | `src/estate.ts:192` |
| `ambiguous` | `src/estate.ts:198` |
| `not-a-project` | `src/estate.ts:204` |
| `not-found` | `src/estate.ts:208` |
| `unscanned` | `src/estate.ts:210` |

### `src/estate.NextCodeResult.kind` — `src/estate.ts:282-289`

*the `kind` discriminator of `z.discriminatedUnion` `NextCodeResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `allocated` | `src/estate.ts:283` |
| `refused` | `src/estate.ts:285` |

### `src/estate.NextCodeResult[kind=refused].reason` — `src/estate.ts:286`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid-letter` | `src/estate.ts:286` |
| `unscanned` | `src/estate.ts:286` |
| `exhausted` | `src/estate.ts:286` |

### `src/event-schema.eventKind` — `src/event-schema.ts:31`

`read`: the verb changes nothing and the call was not refused or failed. Everything else is `change`.

*`z.enum` `eventKind` - a single declaring symbol*

*aliases* `EventKind` `src/event-schema.ts:32`

| value | declared at |
|---|---|
| `read` | `src/event-schema.ts:31` |
| `change` | `src/event-schema.ts:31` |

### `src/event-schema.ParsedWireEvent.ok` — `src/event-schema.ts:100-101`

*the `ok` discriminator of union type `ParsedWireEvent` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `true` | `src/event-schema.ts:101` |
| `false` | `src/event-schema.ts:101` |

### `src/failure-codes.ForbiddenDetails.allowed[]` — `src/failure-codes.ts:143`

*`z.enum` `allowed[]` - a single declaring symbol*

| value | declared at |
|---|---|
| `human` | `src/failure-codes.ts:143` |
| `agent` | `src/failure-codes.ts:143` |
| `cli` | `src/failure-codes.ts:143` |

### `src/failure-codes.ForbiddenDetails.permission` — `src/failure-codes.ts:146`

*`z.enum` `permission` - a single declaring symbol*

| value | declared at |
|---|---|
| `human` | `src/failure-codes.ts:146` |
| `agent` | `src/failure-codes.ts:146` |
| `agent-on-word` | `src/failure-codes.ts:146` |

### `src/failure-codes.ForbiddenDetails.onWord` — `src/failure-codes.ts:148`

*`z.enum` `onWord` - a single declaring symbol*

| value | declared at |
|---|---|
| `missing` | `src/failure-codes.ts:148` |
| `invalid` | `src/failure-codes.ts:148` |

### `src/flitools.TranscriptJobStatus` — `src/flitools.ts:18`

*`z.enum` `TranscriptJobStatus` - a single declaring symbol*

*aliases* `TranscriptJobStatus` `src/flitools.ts:19`

| value | declared at |
|---|---|
| `queued` | `src/flitools.ts:18` |
| `running` | `src/flitools.ts:18` |
| `done` | `src/flitools.ts:18` |
| `failed` | `src/flitools.ts:18` |

### `src/flitools.FliToolsAnswer.kind` — `src/flitools.ts:46-49`

*the `kind` discriminator of union type `FliToolsAnswer` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `ok` | `src/flitools.ts:47` |
| `refused` | `src/flitools.ts:48` |
| `unavailable` | `src/flitools.ts:49` |

### `src/flitools.FliToolsJobBase.status` — `src/flitools.ts:224`

*`z.enum` `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `queued` | `src/flitools.ts:224` |
| `running` | `src/flitools.ts:224` |
| `done` | `src/flitools.ts:224` |
| `failed` | `src/flitools.ts:224` |

### `src/flitools.FLITOOLS_JOB_FAMILIES` — `src/flitools.ts:232-237`

*`as const` object keys `FLITOOLS_JOB_FAMILIES`, typed from by `keyof typeof FLITOOLS_JOB_FAMILIES` - a single declaring symbol*

| value | declared at |
|---|---|
| `transcribe` | `src/flitools.ts:233` |
| `audio` | `src/flitools.ts:234` |
| `face` | `src/flitools.ts:235` |
| `listen` | `src/flitools.ts:236` |

### `src/gitignore-rules.GitignoreRenderResult.status` — `src/gitignore-rules.ts:244`

*`z.enum` `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `created` | `src/gitignore-rules.ts:244` |
| `updated` | `src/gitignore-rules.ts:244` |
| `unchanged` | `src/gitignore-rules.ts:244` |
| `refused` | `src/gitignore-rules.ts:244` |

### `src/gitignore-rules.GitignoreCheckResult.status` — `src/gitignore-rules.ts:341`

*`z.enum` `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `ok` | `src/gitignore-rules.ts:341` |
| `drift` | `src/gitignore-rules.ts:341` |
| `no-block` | `src/gitignore-rules.ts:341` |
| `broken-markers` | `src/gitignore-rules.ts:341` |

### `src/gitignore.GitignoreRefusal.reason` — `src/gitignore.ts:44`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `no-brand-root` | `src/gitignore.ts:44` |
| `brand-settings-invalid` | `src/gitignore.ts:44` |
| `damaged-markers` | `src/gitignore.ts:44` |
| `io-error` | `src/gitignore.ts:44` |

### `src/gitignore.GitignoreResult.kind` — `src/gitignore.ts:63-67`

*the `kind` discriminator of the union `GitignoreResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `rendered` | `src/gitignore.ts:50` |
| `checked` | `src/gitignore.ts:58` |
| `refused` | `src/gitignore.ts:43` |

### `src/groups.GroupHome` — `src/groups.ts:65`

*`z.enum` `GroupHome` - a single declaring symbol*

*aliases* `GroupHome` `src/groups.ts:66`

| value | declared at |
|---|---|
| `groups` | `src/groups.ts:65` |
| `series` | `src/groups.ts:65` |

### `src/groups.ReadGroupResult.kind` — `src/groups.ts:81-90`

*the `kind` discriminator of the union `ReadGroupResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `valid` | `src/groups.ts:82` |
| `invalid` | `src/groups.ts:84` |

### `src/groups.ReadGroupResult[kind=invalid].reason` — `src/groups.ts:86`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `unreadable` | `src/groups.ts:86` |
| `not-json` | `src/groups.ts:86` |
| `schema` | `src/groups.ts:86` |

### `src/groups.GroupRefusalReason` — `src/groups.ts:230-239`

*`z.enum` `GroupRefusalReason` - a single declaring symbol*

*aliases* `GroupRefusalReason` `src/groups.ts:240`

| value | declared at |
|---|---|
| `invalid-input` | `src/groups.ts:231` |
| `group-exists` | `src/groups.ts:232` |
| `group-not-found` | `src/groups.ts:233` |
| `member-not-found` | `src/groups.ts:234` |
| `in-another-ordered-group` | `src/groups.ts:235` |
| `unusable-file` | `src/groups.ts:236` |
| `busy` | `src/groups.ts:237` |
| `io-error` | `src/groups.ts:238` |

### `src/groups.ChangeGroupResult.kind` — `src/groups.ts:251-254`

*the `kind` discriminator of the union `ChangeGroupResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `written` | `src/groups.ts:252` |
| `refused` | `src/groups.ts:243` |

### `src/guide-doc.GuideDocLevel` — `src/guide-doc.ts:42`

*`z.enum` `GuideDocLevel` - a single declaring symbol*

*aliases* `GuideDocLevel` `src/guide-doc.ts:43`

| value | declared at |
|---|---|
| `global` | `src/guide-doc.ts:42` |
| `brand` | `src/guide-doc.ts:42` |
| `series` | `src/guide-doc.ts:42` |
| `video` | `src/guide-doc.ts:42` |

### `src/guide-doc.GuideDocAppliesTo.form` — `src/guide-doc.ts:46`

*`z.enum` `form` - a single declaring symbol*

| value | declared at |
|---|---|
| `story` | `src/guide-doc.ts:46` |
| `tutorial` | `src/guide-doc.ts:46` |
| `sales` | `src/guide-doc.ts:46` |

### `src/guide-doc.GuideDocAppliesTo.length` — `src/guide-doc.ts:47`

*`z.enum` `length` - a single declaring symbol*

| value | declared at |
|---|---|
| `short` | `src/guide-doc.ts:47` |
| `long` | `src/guide-doc.ts:47` |

### `src/guide-doc.GuideDocLayer` — `src/guide-doc.ts:53`

`canonical` = the owner's own words or rulings; `synthesis` = distilled from a corpus.

*`z.enum` `GuideDocLayer` - a single declaring symbol*

*aliases* `GuideDocLayer` `src/guide-doc.ts:54`

| value | declared at |
|---|---|
| `canonical` | `src/guide-doc.ts:53` |
| `synthesis` | `src/guide-doc.ts:53` |

### `src/guide-doc.GUIDE_REQUIRED` — `src/guide-doc.ts:78`

*`as const` array `GUIDE_REQUIRED`, typed from by `typeof GUIDE_REQUIRED[number]` - a single declaring symbol*

| value | declared at |
|---|---|
| `schema` | `src/guide-doc.ts:78` |
| `id` | `src/guide-doc.ts:78` |
| `label` | `src/guide-doc.ts:78` |
| `type` | `src/guide-doc.ts:78` |
| `level` | `src/guide-doc.ts:78` |
| `gist` | `src/guide-doc.ts:78` |

### `src/help.HelpScreenId` — `src/help.ts:9-17`

A screen that has a help sheet. Add one here, then give it groups in HELP_SCREENS.

*`z.enum` `HelpScreenId` - a single declaring symbol*

*aliases* `HelpScreenId` `src/help.ts:18`

| value | declared at |
|---|---|
| `viewer` | `src/help.ts:10` |
| `viewer-triage` | `src/help.ts:11` |
| `storypilot-listen` | `src/help.ts:12` |
| `storypilot-prep` | `src/help.ts:13` |
| `upload-wizard` | `src/help.ts:14` |
| `overlay-pilot` | `src/help.ts:15` |
| `broll-pilot` | `src/help.ts:16` |

### `src/identity.ProjectAspect` — `src/identity.ts:13`

The shape a project's videos are made for (David 2026-09-23, B584). Absent → `16:9`.

*`z.enum` `ProjectAspect` - a single declaring symbol*

*aliases* `ProjectAspect` `src/identity.ts:14`

| value | declared at |
|---|---|
| `16:9` | `src/identity.ts:13` |
| `9:16` | `src/identity.ts:13` |
| `1:1` | `src/identity.ts:13` |

### `src/identity.ProjectShape` — `src/identity.ts:23`

What the project is for — a HINT only, no behaviour yet (David 2026-09-23; brains `video-as-code/

*`z.enum` `ProjectShape` - a single declaring symbol*

*aliases* `ProjectShape` `src/identity.ts:24`

| value | declared at |
|---|---|
| `single` | `src/identity.ts:23` |
| `shorts` | `src/identity.ts:23` |
| `episodes` | `src/identity.ts:23` |

### `src/identity.WriteIdentityResult.kind` — `src/identity.ts:65-71`

*the `kind` discriminator of the union `WriteIdentityResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `written` | `src/identity.ts:66` |
| `refused` | `src/identity.ts:59` |

### `src/identity.AdoptIdentityResult[0].kind` — `src/identity.ts:181`

*`z.enum` `kind` - a single declaring symbol*

| value | declared at |
|---|---|
| `created` | `src/identity.ts:181` |
| `updated` | `src/identity.ts:181` |
| `kept` | `src/identity.ts:181` |

### `src/lifecycle.LifecycleVerb` — `src/lifecycle.ts:18`

The lifecycle verb contract (agent-drivable step 2, David 2026-09-23: "Do we have support for closing them down

*`z.enum` `LifecycleVerb` - a single declaring symbol*

*aliases* `LifecycleVerb` `src/lifecycle.ts:19`

| value | declared at |
|---|---|
| `status` | `src/lifecycle.ts:18` |
| `start` | `src/lifecycle.ts:18` |
| `stop` | `src/lifecycle.ts:18` |
| `restart` | `src/lifecycle.ts:18` |

### `src/locked-change.LockedRefusalReason` — `src/locked-change.ts:13-14`

The one locked read-modify-write behind a brand-level list file (a series, a group): under a lock beside the file,

*literal union type alias `LockedRefusalReason` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid-input` | `src/locked-change.ts:14` |
| `not-found` | `src/locked-change.ts:14` |
| `member-not-found` | `src/locked-change.ts:14` |
| `unusable-file` | `src/locked-change.ts:14` |
| `busy` | `src/locked-change.ts:14` |
| `io-error` | `src/locked-change.ts:14` |

### `src/locked-change.LockedChangeResult.kind` — `src/locked-change.ts:16-17`

*the `kind` discriminator of union type `LockedChangeResult` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `written` | `src/locked-change.ts:17` |
| `refused` | `src/locked-change.ts:17` |

### `src/machine.MachineSettingsResult.kind` — `src/machine.ts:32-40`

*the `kind` discriminator of `z.discriminatedUnion` `MachineSettingsResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `valid` | `src/machine.ts:34` |
| `invalid` | `src/results.ts:5` |

### `src/machine.MachineSettingsResult[kind=valid].source` — `src/machine.ts:36`

*`z.enum` `source` - a single declaring symbol*

| value | declared at |
|---|---|
| `file` | `src/machine.ts:36` |
| `default` | `src/machine.ts:36` |

### `src/mcp-server.Skew` — `src/mcp-server.ts:119`

*literal union type alias `Skew` - a single declaring symbol*

| value | declared at |
|---|---|
| `same` | `src/mcp-server.ts:119` |
| `differs` | `src/mcp-server.ts:119` |
| `unknown` | `src/mcp-server.ts:119` |

### `src/mcp-tools.McpToolOptions.interaction` — `src/mcp-tools.ts:43`

`confirmation-required` (default): verbs the manifest marks so prompt on every call. `none`: never.

*literal union type of `interaction` - a single declaring symbol*

| value | declared at |
|---|---|
| `confirmation-required` | `src/mcp-tools.ts:43` |
| `none` | `src/mcp-tools.ts:43` |

### `src/note-record.NoteKind` — `src/note-record.ts:30`

`note`: kept, never nags. `ask`: a to-do until done. `change`: written by the app when a record changes.

*`z.enum` `NoteKind` - a single declaring symbol*

*aliases* `NoteKind` `src/note-record.ts:31`

| value | declared at |
|---|---|
| `note` | `src/note-record.ts:30` |
| `ask` | `src/note-record.ts:30` |
| `change` | `src/note-record.ts:30` |

### `src/note-record.NoteChannel` — `src/note-record.ts:34`

How the words arrived.

*`z.enum` `NoteChannel` - a single declaring symbol*

*aliases* `NoteChannel` `src/note-record.ts:35`

| value | declared at |
|---|---|
| `ui` | `src/note-record.ts:34` |
| `chat` | `src/note-record.ts:34` |
| `voice` | `src/note-record.ts:34` |
| `agent` | `src/note-record.ts:34` |

### `src/note-record.NoteStatus` — `src/note-record.ts:38`

v1's written status (schema 1 lines only): `kept` (a note) · `open` / `done` (an ask). Superseded by `LifeState`.

*`z.enum` `NoteStatus` - a single declaring symbol*

*aliases* `NoteStatus` `src/note-record.ts:39`

| value | declared at |
|---|---|
| `kept` | `src/note-record.ts:38` |
| `open` | `src/note-record.ts:38` |
| `done` | `src/note-record.ts:38` |

### `src/note-record.LifeState` — `src/note-record.ts:45`

Where a record stands. `live`: relevant, agents read it (every record starts here). `done`: implemented. `used`:

*`z.enum` `LifeState` - a single declaring symbol*

*aliases* `LifeState` `src/note-record.ts:46`

| value | declared at |
|---|---|
| `live` | `src/note-record.ts:45` |
| `done` | `src/note-record.ts:45` |
| `used` | `src/note-record.ts:45` |
| `stale` | `src/note-record.ts:45` |
| `replaced` | `src/note-record.ts:45` |

### `src/note-record.NoteScope` — `src/note-record.ts:49`

`one` entity (`entityId`), `many` (`entityIds`), or an `aggregate` described by a query in words (`query`).

*`z.enum` `NoteScope` - a single declaring symbol*

*aliases* `NoteScope` `src/note-record.ts:50`

| value | declared at |
|---|---|
| `one` | `src/note-record.ts:49` |
| `many` | `src/note-record.ts:49` |
| `aggregate` | `src/note-record.ts:49` |

### `src/note-record.NoteForm` — `src/note-record.ts:129`

How `before` / `after` are held on a `change`. `full`: the values themselves. `excerpt`: two text excerpts

*`z.enum` `NoteForm` - a single declaring symbol*

*aliases* `NoteForm` `src/note-record.ts:130`

| value | declared at |
|---|---|
| `full` | `src/note-record.ts:129` |
| `excerpt` | `src/note-record.ts:129` |
| `keys` | `src/note-record.ts:129` |

### `src/note-record.NoteRecord.schema` — `src/note-record.ts:150`

*`z.union` of `z.literal`s `schema` - a single declaring symbol*

| value | declared at |
|---|---|
| `1` | `src/note-record.ts:150` |
| `2` | `src/note-record.ts:150` |

### `src/note-record.NoteRefusal` — `src/note-record.ts:484`

*`z.enum` `NoteRefusal` - members read through `NOTE_REFUSALS` (src/note-record.NOTE_REFUSALS) - a single declaring symbol*

*aliases* `NoteRefusal` `src/note-record.ts:485`

| value | declared at |
|---|---|
| `invalid-input` | `src/note-record.ts:477` |
| `io-error` | `src/note-record.ts:478` |
| `notes-busy` | `src/note-record.ts:479` |
| `note-not-found` | `src/note-record.ts:480` |
| `not-an-ask` | `src/note-record.ts:481` |
| `already-settled` | `src/note-record.ts:482` |

### `src/notes.AddNoteResult.kind` — `src/notes.ts:44-53`

*the `kind` discriminator of `z.discriminatedUnion` `AddNoteResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `written` | `src/notes.ts:45` |
| `refused` | `src/notes.ts:47` |

### `src/open-args.OpenArgName` — `src/open-args.ts:36`

*`z.enum` `OpenArgName` - a single declaring symbol*

*aliases* `OpenArgName` `src/open-args.ts:37`

| value | declared at |
|---|---|
| `brand` | `src/open-args.ts:36` |
| `project` | `src/open-args.ts:36` |
| `video` | `src/open-args.ts:36` |

### `src/open-context.OpenContextResult.kind` — `src/open-context.ts:16-30`

*the `kind` discriminator of `z.discriminatedUnion` `OpenContextResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `resolved` | `src/open-context.ts:17` |
| `missing` | `src/open-context.ts:19` |
| `unknown-brand` | `src/open-context.ts:20` |
| `no-brand-root` | `src/open-context.ts:21` |
| `project-refused` | `src/open-context.ts:22` |
| `video-invalid` | `src/open-context.ts:23` |
| `video-not-found` | `src/open-context.ts:25` |

### `src/openrpc.CallAnswer.ok` — `src/openrpc.ts:191`

*the `ok` discriminator of union type `CallAnswer` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `true` | `src/openrpc.ts:191` |
| `false` | `src/openrpc.ts:191` |

### `src/publish.PublishPiece` — `src/publish.ts:44`

*`z.enum` `PublishPiece` - members read through `PUBLISH_PIECES` (src/publish.PUBLISH_PIECES) - a single declaring symbol*

*aliases* `PublishPiece` `src/publish.ts:45`

| value | declared at |
|---|---|
| `video` | `src/publish.ts:34` |
| `audio` | `src/publish.ts:35` |
| `captions` | `src/publish.ts:36` |
| `thumbnail` | `src/publish.ts:37` |
| `title` | `src/publish.ts:38` |
| `description` | `src/publish.ts:39` |
| `chapters` | `src/publish.ts:40` |
| `studio` | `src/publish.ts:41` |
| `published` | `src/publish.ts:42` |

### `src/publish.PublishState` — `src/publish.ts:64`

Human vs AI must be visible (David 2026-10-05): `set` — a person's choice; `suggested` — an agent's choice (Tuber,

*`z.enum` `PublishState` - a single declaring symbol*

*aliases* `PublishState` `src/publish.ts:65`

| value | declared at |
|---|---|
| `set` | `src/publish.ts:64` |
| `suggested` | `src/publish.ts:64` |
| `inferred` | `src/publish.ts:64` |
| `default` | `src/publish.ts:64` |
| `missing` | `src/publish.ts:64` |
| `stale` | `src/publish.ts:64` |

### `src/publish.PUBLISH_RULES` — `src/publish.ts:78-84`

*`as const` object keys `PUBLISH_RULES`, typed from by `keyof typeof PUBLISH_RULES` - a single declaring symbol*

| value | declared at |
|---|---|
| `newest-export` | `src/publish.ts:79` |
| `audio-from-name` | `src/publish.ts:80` |
| `same-export-captions` | `src/publish.ts:81` |
| `ylo-launch` | `src/publish.ts:82` |
| `brand-default` | `src/publish.ts:83` |

### `src/publish.EditApp` — `src/publish.ts:91`

The apps with an edit document (`fli.<cut|edit|cast>.<video>.json`): FliCut writes `-cut` and `-audio-<treatment>`,

*`z.enum` `EditApp` - a single declaring symbol*

*aliases* `EditApp` `src/publish.ts:92`

| value | declared at |
|---|---|
| `flicut` | `src/publish.ts:91` |
| `fliedit` | `src/publish.ts:91` |
| `flicast` | `src/publish.ts:91` |

### `src/publish.PublishExport.kind` — `src/publish.ts:104`

*`z.enum` `kind` - a single declaring symbol*

| value | declared at |
|---|---|
| `cut` | `src/publish.ts:104` |
| `audio` | `src/publish.ts:104` |
| `overlay` | `src/publish.ts:104` |
| `part` | `src/publish.ts:104` |
| `edit` | `src/publish.ts:104` |
| `cast` | `src/publish.ts:104` |
| `legacy` | `src/publish.ts:104` |

### `src/publish.PublishRow.source` — `src/publish.ts:158`

*`z.enum` `source` - a single declaring symbol*

| value | declared at |
|---|---|
| `choice` | `src/publish.ts:158` |
| `rule` | `src/publish.ts:158` |
| `brand` | `src/publish.ts:158` |
| `ylo` | `src/publish.ts:158` |
| `none` | `src/publish.ts:158` |

### `src/publish.PUBLISH_PLATFORMS` — `src/publish.ts:702`

*`as const` array `PUBLISH_PLATFORMS`, typed from by `typeof PUBLISH_PLATFORMS[number]` - a single declaring symbol*

| value | declared at |
|---|---|
| `youtube` | `src/publish.ts:702` |
| `skool` | `src/publish.ts:702` |
| `other` | `src/publish.ts:702` |

### `src/publish.PublishedVideo.platform` — `src/publish.ts:711`

*`z.enum` `platform` - members read through `PUBLISH_PLATFORMS` (src/publish.PUBLISH_PLATFORMS) - a single declaring symbol*

| value | declared at |
|---|---|
| `youtube` | `src/publish.ts:702` |
| `skool` | `src/publish.ts:702` |
| `other` | `src/publish.ts:702` |

### `src/publisher.Outcome` — `src/publisher.ts:97`

*literal union type alias `Outcome` - a single declaring symbol*

| value | declared at |
|---|---|
| `sent` | `src/publisher.ts:97` |
| `refused` | `src/publisher.ts:97` |
| `unreachable` | `src/publisher.ts:97` |

### `src/recipe-paths.RecipePathProblem` — `src/recipe-paths.ts:15`

The ingest rule (workstream B ruling, 2026-10-05): **a recipe may only reference paths inside its own project.**

*`z.enum` `RecipePathProblem` - a single declaring symbol*

*aliases* `RecipePathProblem` `src/recipe-paths.ts:16`

| value | declared at |
|---|---|
| `absolute` | `src/recipe-paths.ts:15` |
| `home` | `src/recipe-paths.ts:15` |
| `file-url` | `src/recipe-paths.ts:15` |
| `escapes-project` | `src/recipe-paths.ts:15` |

### `src/recording-sets.SetRole` — `src/recording-sets.ts:28`

Recording sets (v0.38.0): one project holds several sets of takes instead of faking videos as chapters.

*`z.enum` `SetRole` - a single declaring symbol*

*aliases* `SetRole` `src/recording-sets.ts:29`

| value | declared at |
|---|---|
| `video` | `src/recording-sets.ts:28` |
| `part` | `src/recording-sets.ts:28` |

### `src/renders.ClearRendersResult.kind` — `src/renders.ts:121-134`

*the `kind` discriminator of the union `ClearRendersResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `cleared` | `src/renders.ts:123` |
| `refused` | `src/renders.ts:130` |

### `src/renders.ClearRendersResult[kind=refused].reason` — `src/renders.ts:131`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid-input` | `src/renders.ts:131` |
| `not-a-folder` | `src/renders.ts:131` |
| `io-error` | `src/renders.ts:131` |

### `src/resources.ResourceValue` — `src/resources.ts:31-40`

How a value is drawn. A new one is code (a renderer); everything else is data.

*`z.enum` `ResourceValue` - a single declaring symbol*

*aliases* `ResourceValue` `src/resources.ts:41`

| value | declared at |
|---|---|
| `text` | `src/resources.ts:32` |
| `url` | `src/resources.ts:33` |
| `path` | `src/resources.ts:34` |
| `image` | `src/resources.ts:35` |
| `list` | `src/resources.ts:36` |
| `chapters` | `src/resources.ts:37` |
| `ref` | `src/resources.ts:38` |
| `meta` | `src/resources.ts:39` |

### `src/resources.ResourceChoose` — `src/resources.ts:47`

How candidates of a kind are chosen: `one` — at most one `chosen` per video; `one+test` — that, plus any number

*`z.enum` `ResourceChoose` - a single declaring symbol*

*aliases* `ResourceChoose` `src/resources.ts:48`

| value | declared at |
|---|---|
| `none` | `src/resources.ts:47` |
| `one` | `src/resources.ts:47` |
| `one+test` | `src/resources.ts:47` |
| `published` | `src/resources.ts:47` |

### `src/resources.ResourceStatus` — `src/resources.ts:50`

*`z.enum` `ResourceStatus` - a single declaring symbol*

*aliases* `ResourceStatus` `src/resources.ts:51`

| value | declared at |
|---|---|
| `candidate` | `src/resources.ts:50` |
| `in-test` | `src/resources.ts:50` |
| `chosen` | `src/resources.ts:50` |
| `published` | `src/resources.ts:50` |
| `retired` | `src/resources.ts:50` |

### `src/resources.ResourceAudience` — `src/resources.ts:53`

*`z.enum` `ResourceAudience` - a single declaring symbol*

*aliases* `ResourceAudience` `src/resources.ts:54`

| value | declared at |
|---|---|
| `youtube` | `src/resources.ts:53` |
| `skool` | `src/resources.ts:53` |
| `internal` | `src/resources.ts:53` |

### `src/resources.WriteResourcesResult.kind` — `src/resources.ts:531-539`

*the `kind` discriminator of `z.discriminatedUnion` `WriteResourcesResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `written` | `src/resources.ts:532` |
| `refused` | `src/resources.ts:534` |

### `src/resources.WriteResourcesResult[kind=refused].reason` — `src/resources.ts:535`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid-input` | `src/resources.ts:535` |
| `io-error` | `src/resources.ts:535` |

### `src/results.InvalidFile.reason` — `src/results.ts:7`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `unreadable` | `src/results.ts:7` |
| `not-json` | `src/results.ts:7` |
| `schema` | `src/results.ts:7` |

### `src/results.readFileResult().kind` — `src/results.ts:19-21`

*the `kind` discriminator of the union `readFileResult()` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `valid` | `src/results.ts:14` |
| `invalid` | `src/results.ts:5` |

### `src/reveal.RevealResult.kind` — `src/reveal.ts:13-21`

*the `kind` discriminator of `z.discriminatedUnion` `RevealResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `revealed` | `src/reveal.ts:14` |
| `refused` | `src/reveal.ts:16` |

### `src/reveal.RevealResult[kind=refused].reason` — `src/reveal.ts:18`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `outside-roots` | `src/reveal.ts:18` |
| `not-found` | `src/reveal.ts:18` |
| `not-absolute` | `src/reveal.ts:18` |
| `failed` | `src/reveal.ts:18` |

### `src/series.Refusal.reason` — `src/series.ts:105`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid-input` | `src/series.ts:106` |
| `series-exists` | `src/series.ts:107` |
| `series-not-found` | `src/series.ts:108` |
| `member-not-found` | `src/series.ts:109` |
| `unusable-file` | `src/series.ts:110` |
| `busy` | `src/series.ts:111` |
| `io-error` | `src/series.ts:112` |

### `src/series.ChangeSeriesResult.kind` — `src/series.ts:118-121`

*the `kind` discriminator of the union `ChangeSeriesResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `written` | `src/series.ts:119` |
| `refused` | `src/series.ts:104` |

### `src/serve.ServeCaller.kind` — `src/serve.ts:100-112`

*the `kind` discriminator of union type `ServeCaller` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `direct` | `src/serve.ts:102` |
| `serve` | `src/serve.ts:104` |
| `refused` | `src/serve.ts:107` |

### `src/serve.ServeCaller[kind=refused].reason` — `src/serve.ts:108`

*literal union type of `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `funnel` | `src/serve.ts:108` |
| `no-login` | `src/serve.ts:108` |
| `not-listed` | `src/serve.ts:108` |

### `src/skill-source.SkillRule` — `src/skill-source.ts:36-45`

One source for a served skill: the manifest. The verb reference, the tool list and one block of `SKILL.md` are

*`z.enum` `SkillRule` - a single declaring symbol*

*aliases* `SkillRule` `src/skill-source.ts:46`

| value | declared at |
|---|---|
| `generated-stale` | `src/skill-source.ts:37` |
| `unknown-verb` | `src/skill-source.ts:38` |
| `alias-used` | `src/skill-source.ts:39` |
| `bad-example` | `src/skill-source.ts:40` |
| `raw-route` | `src/skill-source.ts:41` |
| `stamp-stale` | `src/skill-source.ts:42` |
| `frontmatter` | `src/skill-source.ts:43` |
| `too-big` | `src/skill-source.ts:44` |

### `src/tell.TellOutcome` — `src/tell.ts:100`

*`z.enum` `TellOutcome` - a single declaring symbol*

*aliases* `TellOutcome` `src/tell.ts:101`

| value | declared at |
|---|---|
| `confirmed` | `src/tell.ts:100` |
| `typed-unconfirmed` | `src/tell.ts:100` |
| `refused` | `src/tell.ts:100` |

### `src/tell.TellNoteOptions.kind` — `src/tell.ts:114`

`note` by default.

*literal union type of `kind` - a single declaring symbol*

| value | declared at |
|---|---|
| `note` | `src/tell.ts:114` |
| `ask` | `src/tell.ts:114` |

### `src/testing.TroubleMode` — `src/testing.ts:275`

*literal union type alias `TroubleMode` - a single declaring symbol*

| value | declared at |
|---|---|
| `down` | `src/testing.ts:275` |
| `slow` | `src/testing.ts:275` |
| `error` | `src/testing.ts:275` |

### `src/transport.JklKey` — `src/transport.ts:27`

*literal union type alias `JklKey` - a single declaring symbol*

| value | declared at |
|---|---|
| `J` | `src/transport.ts:27` |
| `K` | `src/transport.ts:27` |
| `L` | `src/transport.ts:27` |

### `src/transport.ShuttleAction` — `src/transport.ts:45`

*literal union type alias `ShuttleAction` - a single declaring symbol*

| value | declared at |
|---|---|
| `togglePlay` | `src/transport.ts:45` |
| `playForward` | `src/transport.ts:45` |
| `playBackward` | `src/transport.ts:45` |
| `stop` | `src/transport.ts:45` |

### `src/video-file.VideoFileKind` — `src/video-file.ts:25`

*`z.enum` `VideoFileKind` - a single declaring symbol*

*aliases* `VideoFileKind` `src/video-file.ts:26`

| value | declared at |
|---|---|
| `cut` | `src/video-file.ts:25` |
| `audio` | `src/video-file.ts:25` |
| `overlay` | `src/video-file.ts:25` |
| `part` | `src/video-file.ts:25` |
| `edit` | `src/video-file.ts:25` |
| `cast` | `src/video-file.ts:25` |

### `src/video-file.WholeVideoApp` — `src/video-file.ts:32`

The apps that make a whole video (v0.26.0): FliCut (`-cut`, `-audio-…`), FliEdit (`-edit`), FliCast (`-cast`) and

*`z.enum` `WholeVideoApp` - a single declaring symbol*

*aliases* `WholeVideoApp` `src/video-file.ts:33`

| value | declared at |
|---|---|
| `flicut` | `src/video-file.ts:32` |
| `fliedit` | `src/video-file.ts:32` |
| `flicast` | `src/video-file.ts:32` |
| `flistudio` | `src/video-file.ts:32` |

### `src/video-file.VideoPart` — `src/video-file.ts:36`

Which section of a video a `part` file is. A closed set: `<name>-part-<intro|body|outro>`.

*`z.enum` `VideoPart` - a single declaring symbol*

*aliases* `VideoPart` `src/video-file.ts:37`

| value | declared at |
|---|---|
| `intro` | `src/video-file.ts:36` |
| `body` | `src/video-file.ts:36` |
| `outro` | `src/video-file.ts:36` |

### `src/video-file.VideoFile.kind` — `src/video-file.ts:39-46`

*the `kind` discriminator of `z.discriminatedUnion` `VideoFile` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `cut` | `src/video-file.ts:40` |
| `audio` | `src/video-file.ts:41` |
| `overlay` | `src/video-file.ts:42` |
| `part` | `src/video-file.ts:43` |
| `edit` | `src/video-file.ts:44` |
| `cast` | `src/video-file.ts:45` |

### `src/video-file.RetiredVideoTag` — `src/video-file.ts:57`

Tags a file name may still carry from before a ruling retired them (R11: `-final`). Read, never written.

*`z.enum` `RetiredVideoTag` - a single declaring symbol*

*aliases* `RetiredVideoTag` `src/video-file.ts:58`

| value | declared at |
|---|---|
| `final` | `src/video-file.ts:57` |

### `src/video-file.ParsedVideoFile.kind` — `src/video-file.ts:70`

*the `kind` discriminator of the union `ParsedVideoFile` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `cut` | `src/video-file.ts:40` |
| `audio` | `src/video-file.ts:41` |
| `overlay` | `src/video-file.ts:42` |
| `part` | `src/video-file.ts:43` |
| `edit` | `src/video-file.ts:44` |
| `cast` | `src/video-file.ts:45` |
| `legacy` | `src/video-file.ts:63` |
| `unknown-kind` | `src/video-file.ts:50` |

### `src/whole-video.MAKERS` — `src/whole-video.ts:32-36`

*`as const` object keys `MAKERS`, typed from by `keyof typeof MAKERS` - a single declaring symbol*

| value | declared at |
|---|---|
| `flicut` | `src/whole-video.ts:33` |
| `fliedit` | `src/whole-video.ts:34` |
| `flicast` | `src/whole-video.ts:35` |

### `src/words.WordLevel` — `src/words.ts:25`

*`z.enum` `WordLevel` - a single declaring symbol*

*aliases* `WordLevel` `src/words.ts:26`

| value | declared at |
|---|---|
| `global` | `src/words.ts:25` |
| `brand` | `src/words.ts:25` |
| `project` | `src/words.ts:25` |

### `src/words.WordKind` — `src/words.ts:52`

*`z.enum` `WordKind` - a single declaring symbol*

*aliases* `WordKind` `src/words.ts:53`

| value | declared at |
|---|---|
| `name` | `src/words.ts:52` |
| `rule` | `src/words.ts:52` |
| `filler` | `src/words.ts:52` |

### `src/words.WordInput.kind` — `src/words.ts:72-91`

*the `kind` discriminator of `z.discriminatedUnion` `WordInput` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `name` | `src/words.ts:74` |
| `rule` | `src/words.ts:83` |
| `filler` | `src/words.ts:85` |
| `off` | `src/words.ts:90` |

### `src/words.WordRef.kind` — `src/words.ts:95`

*`z.enum` `kind` - a single declaring symbol*

| value | declared at |
|---|---|
| `name` | `src/words.ts:95` |
| `rule` | `src/words.ts:95` |
| `filler` | `src/words.ts:95` |
| `off` | `src/words.ts:95` |

### `src/words.WriteWordsResult.kind` — `src/words.ts:287-295`

*the `kind` discriminator of `z.discriminatedUnion` `WriteWordsResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `written` | `src/words.ts:288` |
| `refused` | `src/words.ts:290` |

### `src/words.WriteWordsResult[kind=refused].reason` — `src/words.ts:291`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid-input` | `src/words.ts:291` |
| `io-error` | `src/words.ts:291` |

### `src/words.ChangeWordsResult.kind` — `src/words.ts:320-332`

*the `kind` discriminator of `z.discriminatedUnion` `ChangeWordsResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `written` | `src/words.ts:321` |
| `refused` | `src/words.ts:323` |

### `src/words.ChangeWordsResult[kind=refused].reason` — `src/words.ts:328`

*`z.enum` `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid-input` | `src/words.ts:328` |
| `io-error` | `src/words.ts:328` |
| `unusable-file` | `src/words.ts:328` |
| `not-found` | `src/words.ts:328` |
| `busy` | `src/words.ts:328` |

### `src/youtube.SyncYouTubeResult.kind` — `src/youtube.ts:458-462`

*the `kind` discriminator of the union `SyncYouTubeResult` - each value declared by a `z.literal` in one variant*

| value | declared at |
|---|---|
| `synced` | `src/youtube.ts:459` |
| `failed` | `src/youtube.ts:460` |
| `busy` | `src/youtube.ts:461` |

## Closed sets — derived (no declaring symbol)

Each set below was read out of the real authority — control flow, membership tests, dispatch tables — because nothing declares it. **Correct as of this commit and fragile after it.** Each carries the refactor that would make it declared.

### `src/classify.ASSEMBLY_FOLDERS` — `src/classify.ts:72`

*module constant `ASSEMBLY_FOLDERS` used in a `.includes()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `first-edit` | `src/classify.ts:72` |
| `edit` | `src/classify.ts:72` |

> **REFACTOR (minor): `ASSEMBLY_FOLDERS` at src/classify.ts:72 names the set but does not type it. A z.enum or `as const` + `typeof ASSEMBLY_FOLDERS[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/classify.LEGACY_FOLDERS` — `src/classify.ts:75-82`

*module constant `LEGACY_FOLDERS` used in a `.includes()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `first-edit` | `src/classify.ts:76` |
| `edits` | `src/classify.ts:77` |
| `edit-1st` | `src/classify.ts:78` |
| `final` | `src/classify.ts:79` |
| `pipeline` | `src/classify.ts:80` |
| `animation` | `src/classify.ts:81` |

> **REFACTOR (minor): `LEGACY_FOLDERS` at src/classify.ts:75 names the set but does not type it. A z.enum or `as const` + `typeof LEGACY_FOLDERS[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/classify.MOTION_MACHINERY` — `src/classify.ts:146-153`

*module constant `MOTION_MACHINERY` used in a `.includes()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `out` | `src/classify.ts:147` |
| `.cache` | `src/classify.ts:148` |
| `.transcode-cache` | `src/classify.ts:149` |
| `dist` | `src/classify.ts:150` |
| `build` | `src/classify.ts:151` |
| `node_modules` | `src/classify.ts:152` |

> **REFACTOR (minor): `MOTION_MACHINERY` at src/classify.ts:146 names the set but does not type it. A z.enum or `as const` + `typeof MOTION_MACHINERY[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/conversations.AT_PROMPT_STATUSES` — `src/conversations.ts:94`

*module constant `AT_PROMPT_STATUSES` used in a `.includes()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `idle` | `src/conversations.ts:94` |
| `shell` | `src/conversations.ts:94` |

> **REFACTOR (minor): `AT_PROMPT_STATUSES` at src/conversations.ts:94 names the set but does not type it. A z.enum or `as const` + `typeof AT_PROMPT_STATUSES[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/describe.type (switch)` — `src/describe.ts:217`

*`switch` on `type` - its type is not a literal union, no enum, no z.enum*

| value | read from |
|---|---|
| `string` | `src/describe.ts:218` |
| `number` | `src/describe.ts:220` |
| `integer` | `src/describe.ts:221` |
| `boolean` | `src/describe.ts:223` |
| `null` | `src/describe.ts:225` |
| `array` | `src/describe.ts:227` |

> **REFACTOR: `type` is a closed set enforced only by control flow at src/describe.ts:217. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.**

### `src/fs-utils.NO_HARD_LINKS` — `src/fs-utils.ts:44`

*module constant `NO_HARD_LINKS` used in a `.has()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `EPERM` | `src/fs-utils.ts:44` |
| `ENOTSUP` | `src/fs-utils.ts:44` |
| `EOPNOTSUPP` | `src/fs-utils.ts:44` |
| `ENOSYS` | `src/fs-utils.ts:44` |
| `EXDEV` | `src/fs-utils.ts:44` |

> **REFACTOR (minor): `NO_HARD_LINKS` at src/fs-utils.ts:44 names the set but does not type it. A z.enum or `as const` + `typeof NO_HARD_LINKS[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/mcp-server.CACHEABLE` — `src/mcp-server.ts:105-112`

*module constant `CACHEABLE` used in a `.has()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `server/discover` | `src/mcp-server.ts:106` |
| `tools/list` | `src/mcp-server.ts:107` |
| `skills/list` | `src/mcp-server.ts:108` |
| `skills/get` | `src/mcp-server.ts:109` |
| `resources/list` | `src/mcp-server.ts:110` |
| `resources/read` | `src/mcp-server.ts:111` |

> **REFACTOR (minor): `CACHEABLE` at src/mcp-server.ts:105 names the set but does not type it. A z.enum or `as const` + `typeof CACHEABLE[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/mcp-server.method (switch)` — `src/mcp-server.ts:362`

*`switch` on `method` - its type is not a literal union, no enum, no z.enum*

| value | read from |
|---|---|
| `server/discover` | `src/mcp-server.ts:363` |
| `tools/list` | `src/mcp-server.ts:372` |
| `tools/call` | `src/mcp-server.ts:374` |
| `skills/list` | `src/mcp-server.ts:376` |
| `skills/get` | `src/mcp-server.ts:378` |
| `resources/list` | `src/mcp-server.ts:383` |
| `resources/read` | `src/mcp-server.ts:391` |

> **REFACTOR: `method` is a closed set enforced only by control flow at src/mcp-server.ts:362. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.**

### `src/publish.LIVE` — `src/publish.ts:216`

*module constant `LIVE` used in a `.has()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `chosen` | `src/publish.ts:216` |
| `published` | `src/publish.ts:216` |

> **REFACTOR (minor): `LIVE` at src/publish.ts:216 names the set but does not type it. A z.enum or `as const` + `typeof LIVE[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/publisher.LOOPBACK_HOSTS` — `src/publisher.ts:63`

*module constant `LOOPBACK_HOSTS` used in a `.has()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `127.0.0.1` | `src/publisher.ts:63` |
| `[::1]` | `src/publisher.ts:63` |
| `localhost` | `src/publisher.ts:63` |

> **REFACTOR (minor): `LOOPBACK_HOSTS` at src/publisher.ts:63 names the set but does not type it. A z.enum or `as const` + `typeof LOOPBACK_HOSTS[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/publisher.NOT_THERE` — `src/publisher.ts:100`

*module constant `NOT_THERE` used in a `.has()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `404` | `src/publisher.ts:100` |
| `408` | `src/publisher.ts:100` |
| `429` | `src/publisher.ts:100` |

> **REFACTOR (minor): `NOT_THERE` at src/publisher.ts:100 names the set but does not type it. A z.enum or `as const` + `typeof NOT_THERE[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/recipe-paths.SKIP` — `src/recipe-paths.ts:77`

*module constant `SKIP` used in a `.has()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `node_modules` | `src/recipe-paths.ts:77` |
| `.cache` | `src/recipe-paths.ts:77` |
| `out` | `src/recipe-paths.ts:77` |
| `-renders` | `src/recipe-paths.ts:77` |
| `-trash` | `src/recipe-paths.ts:77` |

> **REFACTOR (minor): `SKIP` at src/recipe-paths.ts:77 names the set but does not type it. A z.enum or `as const` + `typeof SKIP[number]` would make a wrong value a static error rather than a runtime miss.**

### `src/skill-files.NOT_SERVED` — `src/skill-files.ts:13`

*module constant `NOT_SERVED` used in a `.has()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `skill.config.json` | `src/skill-files.ts:11` |
| `skill.lock.json` | `src/skill-files.ts:12` |

> **REFACTOR (minor): `NOT_SERVED` at src/skill-files.ts:13 names the set but does not type it. A z.enum or `as const` + `typeof NOT_SERVED[number]` would make a wrong value a static error rather than a runtime miss.**

## Declared constants

| constant | value in code | declared at |
|---|---|---|
| `src/describe.DESCRIBE_SCHEMA` | `describe/1` | `src/describe.ts:21` |
| `src/event-schema.TOOL_EVENT_SCHEMA` | `tool-event/1` | `src/event-schema.ts:9` |
| `src/event-schema.OWNER_ANNOUNCE_SCHEMA` | `owner-announce/1` | `src/event-schema.ts:129` |
| `src/gitignore-rules.GITIGNORE_BASE_VERSION` | `2` | `src/gitignore-rules.ts:19` |
| `src/guide-doc.GUIDE_SCHEMA` | `storypilot.guide/1` | `src/guide-doc.ts:20` |
| `src/mcp-server.MCP_PROTOCOL_VERSION` | `2026-07-28` | `src/mcp-server.ts:22` |
| `src/mcp-server.META_VERSION` | `io.modelcontextprotocol/protocolVersion` | `src/mcp-server.ts:38` |
| `src/usage.USAGE_SCHEMA` | `usage/1` | `src/usage.ts:20` |

> These are what the **code** says. This mirror does not read the data on disk, so a disagreement between the two is still invisible here.

## Shapes

### `src/announce.AnnounceOptions` — interface — `src/announce.ts:15-26`

| field | type | default | at | note |
|---|---|---|---|---|
| `url` | `?: string` | — | `src/announce.ts:17` | Tool Trail's base address. Default `FLI_TOOLTRAIL_URL`, else port 7186 on this Mac. |
| `allowRemote` | `?: boolean` | — | `src/announce.ts:19` | Accept an address that is not on this Mac. For tests only. |
| `timeoutMs` | `?: number` | — | `src/announce.ts:20` |  |
| `intervalMs` | `?: number` | — | `src/announce.ts:22` | Time between repeats. Default 60 s; 0 announces once. |
| `signal` | `?: AbortSignal → AbortSignal (@types/node)` | — | `src/announce.ts:24` | Abort it when the door closes: the repeats stop. |
| `env` | `?: Readonly<Record<string, string \| undefined>>` | — | `src/announce.ts:25` |  |

### `src/api-page.ApiPageOptions` — interface — `src/api-page.ts:16-55`

The self-describing surface as ONE served HTML page (agent-drivable step 2). Two modes from one renderer:

| field | type | default | at | note |
|---|---|---|---|---|
| `console` | `?: { /** Same-origin JSON-RPC endpoint, e.g. `/api/rpc`. */ rpcPath: string; /** Principal the console fires as; an agent name shows the fence…` | — | `src/api-page.ts:18` | Present → the console; absent → the read-only reference. |
| `otherPage` | `?: { href: string; label: string }` | — | `src/api-page.ts:43` | A link back to the other mode (reference ↔ console). |
| `surface` | `?: { /** When the bytes were generated (ISO date) — shown on a snapshot. */ generatedAt?: string; /** Where a reader of the read-only copy goe…` | — | `src/api-page.ts:49` | The "which copy am I reading" banner. Set → the page works out at load whether it is the in-app console (a bridge |

### `src/api-page.ApiPageOptions.console` — type — `src/api-page.ts:18-41`

| field | type | default | at | note |
|---|---|---|---|---|
| `rpcPath` | `string` | — | `src/api-page.ts:20` | Same-origin JSON-RPC endpoint, e.g. `/api/rpc`. |
| `principal` | `?: string` | — | `src/api-page.ts:22` | Principal the console fires as; an agent name shows the fence working. Default `agent:console`. |
| `tokenPath` | `?: string` | — | `src/api-page.ts:24` | Same-origin GET answering `{ token }`, when the door needs a bearer token and there is no bridge. |
| `dryRun` | `?: boolean` | — | `src/api-page.ts:29` | Show a "Dry run" box. Ticked, a call goes as `window.fliConsole.call(method, params, { dryRun: true })` or with |
| `dryRunDefault` | `?: boolean` | — | `src/api-page.ts:34` | Tick the dry-run box from the start (needs `dryRun`). A console whose readers are finding out what a verb does |
| `undoBy` | `?: string` | — | `src/api-page.ts:40` | The app's undo-by-principal verb, e.g. `history.undoBy`. Set → an applied (not dry-run) write that succeeded |

### `src/api-page.ApiPageOptions.otherPage` — type — `src/api-page.ts:43`

| field | type | default | at |
|---|---|---|---|
| `href` | `string` | — | `src/api-page.ts:43` |
| `label` | `string` | — | `src/api-page.ts:43` |

### `src/api-page.ApiPageOptions.surface` — type — `src/api-page.ts:49-54`

| field | type | default | at | note |
|---|---|---|---|---|
| `generatedAt` | `?: string` | — | `src/api-page.ts:51` | When the bytes were generated (ISO date) — shown on a snapshot. |
| `consoleHint` | `?: string` | — | `src/api-page.ts:53` | Where a reader of the read-only copy goes to fire a verb, e.g. "Help → Capability console… in FliEdit". |

### `src/app-file.AppName` — zod-scalar — `src/app-file.ts:15-18`

`z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'app must be kebab-case').refine((app) => app !== 'brand', 'app "brand" is reserved for fli.…`

### `src/app-file.AppSubject` — zod-scalar — `src/app-file.ts:19-24`

`z.string().regex(/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/, 'subject must be letters, digits, _ or -, with single dots between words')`

### `src/app-file.AppFile` — zod-object — `src/app-file.ts:26-31`

*aliases* `AppFile` `src/app-file.ts:32`

| field | type | default | at |
|---|---|---|---|
| `app` | `AppName → src/app-file.AppName` | — | `src/app-file.ts:27` |
| `subject` | `AppSubject.optional() → src/app-file.AppSubject` | — | `src/app-file.ts:27` |

### `src/brand-folders.BrandSettingsFolder` — zod-object — `src/brand-folders.ts:19-26`

*aliases* `BrandSettingsFolder` `src/brand-folders.ts:27`

| field | type | default | at | note |
|---|---|---|---|---|
| `folder` | `z.string().startsWith('-')` | — | `src/brand-folders.ts:21` | The folder name, with its leading `-`. |
| `owner` | `z.string().min(1)` | — | `src/brand-folders.ts:23` | Who writes and reads it. |
| `contents` | `z.string().min(1)` | — | `src/brand-folders.ts:25` | What it holds. |

### `src/brand-folders.BrandPackCandidate` — zod-object — `src/brand-folders.ts:61-64`

*aliases* `BrandPackCandidate` `src/brand-folders.ts:65`

| field | type | default | at |
|---|---|---|---|
| `path` | `z.string()` | — | `src/brand-folders.ts:62` |
| `from` | `z.enum(['brand-repo', 'user-config'])` | — | `src/brand-folders.ts:63` |

### `src/brand-settings.TranscriptionChoice` — zod-object — `src/brand-settings.ts:16-21`

A level's transcription providers (FliTools reads them: global `flitools.json` → brand `fli.brand.json` → project

*aliases* `TranscriptionChoice` `src/brand-settings.ts:22`

| field | type | default | at | note |
|---|---|---|---|---|
| `fast` | `z.string().min(1).optional()` | — | `src/brand-settings.ts:18` | Pass 1 (fast): `auto`, `groq-whisper`, `mlx-whisper`, … |
| `editGrade` | `z.string().min(1).optional()` | — | `src/brand-settings.ts:20` | Pass 2 (edit-grade): `crisperwhisper`, `elevenlabs`, `off`, … |

### `src/brand-settings.BrandPublishSettings` — zod-object — `src/brand-settings.ts:30-40`

The brand's publishing settings, authored by the brand (CTAs, affiliates, legal…). Moved verbatim from FliHub's

*aliases* `BrandPublishSettings` `src/brand-settings.ts:41`

| field | type | default | at |
|---|---|---|---|
| `brand` | `z.looseObject({}).optional()` | — | `src/brand-settings.ts:31` |
| `socialLinks` | `z.record(z.string(), z.string()).optional()` | — | `src/brand-settings.ts:32` |
| `ctas` | `z.record(z.string(), z.looseObject({ label: z.string(), url: z.string() })).optional()` | — | `src/brand-settings.ts:33` |
| `affiliates` | `z.array(z.looseObject({ name: z.string(), url: z.string(), active: z.boolean().optional() })).optional()` | — | `src/brand-settings.ts:34` |
| `playlists` | `z.record(z.string(), z.string()).optional()` | — | `src/brand-settings.ts:37` |
| `descriptionTemplate` | `z.looseObject({}).optional()` | — | `src/brand-settings.ts:38` |
| `_meta` | `z.looseObject({}).optional()` | — | `src/brand-settings.ts:39` |

### `src/brand-settings.BrandPublishSettings.brand` — zod-object — `src/brand-settings.ts:31`

*No annotated fields found — this shape declares its fields elsewhere.*

### `src/brand-settings.BrandPublishSettings.affiliates[]` — zod-object — `src/brand-settings.ts:34`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/brand-settings.ts:35` |
| `url` | `z.string()` | — | `src/brand-settings.ts:35` |
| `active` | `z.boolean().optional()` | — | `src/brand-settings.ts:35` |

### `src/brand-settings.BrandPublishSettings.descriptionTemplate` — zod-object — `src/brand-settings.ts:38`

*No annotated fields found — this shape declares its fields elsewhere.*

### `src/brand-settings.BrandPublishSettings._meta` — zod-object — `src/brand-settings.ts:39`

*No annotated fields found — this shape declares its fields elsewhere.*

### `src/brand-settings.BrandYouTubeSettings` — zod-object — `src/brand-settings.ts:47-52`

The brand's YouTube choices, made by a person. Playlist **ids**; titles come from the YouTube mirror. Everything YouTube

*aliases* `BrandYouTubeSettings` `src/brand-settings.ts:53`

| field | type | default | at | note |
|---|---|---|---|---|
| `activePlaylists` | `z.array(z.string().min(1)).default([])` | `[]` | `src/brand-settings.ts:49` | The playlists this brand uses: offered in Launch, shown first on the brand's YouTube page. |
| `defaultPlaylists` | `z.array(z.string().min(1)).default([])` | `[]` | `src/brand-settings.ts:51` | The brand's usual picks, pre-ticked for a new video. |

### `src/brand-settings.BrandStudioDefaults` — zod-object — `src/brand-settings.ts:59-67`

The YouTube Studio defaults a new video starts with (category, audience, language, the AI-use and paid-promotion

*aliases* `BrandStudioDefaults` `src/brand-settings.ts:68`

| field | type | default | at | note |
|---|---|---|---|---|
| `category` | `z.string().min(1).optional()` | — | `src/brand-settings.ts:60` |  |
| `audience` | `z.string().min(1).optional()` | — | `src/brand-settings.ts:61` |  |
| `language` | `z.string().min(1).optional()` | — | `src/brand-settings.ts:62` |  |
| `aiUse` | `z.boolean().optional()` | — | `src/brand-settings.ts:64` | Studio 'AI use' default (altered or synthetic content); absent → undecided, the app never guesses. |
| `paidPromotion` | `z.boolean().optional()` | — | `src/brand-settings.ts:66` | Studio 'Paid promotion' default; absent → undecided, the app never guesses. |

### `src/brand-settings.BrandResearchSettings` — zod-object — `src/brand-settings.ts:75-80`

The brand's research switches (FliStudio `research.*`, docs/briefs/research-keywords-build-brief.md). Sources that

*aliases* `BrandResearchSettings` `src/brand-settings.ts:81`

| field | type | default | at | note |
|---|---|---|---|---|
| `autocomplete` | `z.boolean().optional()` | — | `src/brand-settings.ts:77` | YouTube autocomplete (undocumented endpoint). Absent → on. |
| `allowUnofficial` | `z.boolean().optional()` | — | `src/brand-settings.ts:79` | Unofficial sources that are off by default (Google Trends, YouTube filter). Absent → off. |

### `src/brand-settings.BrandSettings` — zod-object — `src/brand-settings.ts:83-104`

*aliases* `BrandSettings` `src/brand-settings.ts:105`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.literal(1)` | — | `src/brand-settings.ts:84` |  |
| `brand` | `z.string().min(1)` | — | `src/brand-settings.ts:85` |  |
| `colour` | `z.string().regex(/^#(?:[0-9a-fA-F]{3}\|[0-9a-fA-F]{6})$/, 'colour must be a hex colour (#rgb or #rrggbb)')` | — | `src/brand-settings.ts:86` |  |
| `transcription` | `TranscriptionChoice.optional() → src/brand-settings.TranscriptionChoice` | — | `src/brand-settings.ts:90` | The brand's transcription providers, over the suite default; absent → the suite default. |
| `gitignore` | `z.array(GitignoreOverlayRule).optional() → src/gitignore-rules.GitignoreOverlayRule` | — | `src/brand-settings.ts:95` | The brand's own `.gitignore` rules, on top of the base `gitignore.render` generates (`broll/` clips, a recipe's |
| `publish` | `BrandPublishSettings.optional() → src/brand-settings.BrandPublishSettings` | — | `src/brand-settings.ts:97` | Publishing settings (CTAs, affiliates, legal…); optional, so older readers are unaffected. |
| `youtube` | `BrandYouTubeSettings.optional() → src/brand-settings.BrandYouTubeSettings` | — | `src/brand-settings.ts:99` | The brand's YouTube playlist choices. |
| `studioDefaults` | `BrandStudioDefaults.optional() → src/brand-settings.BrandStudioDefaults` | — | `src/brand-settings.ts:101` | YouTube Studio defaults for a new video. |
| `research` | `BrandResearchSettings.optional() → src/brand-settings.BrandResearchSettings` | — | `src/brand-settings.ts:103` | Which research sources the brand allows. |

### `src/brand-settings.WriteBrandSettingsResult` — zod-union on `kind` — `src/brand-settings.ts:118-126`

*aliases* `WriteBrandSettingsResult` `src/brand-settings.ts:127`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `z.object({ kind: z.literal('written'), path: z.string() })` | — | `src/brand-settings.ts:119` |
| `refused` | `z.object({ kind: z.literal('refused'), reason: z.enum(['invalid-input', 'io-error']), path: z.string(), message: z.string() })` | — | `src/brand-settings.ts:121` |

### `src/brand-settings.WriteBrandSettingsResult[kind=written]` — zod-object — `src/brand-settings.ts:119`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('written')` | — | `src/brand-settings.ts:119` |
| `path` | `z.string()` | — | `src/brand-settings.ts:119` |

### `src/brand-settings.WriteBrandSettingsResult[kind=refused]` — zod-object — `src/brand-settings.ts:120-125`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/brand-settings.ts:121` |
| `reason` | `z.enum(['invalid-input', 'io-error'])` | — | `src/brand-settings.ts:122` |
| `path` | `z.string()` | — | `src/brand-settings.ts:123` |
| `message` | `z.string()` | — | `src/brand-settings.ts:124` |

### `src/brand-settings.UpdateBrandSettingsResult` — zod-union on `kind` — `src/brand-settings.ts:152-170`

*aliases* `UpdateBrandSettingsResult` `src/brand-settings.ts:171`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `z.object({ kind: z.literal('written'), path: z.string(), settings: BrandSettings, /** `brandSettingsVersion` of what was written: the versi… → src/brand-settings.BrandSettings` | — | `src/brand-settings.ts:154` |
| `refused` | `z.object({ kind: z.literal('refused'), /** * `unusable-file`: `fli.brand.json` exists but does not read as BrandSettings — never overwritte…` | — | `src/brand-settings.ts:161` |

### `src/brand-settings.UpdateBrandSettingsResult[kind=written]` — zod-object — `src/brand-settings.ts:153-159`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.literal('written')` | — | `src/brand-settings.ts:154` |  |
| `path` | `z.string()` | — | `src/brand-settings.ts:155` |  |
| `settings` | `BrandSettings → src/brand-settings.BrandSettings` | — | `src/brand-settings.ts:156` |  |
| `version` | `z.string()` | — | `src/brand-settings.ts:158` | `brandSettingsVersion` of what was written: the version a caller hands back on its next write. |

### `src/brand-settings.UpdateBrandSettingsResult[kind=refused]` — zod-object — `src/brand-settings.ts:160-169`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/brand-settings.ts:161` |  |
| `reason` | `z.enum(['invalid-input', 'io-error', 'unusable-file', 'busy'])` | — | `src/brand-settings.ts:166` | `unusable-file`: `fli.brand.json` exists but does not read as BrandSettings — never overwritten, fix it by hand. |
| `path` | `z.string()` | — | `src/brand-settings.ts:167` |  |
| `message` | `z.string()` | — | `src/brand-settings.ts:168` |  |

### `src/brand-settings.UpdateBrandSettingsOptions` — interface — `src/brand-settings.ts:173-178`

| field | type | default | at | note |
|---|---|---|---|---|
| `waitMs` | `?: number` | — | `src/brand-settings.ts:175` | How long to wait for another writer's lock (default 3 s). |
| `staleMs` | `?: number` | — | `src/brand-settings.ts:177` | A lock older than this is a crashed writer's and is broken (default 10 s). |

### `src/brands.Brand` — zod-object — `src/brands.ts:9-17`

A brand from the registry (R6, R29). Only the fields the Fli apps need; the rest of the entry is ignored.

*aliases* `Brand` `src/brands.ts:18`

| field | type | default | at | note |
|---|---|---|---|---|
| `key` | `z.string().min(1)` | — | `src/brands.ts:11` | The `brands.json` key: the join key across registries. |
| `name` | `z.string().min(1)` | — | `src/brands.ts:12` |  |
| `shortcut` | `z.string().optional()` | — | `src/brands.ts:13` |  |
| `type` | `z.string().optional()` | — | `src/brands.ts:14` |  |
| `videoProjects` | `z.string().optional()` | — | `src/brands.ts:16` | `locations.video_projects` exactly as the registry holds it (before the A5 rewrite). |

### `src/brands.RegistryEntry` — zod-object — `src/brands.ts:20-25`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string().min(1)` | — | `src/brands.ts:21` |
| `shortcut` | `z.string().optional()` | — | `src/brands.ts:22` |
| `type` | `z.string().optional()` | — | `src/brands.ts:23` |
| `locations` | `z.looseObject({ video_projects: z.string().min(1).optional() }).optional()` | — | `src/brands.ts:24` |

### `src/brands.RegistryEntry.locations` — zod-object — `src/brands.ts:24`

| field | type | default | at |
|---|---|---|---|
| `video_projects` | `z.string().min(1).optional()` | — | `src/brands.ts:24` |

### `src/brands.BrandsFile` — zod-object — `src/brands.ts:28`

The top level of `~/.config/appydave/brands.json`. Entries are checked one by one (see `readBrands`).

*aliases* `BrandsFile` `src/brands.ts:29`

| field | type | default | at |
|---|---|---|---|
| `brands` | `z.record(z.string(), z.unknown())` | — | `src/brands.ts:28` |

### `src/brands.SkippedBrand` — zod-object — `src/brands.ts:32`

A registry entry `readBrands` could not use, and why.

*aliases* `SkippedBrand` `src/brands.ts:33`

| field | type | default | at |
|---|---|---|---|
| `key` | `z.string()` | — | `src/brands.ts:32` |
| `issues` | `z.array(z.string())` | — | `src/brands.ts:32` |

### `src/brands.BrandsRead` — zod-object — `src/brands.ts:35-42`

*aliases* `BrandsRead` `src/brands.ts:43`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.literal('valid')` | — | `src/brands.ts:36` |  |
| `path` | `z.string()` | — | `src/brands.ts:37` |  |
| `value` | `z.array(Brand) → src/brands.Brand` | — | `src/brands.ts:39` | Usable brands, in registry order. |
| `skipped` | `z.array(SkippedBrand) → src/brands.SkippedBrand` | — | `src/brands.ts:41` | Entries left out because they do not match the registry shape. |

### `src/brands.ReadBrandsResult` — zod-union on `kind` — `src/brands.ts:45`

*aliases* `ReadBrandsResult` `src/brands.ts:46`

| variant | shape | default | at |
|---|---|---|---|
| `BrandsRead` | `BrandsRead → src/brands.BrandsRead` | — | `src/brands.ts:45` |
| `InvalidFile` | `InvalidFile → src/results.InvalidFile` | — | `src/brands.ts:45` |
| `null` | `z.null()` | — | `src/brands.ts:45` |

### `src/brands.ReadBrandsOptions` — interface — `src/brands.ts:48-53`

| field | type | default | at | note |
|---|---|---|---|---|
| `path` | `?: string` | — | `src/brands.ts:50` | Path to `brands.json`; default `<home>/.config/appydave/brands.json`. |
| `home` | `?: string` | — | `src/brands.ts:52` | Home directory; default `os.homedir()`. |

### `src/brands.ResolveBrandRootOptions` — interface — `src/brands.ts:92-95`

| field | type | default | at | note |
|---|---|---|---|---|
| `home` | `?: string` | — | `src/brands.ts:94` | Home directory used for the A5 rewrite; default `os.homedir()`. |

### `src/capability.PrincipalName` — zod-scalar — `src/capability.ts:26-31`

*aliases* `PrincipalName` `src/capability.ts:32`

`z.string().regex(/^(human(:[\w.-]+)?|cli|agent:[\w.-]+(@[\w.-]+)?|app:[\w.-]+)$/, 'human[:surface], agent:<name>[@<rig>], app:<name> or cli…`

### `src/capability.CapabilityName` — zod-scalar — `src/capability.ts:77-79`

Capability names are `family.verb` (`project.create`, `app.stop`, `system.quit`).

`z.string().regex(/^[a-z][a-z0-9-]*(\.[a-z][a-zA-Z0-9-]*)+$/, 'family.verb')`

### `src/capability.HumanOnlyWhen` — type — `src/capability.ts:85-90`

Human-only by input: the capability is open to agents, except when the input asks for the part only a person may

| field | type | default | at | note |
|---|---|---|---|---|
| `when` | `(input: I): boolean` | — | `src/capability.ts:86` |  |
| `note` | `string` | — | `src/capability.ts:87` |  |
| `state` | `?: 'human' \| 'agent-on-word'` | — | `src/capability.ts:89` | What a call `when` picks out is: `human` (default, an agent is refused) or `agent-on-word` (an agent needs `onWord`). |

### `src/capability.OnWord` — zod-object — `src/capability.ts:117-140`

The block an agent carries on an `agent-on-word` call. A verb that takes it declares `onWord: OnWord.optional()` in

*aliases* `OnWord` `src/capability.ts:141`

| field | type | default | at |
|---|---|---|---|
| `quote` | `z.string().max(1000).refine((q) => wordCount(q) >= ON_WORD_MIN_WORDS, { message: `quote: David's own words, verbatim, at least ${ON_WORD_MI… → src/capability.wordCount, src/capability.ON_WORD_MIN_WORDS` | — | `src/capability.ts:118` |
| `channel` | `z.string().regex(/^(phone\|[a-z][\w-]*:[\w.@-]+)$/, 'phone, or <kind>:<name> such as codex:zoe or claude:<session>').describe('Where David s…` | — | `src/capability.ts:125` |
| `turn` | `z.string().trim().min(1).max(200).describe('A reference to the conversation turn the quote came from (a message id, timestamp or line).')` | — | `src/capability.ts:132` |

### `src/capability.OnWordStamp` — zod-object — `src/capability.ts:151-158`

What a change made on David's word carries, kept in its history. `by` is the principal, `onWordOf` is fixed.

*aliases* `OnWordStamp` `src/capability.ts:159`

| field | type | default | at |
|---|---|---|---|
| `by` | `z.string()` | — | `src/capability.ts:152` |
| `onWordOf` | `z.literal('david')` | — | `src/capability.ts:153` |
| `quote` | `z.string()` | — | `src/capability.ts:154` |
| `channel` | `z.string()` | — | `src/capability.ts:155` |
| `turn` | `z.string()` | — | `src/capability.ts:156` |
| `at` | `z.string()` | — | `src/capability.ts:157` |

### `src/capability.CapabilityDataFile` — zod-object — `src/capability.ts:185-188`

A file a capability reads or writes (RPC Map step 3). `path` may hold `<placeholders>`; optional on every contract.

*aliases* `CapabilityDataFile` `src/capability.ts:189`

| field | type | default | at |
|---|---|---|---|
| `path` | `z.string()` | — | `src/capability.ts:186` |
| `access` | `z.enum(['read', 'write'])` | — | `src/capability.ts:187` |

### `src/capability.CapabilityEvent` — zod-object — `src/capability.ts:192-196`

An event a capability causes (a socket message, a file others watch). Optional on every contract.

*aliases* `CapabilityEvent` `src/capability.ts:197`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/capability.ts:193` |
| `channel` | `z.string().optional()` | — | `src/capability.ts:194` |
| `purpose` | `z.string().optional()` | — | `src/capability.ts:195` |

### `src/capability.CapabilityContract` — type — `src/capability.ts:199-227`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `CapabilityKind → src/capability.CapabilityKind` | — | `src/capability.ts:200` |  |
| `description` | `string` | — | `src/capability.ts:201` |  |
| `input` | `I` | — | `src/capability.ts:202` |  |
| `output` | `O` | — | `src/capability.ts:203` |  |
| `sideEffects` | `SideEffects → src/capability.SideEffects` | — | `src/capability.ts:204` |  |
| `idempotent` | `boolean` | — | `src/capability.ts:205` |  |
| `confirmationRequired` | `boolean` | — | `src/capability.ts:207` | The UI asks a person before calling it. Metadata only — the fence is `humanOnly`. |
| `expectedDuration` | `ExpectedDuration → src/capability.ExpectedDuration` | — | `src/capability.ts:208` |  |
| `failureModes` | `readonly string[]` | — | `src/capability.ts:210` | The refusals this capability can make on top of the ones any call can. |
| `principals` | `readonly PrincipalKind[] → src/capability.PrincipalKind` | — | `src/capability.ts:212` | Who may call it. A human-only capability allows `human` alone. |
| `humanOnly` | `HumanOnlyPolicy<z.infer<I>> → src/capability.HumanOnlyPolicy, output (../core/index.cjs)` | — | `src/capability.ts:217` | ★ The permission policy. `true` (human) or `false` (agent) as ever; `'agent-on-word'` (an agent needs `onWord`); |
| `dataFiles` | `?: readonly CapabilityDataFile[] → src/capability.CapabilityDataFile` | — | `src/capability.ts:219` | Files it reads / writes, for the global map. Documentation only; absent = not established. |
| `events` | `?: readonly CapabilityEvent[] → src/capability.CapabilityEvent` | — | `src/capability.ts:221` | Events it causes, for the global map. Documentation only. |
| `logSafe` | `?: readonly string[]` | — | `src/capability.ts:226` | Input fields whose values may be recorded in the event history (`x-log-safe` in the manifest). Ids only; absent = |

### `src/capability.Authorization` — type-union on `ok` — `src/capability.ts:288-290`

The result of `authorize`: the caller's kind, or a `forbidden` refusal with typed details.

| variant | shape | default | at |
|---|---|---|---|
| `true` | `{ ok: true; kind: PrincipalKind; permission: PermissionState; onWord?: OnWord }` | — | `src/capability.ts:289` |
| `false` | `{ ok: false; refusal: Refusal }` | — | `src/capability.ts:290` |

### `src/capability.Authorization[ok=true]` — type — `src/capability.ts:289`

| field | type | default | at |
|---|---|---|---|
| `ok` | `true` | — | `src/capability.ts:289` |
| `kind` | `PrincipalKind → src/capability.PrincipalKind` | — | `src/capability.ts:289` |
| `permission` | `PermissionState → src/capability.PermissionState` | — | `src/capability.ts:289` |
| `onWord` | `?: OnWord → src/capability.OnWord` | — | `src/capability.ts:289` |

### `src/capability.Authorization[ok=false]` — type — `src/capability.ts:290`

| field | type | default | at |
|---|---|---|---|
| `ok` | `false` | — | `src/capability.ts:290` |
| `refusal` | `Refusal → src/failure-codes.Refusal` | — | `src/capability.ts:290` |

### `src/capability.CapabilityMeta` — zod-object — `src/capability.ts:379-403`

One capability as data, for `GET …/capabilities`, a CLI's `list` and the OpenRPC generator.

*aliases* `CapabilityMeta` `src/capability.ts:404`

| field | type | default | at | note |
|---|---|---|---|---|
| `name` | `z.string()` | — | `src/capability.ts:380` |  |
| `family` | `z.string()` | — | `src/capability.ts:381` |  |
| `kind` | `CapabilityKind → src/capability.CapabilityKind` | — | `src/capability.ts:382` |  |
| `description` | `z.string()` | — | `src/capability.ts:383` |  |
| `sideEffects` | `SideEffects → src/capability.SideEffects` | — | `src/capability.ts:384` |  |
| `idempotent` | `z.boolean()` | — | `src/capability.ts:385` |  |
| `confirmationRequired` | `z.boolean()` | — | `src/capability.ts:386` |  |
| `expectedDuration` | `ExpectedDuration → src/capability.ExpectedDuration` | — | `src/capability.ts:387` |  |
| `failureModes` | `z.array(z.string())` | — | `src/capability.ts:388` |  |
| `principals` | `z.array(PrincipalKind) → src/capability.PrincipalKind` | — | `src/capability.ts:389` |  |
| `humanOnly` | `z.union([z.boolean(), z.object({ when: z.string(), state: PermissionState.optional() })]) → src/capability.PermissionState` | — | `src/capability.ts:391` | `true`, `false`, or the note saying which inputs are human-only (`state` says if they are agent-on-word instead). |
| `permission` | `z.union([PermissionState, z.literal('by-input')]) → src/capability.PermissionState` | — | `src/capability.ts:396` | The three states: human · agent · agent-on-word, or `by-input` when it depends on the fields sent. |
| `required` | `z.array(z.string())` | — | `src/capability.ts:397` |  |
| `dataFiles` | `z.array(CapabilityDataFile).optional() → src/capability.CapabilityDataFile` | — | `src/capability.ts:398` |  |
| `events` | `z.array(CapabilityEvent).optional() → src/capability.CapabilityEvent` | — | `src/capability.ts:399` |  |
| `logSafe` | `z.array(z.string()).optional()` | — | `src/capability.ts:400` |  |
| `input` | `z.unknown()` | — | `src/capability.ts:401` |  |
| `output` | `z.unknown()` | — | `src/capability.ts:402` |  |

### `src/capability.CapabilityMeta.humanOnly` — zod-union — `src/capability.ts:391`

| variant | shape | default | at |
|---|---|---|---|
| `boolean` | `z.boolean()` | — | `src/capability.ts:392` |
| `object` | `z.object({ when: z.string(), state: PermissionState.optional() }) → src/capability.PermissionState` | — | `src/capability.ts:393` |

### `src/capability.CapabilityMeta.humanOnly[1]` — zod-object — `src/capability.ts:393`

| field | type | default | at |
|---|---|---|---|
| `when` | `z.string()` | — | `src/capability.ts:393` |
| `state` | `PermissionState.optional() → src/capability.PermissionState` | — | `src/capability.ts:393` |

### `src/capability.CapabilityMeta.permission` — zod-union — `src/capability.ts:396`

| variant | shape | default | at |
|---|---|---|---|
| `PermissionState` | `PermissionState → src/capability.PermissionState` | — | `src/capability.ts:396` |
| `by-input` | `z.literal('by-input')` | — | `src/capability.ts:396` |

### `src/classify.ProjectEntry` — zod-object — `src/classify.ts:174-187`

*aliases* `ProjectEntry` `src/classify.ts:188`

| field | type | default | at | note |
|---|---|---|---|---|
| `zone` | `ProjectZone → src/classify.ProjectZone` | — | `src/classify.ts:175` |  |
| `tier` | `ProjectTier → src/classify.ProjectTier` | — | `src/classify.ts:176` |  |
| `video` | `z.string().nullable()` | — | `src/classify.ts:178` | `overlay/<video>/…` only (R9): the video the overlay work is for; null for a flat overlay and every other zone. |
| `chapter` | `z.string().nullable()` | — | `src/classify.ts:183` |  |
| `variant` | `z.string().nullable()` | — | `src/classify.ts:185` | `overlay/[<video>/]<variant>/…` only. |
| `role` | `OverlayRole.nullable() → src/classify.OverlayRole` | — | `src/classify.ts:186` |  |

### `src/classify.OverlayPaths` — zod-object — `src/classify.ts:221-230`

*aliases* `OverlayPaths` `src/classify.ts:231`

| field | type | default | at | note |
|---|---|---|---|---|
| `dir` | `z.string()` | — | `src/classify.ts:223` | `<project>/overlay/<video>/` |
| `beats` | `z.string()` | — | `src/classify.ts:224` |  |
| `framing` | `z.string()` | — | `src/classify.ts:225` |  |
| `variantDir` | `z.string().nullable()` | — | `src/classify.ts:227` | `<project>/overlay/<video>/<variant>/` — null when no variant was asked for. |
| `spec` | `z.string().nullable()` | — | `src/classify.ts:229` | `<project>/overlay/<video>/<variant>/spec.json` — null when no variant was asked for. |

### `src/classify.ProjectLayoutPaths` — zod-object — `src/classify.ts:333-340`

*aliases* `ProjectLayoutPaths` `src/classify.ts:341`

| field | type | default | at | note |
|---|---|---|---|---|
| `layout` | `ProjectLayout → src/classify.ProjectLayout` | — | `src/classify.ts:335` | Detected by `projectLayout` (D14). |
| `recordings` | `z.string()` | — | `src/classify.ts:337` | Absolute path of the recordings folder for this layout (it may not exist yet). |
| `transcripts` | `z.string()` | — | `src/classify.ts:339` | Absolute path of the transcripts folder for this layout (it may not exist yet). |

### `src/colour/fallback.FallbackSourceColour` — type — `src/colour/fallback.ts:46-55`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `'hlg' \| 'pq' \| 'wide' \| 'sdr'` | — | `src/colour/fallback.ts:48` | `hlg` / `pq` = HDR, `wide` = SDR in a wider gamut: all converted. `sdr` = BT.709 / BT.601. |
| `matrix` | `string` | — | `src/colour/fallback.ts:50` | The YUV matrix, filled in when the file does not say. |
| `transfer` | `string \| null` | — | `src/colour/fallback.ts:51` |  |
| `primaries` | `string \| null` | — | `src/colour/fallback.ts:52` |  |
| `range` | `'tv' \| 'pc'` | — | `src/colour/fallback.ts:53` |  |
| `pixFmt` | `string` | — | `src/colour/fallback.ts:54` |  |

### `src/colour/fallback.ProbedColourStream` — type — `src/colour/fallback.ts:58-66`

A video stream as ffprobe reports it.

| field | type | default | at |
|---|---|---|---|
| `width` | `?: number` | — | `src/colour/fallback.ts:59` |
| `height` | `?: number` | — | `src/colour/fallback.ts:60` |
| `pix_fmt` | `?: string` | — | `src/colour/fallback.ts:61` |
| `color_range` | `?: string` | — | `src/colour/fallback.ts:62` |
| `color_space` | `?: string` | — | `src/colour/fallback.ts:63` |
| `color_transfer` | `?: string` | — | `src/colour/fallback.ts:64` |
| `color_primaries` | `?: string` | — | `src/colour/fallback.ts:65` |

### `src/colour/fallback.ColourChains` — type — `src/colour/fallback.ts:243-248`

| field | type | default | at | note |
|---|---|---|---|---|
| `toVideo` | `string` | — | `src/colour/fallback.ts:245` | → yuv420p, BT.709, video range, tagged: what a composite is made of. |
| `toRgb` | `string` | — | `src/colour/fallback.ts:247` | → rgb24 as BT.709 shows it: what a still, a poster and a sheet are made of. |

### `src/colour/fallback.ColourLut` — type — `src/colour/fallback.ts:250-255`

| field | type | default | at | note |
|---|---|---|---|---|
| `fileName` | `string` | — | `src/colour/fallback.ts:252` | `<kind>-<primaries>.cube` |
| `text` | `() => string` | — | `src/colour/fallback.ts:254` | The `.cube` file's text (made on first call, then cached). |

### `src/colour/fallback.ColourCheck` — type — `src/colour/fallback.ts:321`

| field | type | default | at |
|---|---|---|---|
| `ok` | `boolean` | — | `src/colour/fallback.ts:321` |
| `mismatches` | `string[]` | — | `src/colour/fallback.ts:321` |

### `src/colour/loop.ColourReason` — zod-object — `src/colour/loop.ts:24-29`

*aliases* `ColourReason` `src/colour/loop.ts:30`

| field | type | default | at |
|---|---|---|---|
| `field` | `z.enum(['exposureStops', 'whiteBalance'])` | — | `src/colour/loop.ts:25` |
| `from` | `z.union([z.number(), z.array(z.number())])` | — | `src/colour/loop.ts:26` |
| `to` | `z.union([z.number(), z.array(z.number())])` | — | `src/colour/loop.ts:27` |
| `why` | `z.string()` | — | `src/colour/loop.ts:28` |

### `src/colour/loop.ColourReason.from` — zod-union — `src/colour/loop.ts:26`

| variant | shape | default | at |
|---|---|---|---|
| `number` | `z.number()` | — | `src/colour/loop.ts:26` |
| `array` | `z.array(z.number())` | — | `src/colour/loop.ts:26` |

### `src/colour/loop.ColourReason.to` — zod-union — `src/colour/loop.ts:27`

| variant | shape | default | at |
|---|---|---|---|
| `number` | `z.number()` | — | `src/colour/loop.ts:27` |
| `array` | `z.array(z.number())` | — | `src/colour/loop.ts:27` |

### `src/colour/loop.ColourPrediction` — zod-object — `src/colour/loop.ts:32-38`

*aliases* `ColourPrediction` `src/colour/loop.ts:39`

| field | type | default | at | note |
|---|---|---|---|---|
| `region` | `z.enum(['skin', 'background', 'neutral'])` | — | `src/colour/loop.ts:33` |  |
| `now` | `z.tuple([z.number(), z.number(), z.number()])` | — | `src/colour/loop.ts:34` |  |
| `predicted` | `z.tuple([z.number(), z.number(), z.number()])` | — | `src/colour/loop.ts:36` | An estimate in display light; the tone curve bends it, so the next measurement is what counts. |
| `target` | `z.tuple([z.number(), z.number(), z.number()])` | — | `src/colour/loop.ts:37` |  |

### `src/colour/loop.ColourProposal` — type — `src/colour/loop.ts:41-50`

| field | type | default | at | note |
|---|---|---|---|---|
| `decision` | `ColourDecision → src/colour/recipe.ColourDecision` | — | `src/colour/loop.ts:42` |  |
| `reason` | `string` | — | `src/colour/loop.ts:44` | One sentence: why this decision. |
| `recipe` | `ColourRecipe → src/colour/recipe.ColourRecipe` | — | `src/colour/loop.ts:45` |  |
| `reasons` | `ColourReason[] → src/colour/loop.ColourReason` | — | `src/colour/loop.ts:46` |  |
| `predictions` | `ColourPrediction[] → src/colour/loop.ColourPrediction` | — | `src/colour/loop.ts:47` |  |
| `wbGains` | `Triple → src/colour/lab.Triple` | — | `src/colour/loop.ts:49` | The per-channel gains the white balance puts on a neutral, relative to green (derived, for reading). |

### `src/colour/loop.ProposeColourOptions` — type — `src/colour/loop.ts:52-58`

| field | type | default | at | note |
|---|---|---|---|---|
| `report` | `ColourMeasureReport → src/colour/report.ColourMeasureReport` | — | `src/colour/loop.ts:53` |  |
| `reference` | `ColourMeasureReport \| null → src/colour/report.ColourMeasureReport` | — | `src/colour/loop.ts:55` | The reference report the clip was measured against, or null. |
| `method` | `?: 'bradford' \| 'von-kries'` | — | `src/colour/loop.ts:57` | The white balance method for a first correction. Default bradford. |

### `src/colour/loop.Pair` — type — `src/colour/loop.ts:60`

| field | type | default | at |
|---|---|---|---|
| `region` | `ColourRegionName → src/colour/report.ColourRegionName` | — | `src/colour/loop.ts:60` |
| `now` | `Triple → src/colour/lab.Triple` | — | `src/colour/loop.ts:60` |
| `target` | `Triple → src/colour/lab.Triple` | — | `src/colour/loop.ts:60` |

### `src/colour/recipe.ColourXy` — zod-scalar — `src/colour/recipe.ts:7`

`z.tuple([z.number().min(0.15).max(0.55), z.number().min(0.15).max(0.55)])`

### `src/colour/recipe.WhiteBalance` — zod-object — `src/colour/recipe.ts:9-13`

*aliases* `WhiteBalance` `src/colour/recipe.ts:14`

| field | type | default | at | note |
|---|---|---|---|---|
| `method` | `z.enum(['bradford', 'von-kries'])` | — | `src/colour/recipe.ts:10` |  |
| `sourceWhite` | `ColourXy → src/colour/recipe.ColourXy` | — | `src/colour/recipe.ts:12` | CIE xy of the light as the source shows it; the correction turns it into D65. |

### `src/colour/recipe.TechnicalGrade` — zod-object — `src/colour/recipe.ts:16-20`

*aliases* `TechnicalGrade` `src/colour/recipe.ts:21`

| field | type | default | at | note |
|---|---|---|---|---|
| `exposureStops` | `z.number().min(-1).max(1)` | — | `src/colour/recipe.ts:18` | A gain of 2^stops on linear light, before the tone map. |
| `whiteBalance` | `WhiteBalance.nullable() → src/colour/recipe.WhiteBalance` | — | `src/colour/recipe.ts:19` |  |

### `src/colour/recipe.ColourRound` — zod-object — `src/colour/recipe.ts:29-36`

One measured state of the loop: the grade that was applied and how it measured.

*aliases* `ColourRound` `src/colour/recipe.ts:37`

| field | type | default | at | note |
|---|---|---|---|---|
| `round` | `z.number().int().min(0)` | — | `src/colour/recipe.ts:30` |  |
| `technical` | `TechnicalGrade → src/colour/recipe.TechnicalGrade` | — | `src/colour/recipe.ts:31` |  |
| `worstDeltaE` | `z.number().nullable()` | — | `src/colour/recipe.ts:32` |  |
| `passing` | `z.array(z.string())` | — | `src/colour/recipe.ts:34` | Ids of the items that passed. |
| `verdict` | `z.enum(['pass', 'fail', 'not-measured'])` | — | `src/colour/recipe.ts:35` |  |

### `src/colour/recipe.ColourApproval` — zod-object — `src/colour/recipe.ts:42-47`

*aliases* `ColourApproval` `src/colour/recipe.ts:48`

| field | type | default | at | note |
|---|---|---|---|---|
| `by` | `z.string().min(1)` | — | `src/colour/recipe.ts:43` |  |
| `at` | `z.string().min(1)` | — | `src/colour/recipe.ts:44` |  |
| `sheet` | `z.string().min(1)` | — | `src/colour/recipe.ts:46` | The contact sheet the person said yes to. |

### `src/colour/recipe.ColourRecipe` — zod-object — `src/colour/recipe.ts:50-74`

*aliases* `ColourRecipe` `src/colour/recipe.ts:75`

| field | type | default | at | note |
|---|---|---|---|---|
| `version` | `z.literal(1)` | — | `src/colour/recipe.ts:52` |  |
| `source` | `z.string().min(1)` | — | `src/colour/recipe.ts:54` | The source the recipe was made on (absolute path). |
| `profile` | `ColourProfile → src/colour/recipe.ColourProfile` | — | `src/colour/recipe.ts:56` | The source's kind of signal. A recipe is refused on a source of another kind. |
| `reference` | `z.string().nullable()` | — | `src/colour/recipe.ts:58` | Path of the measure report used as the reference, or null. |
| `technical` | `TechnicalGrade → src/colour/recipe.TechnicalGrade` | — | `src/colour/recipe.ts:59` |  |
| `match` | `z.null()` | — | `src/colour/recipe.ts:61` | Reserved for session matching (a later phase): must be null in version 1 as built. |
| `look` | `z.null()` | — | `src/colour/recipe.ts:63` | Reserved for a house look (a later phase): must be null in version 1 as built. |
| `status` | `z.enum(['proposed', 'approved'])` | — | `src/colour/recipe.ts:65` | Only a person sets `approved`, and then `approval` says who, when and on which sheet. |
| `approval` | `ColourApproval.optional() → src/colour/recipe.ColourApproval` | — | `src/colour/recipe.ts:66` |  |
| `decision` | `ColourDecision.optional() → src/colour/recipe.ColourDecision` | — | `src/colour/recipe.ts:68` | The loop's last answer for this recipe, and why. |
| `reason` | `z.string().optional()` | — | `src/colour/recipe.ts:69` |  |
| `rounds` | `z.array(ColourRound) → src/colour/recipe.ColourRound` | — | `src/colour/recipe.ts:70` |  |

### `src/colour/regions.ColourRect` — zod-object — `src/colour/regions.ts:9-18`

A rectangle in fractions of the frame, origin top-left.

*aliases* `ColourRect` `src/colour/regions.ts:19`

| field | type | default | at |
|---|---|---|---|
| `x` | `z.number().min(0).max(1)` | — | `src/colour/regions.ts:11` |
| `y` | `z.number().min(0).max(1)` | — | `src/colour/regions.ts:12` |
| `w` | `z.number().gt(0).max(1)` | — | `src/colour/regions.ts:13` |
| `h` | `z.number().gt(0).max(1)` | — | `src/colour/regions.ts:14` |

### `src/colour/regions.RgbFrame` — type — `src/colour/regions.ts:25-30`

One picture: interleaved R, G, B samples, 0..max.

| field | type | default | at |
|---|---|---|---|
| `width` | `number` | — | `src/colour/regions.ts:26` |
| `height` | `number` | — | `src/colour/regions.ts:27` |
| `data` | `ArrayLike<number>` | — | `src/colour/regions.ts:28` |
| `max` | `number` | — | `src/colour/regions.ts:29` |

### `src/colour/regions.FrameStats` — zod-object — `src/colour/regions.ts:129-137`

*aliases* `FrameStats` `src/colour/regions.ts:138`

| field | type | default | at | note |
|---|---|---|---|---|
| `p1` | `z.number()` | — | `src/colour/regions.ts:131` | L* percentiles of the whole picture. |
| `p50` | `z.number()` | — | `src/colour/regions.ts:132` |  |
| `p99` | `z.number()` | — | `src/colour/regions.ts:133` |  |
| `clippedPct` | `z.number()` | — | `src/colour/regions.ts:135` | Percent of pixels with any channel at 254/255 or above. |
| `medianChroma` | `z.number()` | — | `src/colour/regions.ts:136` |  |

### `src/colour/regions.PickPatchOptions` — type — `src/colour/regions.ts:168-173`

| field | type | default | at | note |
|---|---|---|---|---|
| `size` | `?: number` | — | `src/colour/regions.ts:170` | Patch size as a fraction of the frame's width and height. |
| `occupied` | `?: (rect: ColourRect) => boolean → src/colour/regions.ColourRect` | — | `src/colour/regions.ts:172` | True where a rectangle must not be taken (a person, a face) on any frame. |

### `src/colour/report.Lab` — zod-scalar — `src/colour/report.ts:32`

`z.tuple([z.number(), z.number(), z.number()])`

### `src/colour/report.ColourRegionValue` — zod-object — `src/colour/report.ts:34-45`

*aliases* `ColourRegionValue` `src/colour/report.ts:46`

| field | type | default | at | note |
|---|---|---|---|---|
| `lab` | `Lab → src/colour/report.Lab` | — | `src/colour/report.ts:36` | Median over the sampled frames of each frame's median L*, a*, b*. |
| `chroma` | `z.number()` | — | `src/colour/report.ts:37` |  |
| `hue` | `z.number()` | — | `src/colour/report.ts:38` |  |
| `frames` | `z.number().int().min(1)` | — | `src/colour/report.ts:40` | Frames it was measured on. |
| `pixels` | `z.number().int().min(1)` | — | `src/colour/report.ts:42` | Pixels per frame (median). |
| `spread` | `z.number()` | — | `src/colour/report.ts:44` | The largest ΔE00 between any two frames. |

### `src/colour/report.ColourItem` — zod-object — `src/colour/report.ts:48-60`

*aliases* `ColourItem` `src/colour/report.ts:61`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.string()` | — | `src/colour/report.ts:50` | `<region>.<metric>`, or `exposure`, `clipped`. Stable: a screen can key on it. |
| `region` | `ColourRegionName.nullable() → src/colour/report.ColourRegionName` | — | `src/colour/report.ts:51` |  |
| `metric` | `z.enum(['delta-e', 'hue', 'lightness', 'chroma', 'clipped-rise', 'exposure'])` | — | `src/colour/report.ts:52` |  |
| `value` | `z.number().nullable()` | — | `src/colour/report.ts:54` | The measured number the limit applies to (a difference for delta-e, hue, lightness and clipped-rise). |
| `target` | `z.number().nullable()` | — | `src/colour/report.ts:56` | What the reference has, where a reference gives one. |
| `limit` | `z.number().nullable()` | — | `src/colour/report.ts:57` |  |
| `status` | `z.enum(['pass', 'fail', 'not-measured'])` | — | `src/colour/report.ts:58` |  |
| `note` | `z.string().optional()` | — | `src/colour/report.ts:59` |  |

### `src/colour/report.ColourFrameMeasure` — zod-object — `src/colour/report.ts:69-80`

*aliases* `ColourFrameMeasure` `src/colour/report.ts:81`

| field | type | default | at | note |
|---|---|---|---|---|
| `at` | `z.number()` | — | `src/colour/report.ts:71` | Seconds into the video. |
| `stats` | `FrameStats → src/colour/regions.FrameStats` | — | `src/colour/report.ts:72` |  |
| `ungradedClippedPct` | `z.number()` | — | `src/colour/report.ts:74` | The same frame converted by the colour rule alone (no recipe). |
| `regions` | `z.strictObject({ skin: Lab.nullable(), background: Lab.nullable(), neutral: Lab.nullable() }) → src/colour/report.Lab` | — | `src/colour/report.ts:75` |  |

### `src/colour/report.ColourFrameMeasure.regions` — zod-object — `src/colour/report.ts:75`

| field | type | default | at |
|---|---|---|---|
| `skin` | `Lab.nullable() → src/colour/report.Lab` | — | `src/colour/report.ts:76` |
| `background` | `Lab.nullable() → src/colour/report.Lab` | — | `src/colour/report.ts:77` |
| `neutral` | `Lab.nullable() → src/colour/report.Lab` | — | `src/colour/report.ts:78` |

### `src/colour/report.ClippedShare` — zod-object — `src/colour/report.ts:83-90`

*aliases* `ClippedShare` `src/colour/report.ts:91`

| field | type | default | at | note |
|---|---|---|---|---|
| `pct` | `z.number()` | — | `src/colour/report.ts:84` |  |
| `ungradedPct` | `z.number()` | — | `src/colour/report.ts:85` |  |
| `against` | `z.enum(['reference', 'ungraded'])` | — | `src/colour/report.ts:87` | What the rise is measured from: the reference's `pct`, or this clip's `ungradedPct`. |
| `baselinePct` | `z.number()` | — | `src/colour/report.ts:88` |  |
| `risePoints` | `z.number()` | — | `src/colour/report.ts:89` |  |

### `src/colour/report.ColourMeasureReport` — zod-object — `src/colour/report.ts:104-141`

*aliases* `ColourMeasureReport` `src/colour/report.ts:142`

| field | type | default | at | note |
|---|---|---|---|---|
| `version` | `z.literal(1)` | — | `src/colour/report.ts:105` |  |
| `kind` | `z.literal('colour-measure')` | — | `src/colour/report.ts:106` |  |
| `input` | `z.string()` | — | `src/colour/report.ts:107` |  |
| `profile` | `ColourProfile → src/colour/recipe.ColourProfile` | — | `src/colour/report.ts:108` |  |
| `primaries` | `ColourPrimaries → src/colour/lab.ColourPrimaries` | — | `src/colour/report.ts:110` | The converter's working primaries: where exposure and white balance act. |
| `recipePath` | `z.string().nullable()` | — | `src/colour/report.ts:111` |  |
| `recipe` | `ColourRecipe.nullable() → src/colour/recipe.ColourRecipe` | — | `src/colour/report.ts:112` |  |
| `reference` | `z.string().nullable()` | — | `src/colour/report.ts:114` | Path of the report measured against, or null (this one can then serve as a reference). |
| `face` | `z.boolean()` | — | `src/colour/report.ts:116` | false: the caller said there is no person, so skin is not an item. |
| `regions` | `z.strictObject({ skin: z.strictObject({ source: ColourRegionSource, rect: ColourRect.nullable() }).nullable(), background: z.strictObject({… → src/colour/report.ColourRegionSource, src/colour/regions.ColourRect` | — | `src/colour/report.ts:117` |  |
| `frames` | `z.array(ColourFrameMeasure).min(1) → src/colour/report.ColourFrameMeasure` | — | `src/colour/report.ts:122` |  |
| `values` | `z.strictObject({ skin: ColourRegionValue.nullable(), background: ColourRegionValue.nullable(), neutral: ColourRegionValue.nullable() }) → src/colour/report.ColourRegionValue` | — | `src/colour/report.ts:123` |  |
| `clipped` | `ClippedShare → src/colour/report.ClippedShare` | — | `src/colour/report.ts:133` | Clipped share (% of pixels with a channel at 254/255 or more). The rise is judged against the REFERENCE's share when |
| `luma` | `z.strictObject({ p1: z.number(), p50: z.number(), p99: z.number() })` | — | `src/colour/report.ts:134` |  |
| `items` | `z.array(ColourItem) → src/colour/report.ColourItem` | — | `src/colour/report.ts:135` |  |
| `verdict` | `ColourVerdict → src/colour/report.ColourVerdict` | — | `src/colour/report.ts:137` | pass: every item passed. fail: one failed. not-measured: none failed but something was not measured. |
| `worstDeltaE` | `z.number().nullable()` | — | `src/colour/report.ts:139` | The largest ΔE00 to the target over the measured regions; null when none had a target. |
| `flags` | `z.array(z.string())` | — | `src/colour/report.ts:140` |  |

### `src/colour/report.ColourMeasureReport.regions` — zod-object — `src/colour/report.ts:117`

| field | type | default | at |
|---|---|---|---|
| `skin` | `z.strictObject({ source: ColourRegionSource, rect: ColourRect.nullable() }).nullable() → src/colour/report.ColourRegionSource, src/colour/regions.ColourRect` | — | `src/colour/report.ts:118` |
| `background` | `z.strictObject({ source: ColourRegionSource, rect: ColourRect }).nullable() → src/colour/report.ColourRegionSource, src/colour/regions.ColourRect` | — | `src/colour/report.ts:119` |
| `neutral` | `z.strictObject({ source: ColourRegionSource, rect: ColourRect }).nullable() → src/colour/report.ColourRegionSource, src/colour/regions.ColourRect` | — | `src/colour/report.ts:120` |

### `src/colour/report.ColourMeasureReport.regions.skin` — zod-object — `src/colour/report.ts:118`

| field | type | default | at |
|---|---|---|---|
| `source` | `ColourRegionSource → src/colour/report.ColourRegionSource` | — | `src/colour/report.ts:118` |
| `rect` | `ColourRect.nullable() → src/colour/regions.ColourRect` | — | `src/colour/report.ts:118` |

### `src/colour/report.ColourMeasureReport.regions.background` — zod-object — `src/colour/report.ts:119`

| field | type | default | at |
|---|---|---|---|
| `source` | `ColourRegionSource → src/colour/report.ColourRegionSource` | — | `src/colour/report.ts:119` |
| `rect` | `ColourRect → src/colour/regions.ColourRect` | — | `src/colour/report.ts:119` |

### `src/colour/report.ColourMeasureReport.regions.neutral` — zod-object — `src/colour/report.ts:120`

| field | type | default | at |
|---|---|---|---|
| `source` | `ColourRegionSource → src/colour/report.ColourRegionSource` | — | `src/colour/report.ts:120` |
| `rect` | `ColourRect → src/colour/regions.ColourRect` | — | `src/colour/report.ts:120` |

### `src/colour/report.ColourMeasureReport.values` — zod-object — `src/colour/report.ts:123`

| field | type | default | at |
|---|---|---|---|
| `skin` | `ColourRegionValue.nullable() → src/colour/report.ColourRegionValue` | — | `src/colour/report.ts:124` |
| `background` | `ColourRegionValue.nullable() → src/colour/report.ColourRegionValue` | — | `src/colour/report.ts:125` |
| `neutral` | `ColourRegionValue.nullable() → src/colour/report.ColourRegionValue` | — | `src/colour/report.ts:126` |

### `src/colour/report.ColourMeasureReport.luma` — zod-object — `src/colour/report.ts:134`

| field | type | default | at |
|---|---|---|---|
| `p1` | `z.number()` | — | `src/colour/report.ts:134` |
| `p50` | `z.number()` | — | `src/colour/report.ts:134` |
| `p99` | `z.number()` | — | `src/colour/report.ts:134` |

### `src/colour/report.JudgeColourOptions` — type — `src/colour/report.ts:164-173`

| field | type | default | at | note |
|---|---|---|---|---|
| `values` | `ColourValues → src/colour/report.ColourValues` | — | `src/colour/report.ts:165` |  |
| `target` | `ColourValues \| null → src/colour/report.ColourValues` | — | `src/colour/report.ts:167` | The reference's values, or null when there is no reference. |
| `face` | `boolean` | — | `src/colour/report.ts:169` | Whether a person is expected in the picture. |
| `neutral` | `boolean` | — | `src/colour/report.ts:171` | Whether a neutral patch was named (here or on the reference). |
| `clippedRisePoints` | `number` | — | `src/colour/report.ts:172` |  |

### `src/colour/report.JudgedColour` — type — `src/colour/report.ts:175-179`

| field | type | default | at |
|---|---|---|---|
| `items` | `ColourItem[] → src/colour/report.ColourItem` | — | `src/colour/report.ts:176` |
| `verdict` | `ColourVerdict → src/colour/report.ColourVerdict` | — | `src/colour/report.ts:177` |
| `worstDeltaE` | `number \| null` | — | `src/colour/report.ts:178` |

### `src/control-file.ControlFile` — zod-object — `src/control-file.ts:18-29`

Control-file discovery (agent-drivable step 2, David 2026-09-23): a running app publishes where its door is and the

*aliases* `ControlFile` `src/control-file.ts:30`

| field | type | default | at | note |
|---|---|---|---|---|
| `port` | `z.number().int().positive()` | — | `src/control-file.ts:19` |  |
| `url` | `z.string().min(1).optional()` | — | `src/control-file.ts:21` | The door's base address, where the app writes it (`http://127.0.0.1:<port>`); preferred over `port`. |
| `token` | `z.string().min(16)` | — | `src/control-file.ts:23` | Bearer token for this run; a new one every launch. |
| `pid` | `z.number().int().positive().optional()` | — | `src/control-file.ts:25` | The process serving the door. Optional only so older files still read; every writer sets it. |
| `startedAt` | `z.iso.datetime().optional()` | — | `src/control-file.ts:26` |  |
| `version` | `z.string().optional()` | — | `src/control-file.ts:28` | The app's version, for a caller that must know what it is talking to. |

### `src/control-file.ControlFileRead` — zod-discriminated-union on `kind` — `src/control-file.ts:32-38`

*aliases* `ControlFileRead` `src/control-file.ts:39`

| variant | shape | default | at |
|---|---|---|---|
| `live` | `z.object({ kind: z.literal('live'), path: z.string(), control: ControlFile }) → src/control-file.ControlFile` | — | `src/control-file.ts:33` |
| `stale` | `z.object({ kind: z.literal('stale'), path: z.string(), control: ControlFile }) → src/control-file.ControlFile` | — | `src/control-file.ts:35` |
| `absent` | `z.object({ kind: z.literal('absent'), path: z.string() })` | — | `src/control-file.ts:36` |
| `invalid` | `z.object({ kind: z.literal('invalid'), path: z.string(), message: z.string() })` | — | `src/control-file.ts:37` |

### `src/control-file.ControlFileRead[kind=live]` — zod-object — `src/control-file.ts:33`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('live')` | — | `src/control-file.ts:33` |
| `path` | `z.string()` | — | `src/control-file.ts:33` |
| `control` | `ControlFile → src/control-file.ControlFile` | — | `src/control-file.ts:33` |

### `src/control-file.ControlFileRead[kind=stale]` — zod-object — `src/control-file.ts:35`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('stale')` | — | `src/control-file.ts:35` |
| `path` | `z.string()` | — | `src/control-file.ts:35` |
| `control` | `ControlFile → src/control-file.ControlFile` | — | `src/control-file.ts:35` |

### `src/control-file.ControlFileRead[kind=absent]` — zod-object — `src/control-file.ts:36`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('absent')` | — | `src/control-file.ts:36` |
| `path` | `z.string()` | — | `src/control-file.ts:36` |

### `src/control-file.ControlFileRead[kind=invalid]` — zod-object — `src/control-file.ts:37`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('invalid')` | — | `src/control-file.ts:37` |
| `path` | `z.string()` | — | `src/control-file.ts:37` |
| `message` | `z.string()` | — | `src/control-file.ts:37` |

### `src/control-file.ControlFileOptions` — interface — `src/control-file.ts:41-44`

| field | type | default | at | note |
|---|---|---|---|---|
| `home` | `?: string` | — | `src/control-file.ts:43` | Defaults to `os.homedir()`; tests pass a temp home. |

### `src/conversations.ConversationOptions` — interface — `src/conversations.ts:37-45`

| field | type | default | at | note |
|---|---|---|---|---|
| `run` | `?: ConversationRun → src/conversations.ConversationRun` | — | `src/conversations.ts:38` |  |
| `claudeHome` | `?: string` | — | `src/conversations.ts:40` | Claude Code's folder. Default `~/.claude`. |
| `tmux` | `?: string` | — | `src/conversations.ts:42` | The tmux binary. Default: the usual install places (an app started from the Finder has a short PATH), then PATH. |
| `sleep` | `?: (ms: number) => Promise<void>` | — | `src/conversations.ts:44` | Pause while waiting for a read-back. Tests pass a fake. |

### `src/conversations.LiveConversation` — zod-object — `src/conversations.ts:47-59`

*aliases* `LiveConversation` `src/conversations.ts:60`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.string()` | — | `src/conversations.ts:49` | The Claude session id: what's sent to and saved. |
| `label` | `z.string()` | — | `src/conversations.ts:51` | The tmux session name a person reads. A name can pass to a different Claude, so it's never the address. |
| `paneId` | `z.string()` | — | `src/conversations.ts:52` |  |
| `status` | `z.string().nullable()` | — | `src/conversations.ts:54` | As Claude Code reports it. |
| `cwd` | `z.string().nullable()` | — | `src/conversations.ts:56` | The working folder, which also locates the transcript. |
| `atPrompt` | `z.boolean()` | — | `src/conversations.ts:58` | True only when a send would be allowed now: at its prompt with nothing waiting, not in copy mode, and in the foreground of its terminal. |

### `src/conversations.ConversationList` — zod-object — `src/conversations.ts:62-66`

*aliases* `ConversationList` `src/conversations.ts:67`

| field | type | default | at | note |
|---|---|---|---|---|
| `conversations` | `z.array(LiveConversation) → src/conversations.LiveConversation` | — | `src/conversations.ts:63` |  |
| `reason` | `z.string().optional()` | — | `src/conversations.ts:65` | Why the list is empty, when it is. |

### `src/conversations.SessionFile` — interface — `src/conversations.ts:96-104`

| field | type | default | at |
|---|---|---|---|
| `pid` | `?: unknown` | — | `src/conversations.ts:97` |
| `procStart` | `?: unknown` | — | `src/conversations.ts:98` |
| `kind` | `?: unknown` | — | `src/conversations.ts:99` |
| `sessionId` | `?: unknown` | — | `src/conversations.ts:100` |
| `status` | `?: unknown` | — | `src/conversations.ts:101` |
| `waitingFor` | `?: unknown` | — | `src/conversations.ts:102` |
| `cwd` | `?: unknown` | — | `src/conversations.ts:103` |

### `src/conversations.SendResult` — zod-union — `src/conversations.ts:217-225`

*aliases* `SendResult` `src/conversations.ts:226`

| variant | shape | default | at |
|---|---|---|---|
| `z.object` | `z.object({ outcome: z.enum(['confirmed', 'typed-unconfirmed']), conversation: z.string(), label: z.string(), sent: z.int().min(0) })` | — | `src/conversations.ts:218` |
| `z.object({ outcome: z.literal('refused'), reason: ConversationRefusal, message: z.string() })` | `z.object({ outcome: z.literal('refused'), reason: ConversationRefusal, message: z.string() }) → src/conversations.ConversationRefusal` | — | `src/conversations.ts:224` |

### `src/conversations.SendResult[0]` — zod-object — `src/conversations.ts:218-223`

| field | type | default | at |
|---|---|---|---|
| `outcome` | `z.enum(['confirmed', 'typed-unconfirmed'])` | — | `src/conversations.ts:219` |
| `conversation` | `z.string()` | — | `src/conversations.ts:220` |
| `label` | `z.string()` | — | `src/conversations.ts:221` |
| `sent` | `z.int().min(0)` | — | `src/conversations.ts:222` |

### `src/conversations.SendResult[1]` — zod-object — `src/conversations.ts:224`

| field | type | default | at |
|---|---|---|---|
| `outcome` | `z.literal('refused')` | — | `src/conversations.ts:224` |
| `reason` | `ConversationRefusal → src/conversations.ConversationRefusal` | — | `src/conversations.ts:224` |
| `message` | `z.string()` | — | `src/conversations.ts:224` |

### `src/conversations.SendOptions` — interface — `src/conversations.ts:236-241`

| field | type | default | at | note |
|---|---|---|---|---|
| `confirmMs` | `?: number` | — | `src/conversations.ts:238` | How long to look for the text in the transcript. Default 5 s. |
| `maxChars` | `?: number` | — | `src/conversations.ts:240` | Most text this door takes. Default `CONVERSATION_MAX_CHARS`. |

### `src/conversations.TranscriptRow` — interface — `src/conversations.ts:347-353`

| field | type | default | at |
|---|---|---|---|
| `type` | `?: string` | — | `src/conversations.ts:348` |
| `isMeta` | `?: boolean` | — | `src/conversations.ts:349` |
| `isCompactSummary` | `?: boolean` | — | `src/conversations.ts:350` |
| `timestamp` | `?: string` | — | `src/conversations.ts:351` |
| `message` | `?: { content?: unknown }` | — | `src/conversations.ts:352` |

### `src/conversations.TranscriptRow.message` — type — `src/conversations.ts:352`

| field | type | default | at |
|---|---|---|---|
| `content` | `?: unknown` | — | `src/conversations.ts:352` |

### `src/conversations.ConversationMessage` — zod-object — `src/conversations.ts:384-388`

*aliases* `ConversationMessage` `src/conversations.ts:389`

| field | type | default | at |
|---|---|---|---|
| `role` | `z.enum(['user', 'assistant'])` | — | `src/conversations.ts:385` |
| `text` | `z.string()` | — | `src/conversations.ts:386` |
| `at` | `z.string().nullable()` | — | `src/conversations.ts:387` |

### `src/conversations.ConversationTail` — zod-object — `src/conversations.ts:391-396`

*aliases* `ConversationTail` `src/conversations.ts:397`

| field | type | default | at | note |
|---|---|---|---|---|
| `conversation` | `z.string()` | — | `src/conversations.ts:392` |  |
| `messages` | `z.array(ConversationMessage) → src/conversations.ConversationMessage` | — | `src/conversations.ts:393` |  |
| `note` | `z.string().nullable()` | — | `src/conversations.ts:395` | Why there's nothing to show, when there isn't. |

### `src/describe.CommandInput` — zod-object — `src/describe.ts:27-33`

*aliases* `CommandInput` `src/describe.ts:34`

| field | type | default | at | note |
|---|---|---|---|---|
| `name` | `z.string()` | — | `src/describe.ts:28` |  |
| `required` | `z.boolean()` | — | `src/describe.ts:29` |  |
| `type` | `z.string()` | — | `src/describe.ts:31` | `string`, `number`, `"a" \| "b"`, `string[]`, `object` … a person-readable type. |
| `description` | `z.string().optional()` | — | `src/describe.ts:32` |  |

### `src/describe.CommandUsage` — zod-object — `src/describe.ts:36-42`

*aliases* `CommandUsage` `src/describe.ts:43`

| field | type | default | at |
|---|---|---|---|
| `calls` | `z.number().int().min(0)` | — | `src/describe.ts:37` |
| `firstUsed` | `z.string().nullable()` | — | `src/describe.ts:38` |
| `lastUsed` | `z.string().nullable()` | — | `src/describe.ts:39` |
| `lastPrincipal` | `z.string().nullable()` | — | `src/describe.ts:40` |
| `lastFailureMode` | `z.string().nullable()` | — | `src/describe.ts:41` |

### `src/describe.DescribedCommand` — zod-object — `src/describe.ts:45-76`

*aliases* `DescribedCommand` `src/describe.ts:77`

| field | type | default | at | note |
|---|---|---|---|---|
| `name` | `z.string()` | — | `src/describe.ts:46` |  |
| `family` | `z.string()` | — | `src/describe.ts:47` |  |
| `summary` | `z.string()` | — | `src/describe.ts:48` |  |
| `access` | `CommandAccess → src/describe.CommandAccess` | — | `src/describe.ts:49` |  |
| `humanOnly` | `z.union([z.boolean(), z.object({ when: z.string(), state: PermissionState.optional() })]) → src/capability.PermissionState` | — | `src/describe.ts:51` | `true`, `false`, or the note saying which inputs only a person may send. |
| `permission` | `z.union([PermissionState, z.literal('by-input')]).optional() → src/capability.PermissionState` | — | `src/describe.ts:56` | human · agent · agent-on-word, or by-input. Absent in a document from before v0.45: read it as the boolean. |
| `kind` | `z.string()` | — | `src/describe.ts:57` |  |
| `sideEffects` | `z.string()` | — | `src/describe.ts:58` |  |
| `inputs` | `z.array(CommandInput) → src/describe.CommandInput` | — | `src/describe.ts:59` |  |
| `output` | `z.string()` | — | `src/describe.ts:61` | The shape of the answer's `value`, one line: `object { ok, project, … }`. |
| `example` | `z.object({ jsonrpc: z.literal('2.0'), id: z.number(), method: z.string(), params: z.record(z.string(), z.unknown()) })` | — | `src/describe.ts:63` | One request that would work as written (JSON-RPC 2.0, by-name params). |
| `failureModes` | `z.array(z.string())` | — | `src/describe.ts:69` |  |
| `dataFiles` | `z.array(CapabilityDataFile).optional() → src/capability.CapabilityDataFile` | — | `src/describe.ts:71` | Files this command reads / writes (optional; absent = not established, `[]` is never written). |
| `events` | `z.array(CapabilityEvent).optional() → src/capability.CapabilityEvent` | — | `src/describe.ts:73` | Events this command causes (optional). |
| `usage` | `CommandUsage.optional() → src/describe.CommandUsage` | — | `src/describe.ts:75` | Present when the app keeps call telemetry (`usage/1`); `calls: 0` is "never called since it began counting". |

### `src/describe.DescribedCommand.humanOnly` — zod-union — `src/describe.ts:51`

| variant | shape | default | at |
|---|---|---|---|
| `boolean` | `z.boolean()` | — | `src/describe.ts:52` |
| `object` | `z.object({ when: z.string(), state: PermissionState.optional() }) → src/capability.PermissionState` | — | `src/describe.ts:53` |

### `src/describe.DescribedCommand.humanOnly[1]` — zod-object — `src/describe.ts:53`

| field | type | default | at |
|---|---|---|---|
| `when` | `z.string()` | — | `src/describe.ts:53` |
| `state` | `PermissionState.optional() → src/capability.PermissionState` | — | `src/describe.ts:53` |

### `src/describe.DescribedCommand.permission` — zod-union — `src/describe.ts:56`

| variant | shape | default | at |
|---|---|---|---|
| `PermissionState` | `PermissionState → src/capability.PermissionState` | — | `src/describe.ts:56` |
| `by-input` | `z.literal('by-input')` | — | `src/describe.ts:56` |

### `src/describe.DescribedCommand.example` — zod-object — `src/describe.ts:63`

| field | type | default | at |
|---|---|---|---|
| `jsonrpc` | `z.literal('2.0')` | — | `src/describe.ts:64` |
| `id` | `z.number()` | — | `src/describe.ts:65` |
| `method` | `z.string()` | — | `src/describe.ts:66` |
| `params` | `z.record(z.string(), z.unknown())` | — | `src/describe.ts:67` |

### `src/describe.DescribedDataFile` — zod-object — `src/describe.ts:80-85`

*aliases* `DescribedDataFile` `src/describe.ts:86`

| field | type | default | at | note |
|---|---|---|---|---|
| `path` | `z.string()` | — | `src/describe.ts:82` | A path or pattern, with `<placeholders>` for the project / brand / video parts. |
| `access` | `DataFileAccess → src/describe.DataFileAccess` | — | `src/describe.ts:83` |  |
| `purpose` | `z.string()` | — | `src/describe.ts:84` |  |

### `src/describe.DescribedEvent` — zod-object — `src/describe.ts:88-93`

*aliases* `DescribedEvent` `src/describe.ts:94`

| field | type | default | at | note |
|---|---|---|---|---|
| `name` | `z.string()` | — | `src/describe.ts:89` |  |
| `channel` | `z.string().optional()` | — | `src/describe.ts:91` | Where it goes: `socket.io`, `file`, `stdout` … |
| `purpose` | `z.string()` | — | `src/describe.ts:92` |  |

### `src/describe.DescribedSetting` — zod-object — `src/describe.ts:96-101`

*aliases* `DescribedSetting` `src/describe.ts:102`

| field | type | default | at | note |
|---|---|---|---|---|
| `name` | `z.string()` | — | `src/describe.ts:97` |  |
| `where` | `z.string()` | — | `src/describe.ts:99` | Where it lives: `env`, `fli.brand.json`, `<brand root>/-storypilot/settings.json` … |
| `purpose` | `z.string()` | — | `src/describe.ts:100` |  |

### `src/describe.DescribedLink` — zod-object — `src/describe.ts:104`

| field | type | default | at |
|---|---|---|---|
| `label` | `z.string()` | — | `src/describe.ts:104` |
| `href` | `z.string()` | — | `src/describe.ts:104` |

### `src/describe.PartFacts` — zod-object — `src/describe.ts:107-119`

What a part supplies about itself (everything but its commands, which come from its capability set).

*aliases* `PartFacts` `src/describe.ts:120`

| field | type | default | at | note |
|---|---|---|---|---|
| `key` | `z.string()` | — | `src/describe.ts:108` |  |
| `name` | `z.string()` | — | `src/describe.ts:109` |  |
| `purpose` | `z.string()` | — | `src/describe.ts:111` | One paragraph: what the part is for. |
| `version` | `z.string()` | — | `src/describe.ts:112` |  |
| `owner` | `z.string()` | — | `src/describe.ts:114` | Who answers for it: a person, a lane or a repo. |
| `dataFiles` | `z.array(DescribedDataFile).default([]) → src/describe.DescribedDataFile` | `[]` | `src/describe.ts:115` |  |
| `events` | `z.array(DescribedEvent).default([]) → src/describe.DescribedEvent` | `[]` | `src/describe.ts:116` |  |
| `settings` | `z.array(DescribedSetting).default([]) → src/describe.DescribedSetting` | `[]` | `src/describe.ts:117` |  |
| `docs` | `z.array(DescribedLink).default([]) → src/describe.DescribedLink` | `[]` | `src/describe.ts:118` |  |

### `src/describe.DescribedPart` — zod-object — `src/describe.ts:122-132`

*extends* `PartFacts`

*aliases* `DescribedPart` `src/describe.ts:133`

| field | type | default | at | note |
|---|---|---|---|---|
| `key` | `z.string()` | — | `src/describe.ts:108` |  |
| `name` | `z.string()` | — | `src/describe.ts:109` |  |
| `purpose` | `z.string()` | — | `src/describe.ts:111` | One paragraph: what the part is for. |
| `version` | `z.string()` | — | `src/describe.ts:112` |  |
| `owner` | `z.string()` | — | `src/describe.ts:114` | Who answers for it: a person, a lane or a repo. |
| `dataFiles` | `z.array(DescribedDataFile).default([]) → src/describe.DescribedDataFile` | `[]` | `src/describe.ts:115` |  |
| `events` | `z.array(DescribedEvent).default([]) → src/describe.DescribedEvent` | `[]` | `src/describe.ts:116` |  |
| `settings` | `z.array(DescribedSetting).default([]) → src/describe.DescribedSetting` | `[]` | `src/describe.ts:117` |  |
| `docs` | `z.array(DescribedLink).default([]) → src/describe.DescribedLink` | `[]` | `src/describe.ts:118` |  |
| `kind` | `z.enum(['core', 'extension'])` | — | `src/describe.ts:123` |  |
| `namespace` | `z.string().optional()` | — | `src/describe.ts:125` | An extension's verb namespace (`story`, `overlay`, `broll`). |
| `stage` | `z.string().optional()` | — | `src/describe.ts:127` | The pipeline stage box it sits in, when it has one. |
| `contractVersion` | `z.number().int().optional()` | — | `src/describe.ts:128` |  |
| `apps` | `z.array(z.string()).optional()` | — | `src/describe.ts:130` | Other apps this part may call. |
| `commands` | `z.array(DescribedCommand) → src/describe.DescribedCommand` | — | `src/describe.ts:131` |  |

### `src/describe.DescribedApp` — zod-object — `src/describe.ts:135-142`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/describe.ts:136` |
| `version` | `z.string()` | — | `src/describe.ts:137` |
| `gitSha` | `z.string().nullable()` | — | `src/describe.ts:138` |
| `machine` | `z.string()` | — | `src/describe.ts:139` |
| `purpose` | `z.string()` | — | `src/describe.ts:140` |
| `startedAt` | `z.string().nullable()` | — | `src/describe.ts:141` |

### `src/describe.DescribeDocument` — zod-object — `src/describe.ts:144-166`

*aliases* `DescribeDocument` `src/describe.ts:167`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.literal(DESCRIBE_SCHEMA) → src/describe.DESCRIBE_SCHEMA` | — | `src/describe.ts:145` |  |
| `generatedAt` | `z.string()` | — | `src/describe.ts:146` |  |
| `app` | `DescribedApp → src/describe.DescribedApp` | — | `src/describe.ts:147` |  |
| `parts` | `z.array(DescribedPart) → src/describe.DescribedPart` | — | `src/describe.ts:148` |  |
| `totals` | `z.object({ parts: z.number().int(), commands: z.number().int(), read: z.number().int(), write: z.number().int(), longJob: z.number().int(),…` | — | `src/describe.ts:150` | Counts a reader would otherwise have to add up. |
| `usageSince` | `z.string().nullable().optional()` | — | `src/describe.ts:164` | Where the counts live and since when they have been kept; absent when the app keeps none. |
| `docs` | `z.array(DescribedLink).default([]) → src/describe.DescribedLink` | `[]` | `src/describe.ts:165` |  |

### `src/describe.DescribeDocument.totals` — zod-object — `src/describe.ts:150`

| field | type | default | at | note |
|---|---|---|---|---|
| `parts` | `z.number().int()` | — | `src/describe.ts:151` |  |
| `commands` | `z.number().int()` | — | `src/describe.ts:152` |  |
| `read` | `z.number().int()` | — | `src/describe.ts:153` |  |
| `write` | `z.number().int()` | — | `src/describe.ts:154` |  |
| `longJob` | `z.number().int()` | — | `src/describe.ts:155` |  |
| `humanOnly` | `z.number().int()` | — | `src/describe.ts:156` |  |
| `agentOnWord` | `z.number().int().optional()` | — | `src/describe.ts:158` | Verbs (or inputs) an agent may call only with David's word. Absent before v0.45. |
| `used` | `z.number().int().optional()` | — | `src/describe.ts:160` | Only when telemetry is on. |
| `unused` | `z.number().int().optional()` | — | `src/describe.ts:161` |  |

### `src/describe.Json` — type — `src/describe.ts:171-183`

| field | type | default | at |
|---|---|---|---|
| `type` | `?: string \| string[]` | — | `src/describe.ts:172` |
| `enum` | `?: unknown[]` | — | `src/describe.ts:173` |
| `const` | `?: unknown` | — | `src/describe.ts:174` |
| `items` | `?: Json → src/describe.Json` | — | `src/describe.ts:175` |
| `properties` | `?: Record<string, Json & { description?: string }> → src/describe.Json` | — | `src/describe.ts:176` |
| `required` | `?: string[]` | — | `src/describe.ts:177` |
| `anyOf` | `?: Json[] → src/describe.Json` | — | `src/describe.ts:178` |
| `oneOf` | `?: Json[] → src/describe.Json` | — | `src/describe.ts:179` |
| `default` | `?: unknown` | — | `src/describe.ts:180` |
| `description` | `?: string` | — | `src/describe.ts:181` |
| `minimum` | `?: number` | — | `src/describe.ts:182` |

### `src/describe.UsageRecord` — zod-object — `src/describe.ts:291-297`

*aliases* `UsageRecord` `src/describe.ts:298`

| field | type | default | at |
|---|---|---|---|
| `calls` | `z.number().int().min(0)` | — | `src/describe.ts:292` |
| `firstUsed` | `z.string().nullable()` | — | `src/describe.ts:293` |
| `lastUsed` | `z.string().nullable()` | — | `src/describe.ts:294` |
| `lastPrincipal` | `z.string().nullable()` | — | `src/describe.ts:295` |
| `lastFailureMode` | `z.string().nullable()` | — | `src/describe.ts:296` |

### `src/describe.DescribePartOptions` — interface — `src/describe.ts:300-308`

| field | type | default | at |
|---|---|---|---|
| `facts` | `PartFacts → src/describe.PartFacts` | — | `src/describe.ts:301` |
| `kind` | `'core' \| 'extension'` | — | `src/describe.ts:302` |
| `capabilities` | `Readonly<Record<string, CapabilityContract>> → src/capability.CapabilityContract` | — | `src/describe.ts:303` |
| `namespace` | `?: string` | — | `src/describe.ts:304` |
| `stage` | `?: string` | — | `src/describe.ts:305` |
| `contractVersion` | `?: number` | — | `src/describe.ts:306` |
| `apps` | `?: readonly string[]` | — | `src/describe.ts:307` |

### `src/describe.DescribeAppOptions` — interface — `src/describe.ts:310-325`

| field | type | default | at | note |
|---|---|---|---|---|
| `app` | `{ name: string; version: string; gitSha?: string \| null; machine: string; purpose: string; startedAt?: string \| null; }` | — | `src/describe.ts:311` |  |
| `parts` | `readonly DescribePartOptions[] → src/describe.DescribePartOptions` | — | `src/describe.ts:319` |  |
| `usage` | `?: Readonly<Record<string, UsageRecord>> → src/describe.UsageRecord` | — | `src/describe.ts:321` | Per-verb counts; absent → the document carries no `usage`. |
| `usageSince` | `?: string \| null` | — | `src/describe.ts:322` |  |
| `docs` | `?: readonly { label: string; href: string }[]` | — | `src/describe.ts:323` |  |
| `now` | `?: Date` | — | `src/describe.ts:324` |  |

### `src/describe.DescribeAppOptions.app` — type — `src/describe.ts:311-318`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `src/describe.ts:312` |
| `version` | `string` | — | `src/describe.ts:313` |
| `gitSha` | `?: string \| null` | — | `src/describe.ts:314` |
| `machine` | `string` | — | `src/describe.ts:315` |
| `purpose` | `string` | — | `src/describe.ts:316` |
| `startedAt` | `?: string \| null` | — | `src/describe.ts:317` |

### `src/estate.scanned()` — zod-factory (zod-discriminated-union) on `state` — `src/estate.ts:18-28`

A collection that was read, or one that could not be (R12): empty and unscanned are never the same thing.

| variant | shape | default | at |
|---|---|---|---|
| `scanned` | `z.object({ state: z.literal('scanned'), scannedAt: z.iso.datetime(), items: z.array(item) })` | — | `src/estate.ts:20` |
| `unscanned` | `z.object({ state: z.literal('unscanned'), scannedAt: z.iso.datetime(), path: z.string(), message: z.string() })` | — | `src/estate.ts:22` |

### `src/estate.scanned()[state=scanned]` — zod-object — `src/estate.ts:20`

| field | type | default | at |
|---|---|---|---|
| `state` | `z.literal('scanned')` | — | `src/estate.ts:20` |
| `scannedAt` | `z.iso.datetime()` | — | `src/estate.ts:20` |
| `items` | `z.array(item)` | — | `src/estate.ts:20` |

### `src/estate.scanned()[state=unscanned]` — zod-object — `src/estate.ts:21-26`

| field | type | default | at |
|---|---|---|---|
| `state` | `z.literal('unscanned')` | — | `src/estate.ts:22` |
| `scannedAt` | `z.iso.datetime()` | — | `src/estate.ts:23` |
| `path` | `z.string()` | — | `src/estate.ts:24` |
| `message` | `z.string()` | — | `src/estate.ts:25` |

### `src/estate.MemberProject` — zod-object — `src/estate.ts:32-38`

A folder holding a valid `fli.studio.json` (R8).

*aliases* `MemberProject` `src/estate.ts:39`

| field | type | default | at | note |
|---|---|---|---|---|
| `folder` | `z.string()` | — | `src/estate.ts:33` |  |
| `path` | `z.string()` | — | `src/estate.ts:34` |  |
| `parsed` | `ProjectFolder.nullable() → src/project-folder.ProjectFolder` | — | `src/estate.ts:36` | The folder name parsed as `<code>-<slug>`, or `null` when it does not follow that shape. |
| `identity` | `ProjectIdentity → src/identity.ProjectIdentity` | — | `src/estate.ts:37` |  |

### `src/estate.OtherFolder` — zod-object — `src/estate.ts:42-50`

Any other top-level folder (R9): shown as *other folder*, never as an error.

*aliases* `OtherFolder` `src/estate.ts:51`

| field | type | default | at | note |
|---|---|---|---|---|
| `folder` | `z.string()` | — | `src/estate.ts:43` |  |
| `path` | `z.string()` | — | `src/estate.ts:44` |  |
| `looksLikeProject` | `z.boolean()` | — | `src/estate.ts:46` | Named like a project (`d02-cutty-audio-cleanup`) rather than a plain folder (`docs`). |
| `parsed` | `ProjectFolder.nullable() → src/project-folder.ProjectFolder` | — | `src/estate.ts:47` |  |
| `identity` | `z.union([z.literal('absent'), InvalidFile]) → src/results.InvalidFile` | — | `src/estate.ts:49` | `absent`, or the `invalid` result when a `fli.studio.json` is there but not valid. |

### `src/estate.OtherFolder.identity` — zod-union — `src/estate.ts:49`

| variant | shape | default | at |
|---|---|---|---|
| `absent` | `z.literal('absent')` | — | `src/estate.ts:49` |
| `InvalidFile` | `InvalidFile → src/results.InvalidFile` | — | `src/estate.ts:49` |

### `src/estate.ArchivedEntry` — zod-discriminated-union on `kind` — `src/estate.ts:54-64`

One folder directly under `<brandRoot>/archived/` (R13: listed, never descended into).

*aliases* `ArchivedEntry` `src/estate.ts:65`

| variant | shape | default | at |
|---|---|---|---|
| `range` | `z.object({ kind: z.literal('range'), name: z.string(), letter: z.string().regex(/^[a-z]$/), from: z.number().int().min(0).max(99), to: z.nu…` | — | `src/estate.ts:56` |
| `project` | `z.object({ kind: z.literal('project'), name: z.string(), code: ProjectCode, slug: z.string() }) → src/project-folder.ProjectCode` | — | `src/estate.ts:62` |
| `other` | `z.object({ kind: z.literal('other'), name: z.string() })` | — | `src/estate.ts:63` |

### `src/estate.ArchivedEntry[kind=range]` — zod-object — `src/estate.ts:55-61`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('range')` | — | `src/estate.ts:56` |
| `name` | `z.string()` | — | `src/estate.ts:57` |
| `letter` | `z.string().regex(/^[a-z]$/)` | — | `src/estate.ts:58` |
| `from` | `z.number().int().min(0).max(99)` | — | `src/estate.ts:59` |
| `to` | `z.number().int().min(0).max(99)` | — | `src/estate.ts:60` |

### `src/estate.ArchivedEntry[kind=project]` — zod-object — `src/estate.ts:62`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('project')` | — | `src/estate.ts:62` |
| `name` | `z.string()` | — | `src/estate.ts:62` |
| `code` | `ProjectCode → src/project-folder.ProjectCode` | — | `src/estate.ts:62` |
| `slug` | `z.string()` | — | `src/estate.ts:62` |

### `src/estate.ArchivedEntry[kind=other]` — zod-object — `src/estate.ts:63`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('other')` | — | `src/estate.ts:63` |
| `name` | `z.string()` | — | `src/estate.ts:63` |

### `src/estate.ProjectListing` — zod-object — `src/estate.ts:67-73`

*aliases* `ProjectListing` `src/estate.ts:74`

| field | type | default | at |
|---|---|---|---|
| `brandRoot` | `z.string()` | — | `src/estate.ts:68` |
| `scannedAt` | `z.iso.datetime()` | — | `src/estate.ts:69` |
| `members` | `scanned(MemberProject) → src/estate.scanned(), src/estate.MemberProject` | — | `src/estate.ts:70` |
| `otherFolders` | `scanned(OtherFolder) → src/estate.scanned(), src/estate.OtherFolder` | — | `src/estate.ts:71` |
| `archived` | `scanned(ArchivedEntry) → src/estate.scanned(), src/estate.ArchivedEntry` | — | `src/estate.ts:72` |

### `src/estate.ProjectFound` — zod-object — `src/estate.ts:191-196`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('found')` | — | `src/estate.ts:192` |
| `ref` | `z.string()` | — | `src/estate.ts:193` |
| `matchedBy` | `z.enum(['folder', 'id', 'code'])` | — | `src/estate.ts:194` |
| `project` | `MemberProject → src/estate.MemberProject` | — | `src/estate.ts:195` |

### `src/estate.ProjectAmbiguous` — zod-object — `src/estate.ts:197-202`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('ambiguous')` | — | `src/estate.ts:198` |
| `ref` | `z.string()` | — | `src/estate.ts:199` |
| `matchedBy` | `z.enum(['id', 'code'])` | — | `src/estate.ts:200` |
| `candidates` | `z.array(MemberProject) → src/estate.MemberProject` | — | `src/estate.ts:201` |

### `src/estate.ProjectNotAProject` — zod-object — `src/estate.ts:203-207`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('not-a-project')` | — | `src/estate.ts:204` |
| `ref` | `z.string()` | — | `src/estate.ts:205` |
| `folder` | `OtherFolder → src/estate.OtherFolder` | — | `src/estate.ts:206` |

### `src/estate.ProjectNotFound` — zod-object — `src/estate.ts:208`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('not-found')` | — | `src/estate.ts:208` |
| `ref` | `z.string()` | — | `src/estate.ts:208` |

### `src/estate.ProjectUnscanned` — zod-object — `src/estate.ts:209-214`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('unscanned')` | — | `src/estate.ts:210` |
| `ref` | `z.string()` | — | `src/estate.ts:211` |
| `path` | `z.string()` | — | `src/estate.ts:212` |
| `message` | `z.string()` | — | `src/estate.ts:213` |

### `src/estate.ProjectRefusal` — zod-discriminated-union on `kind` — `src/estate.ts:217-222`

Every `resolveProject` outcome except `found`: why a reference did not resolve (R31, C3).

*aliases* `ProjectRefusal` `src/estate.ts:223`

| variant | shape | default | at |
|---|---|---|---|
| `ProjectAmbiguous` | `ProjectAmbiguous → src/estate.ProjectAmbiguous` | — | `src/estate.ts:218` |
| `ProjectNotAProject` | `ProjectNotAProject → src/estate.ProjectNotAProject` | — | `src/estate.ts:219` |
| `ProjectNotFound` | `ProjectNotFound → src/estate.ProjectNotFound` | — | `src/estate.ts:220` |
| `ProjectUnscanned` | `ProjectUnscanned → src/estate.ProjectUnscanned` | — | `src/estate.ts:221` |

### `src/estate.ResolveProjectResult` — zod-discriminated-union on `kind` — `src/estate.ts:225-231`

*aliases* `ResolveProjectResult` `src/estate.ts:232`

| variant | shape | default | at |
|---|---|---|---|
| `ProjectFound` | `ProjectFound → src/estate.ProjectFound` | — | `src/estate.ts:226` |
| `ProjectAmbiguous` | `ProjectAmbiguous → src/estate.ProjectAmbiguous` | — | `src/estate.ts:227` |
| `ProjectNotAProject` | `ProjectNotAProject → src/estate.ProjectNotAProject` | — | `src/estate.ts:228` |
| `ProjectNotFound` | `ProjectNotFound → src/estate.ProjectNotFound` | — | `src/estate.ts:229` |
| `ProjectUnscanned` | `ProjectUnscanned → src/estate.ProjectUnscanned` | — | `src/estate.ts:230` |

### `src/estate.NextCodeResult` — zod-discriminated-union on `kind` — `src/estate.ts:282-289`

*aliases* `NextCodeResult` `src/estate.ts:290`

| variant | shape | default | at |
|---|---|---|---|
| `allocated` | `z.object({ kind: z.literal('allocated'), code: ProjectCode }) → src/project-folder.ProjectCode` | — | `src/estate.ts:283` |
| `refused` | `z.object({ kind: z.literal('refused'), reason: z.enum(['invalid-letter', 'unscanned', 'exhausted']), message: z.string() })` | — | `src/estate.ts:285` |

### `src/estate.NextCodeResult[kind=allocated]` — zod-object — `src/estate.ts:283`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('allocated')` | — | `src/estate.ts:283` |
| `code` | `ProjectCode → src/project-folder.ProjectCode` | — | `src/estate.ts:283` |

### `src/estate.NextCodeResult[kind=refused]` — zod-object — `src/estate.ts:284-288`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/estate.ts:285` |
| `reason` | `z.enum(['invalid-letter', 'unscanned', 'exhausted'])` | — | `src/estate.ts:286` |
| `message` | `z.string()` | — | `src/estate.ts:287` |

### `src/event-schema.shortText` — zod-scalar — `src/event-schema.ts:14`

`z.string().min(1).max(MAX_FIELD_CHARS)`

### `src/event-schema.timestamp` — zod-scalar — `src/event-schema.ts:15`

`z.iso.datetime({ offset: true })`

### `src/event-schema.seqNumber` — zod-scalar — `src/event-schema.ts:17`

`z.int().positive()`

### `src/event-schema.headNumber` — zod-scalar — `src/event-schema.ts:18`

`z.int().nonnegative()`

### `src/event-schema.idsSchema` — zod-object — `src/event-schema.ts:23-28`

*aliases* `ToolEventIds` `src/event-schema.ts:125`

| field | type | default | at |
|---|---|---|---|
| `trace` | `droppedIfBad → src/event-schema.droppedIfBad` | — | `src/event-schema.ts:24` |
| `agent` | `droppedIfBad → src/event-schema.droppedIfBad` | — | `src/event-schema.ts:25` |
| `user` | `droppedIfBad → src/event-schema.droppedIfBad` | — | `src/event-schema.ts:26` |
| `run` | `droppedIfBad → src/event-schema.droppedIfBad` | — | `src/event-schema.ts:27` |

### `src/event-schema.wireEventSchema` — zod-object — `src/event-schema.ts:38-55`

An event as it comes off the wire. Unknown keys (`ok`, `ms`, `error`, `result` …) are stripped.

*aliases* `WireEvent` `src/event-schema.ts:57`

| field | type | default | at | note |
|---|---|---|---|---|
| `seq` | `seqNumber → src/event-schema.seqNumber` | — | `src/event-schema.ts:39` |  |
| `receivedAt` | `timestamp → src/event-schema.timestamp` | — | `src/event-schema.ts:40` |  |
| `t` | `timestamp → src/event-schema.timestamp` | — | `src/event-schema.ts:41` |  |
| `owner` | `shortText → src/event-schema.shortText` | — | `src/event-schema.ts:42` |  |
| `tool` | `shortText → src/event-schema.shortText` | — | `src/event-schema.ts:43` |  |
| `principal` | `droppedIfBad → src/event-schema.droppedIfBad` | — | `src/event-schema.ts:44` |  |
| `params` | `z.unknown().optional()` | — | `src/event-schema.ts:45` |  |
| `ids` | `idsSchema.optional().catch(undefined) → src/event-schema.idsSchema` | — | `src/event-schema.ts:46` |  |
| `sourceId` | `droppedIfBad → src/event-schema.droppedIfBad` | — | `src/event-schema.ts:47` |  |
| `kind` | `eventKind.optional().catch(undefined) → src/event-schema.eventKind` | — | `src/event-schema.ts:49` | Absent from an older emitter: treat as unknown, not as a read. |
| `count` | `z.int().positive().optional().catch(undefined)` | — | `src/event-schema.ts:51` | How many identical reads this one event stands for; absent means 1. |
| `first` | `timestamp.optional().catch(undefined) → src/event-schema.timestamp` | — | `src/event-schema.ts:53` | When the first and last of those calls arrived; `t` equals `first`. |
| `last` | `timestamp.optional().catch(undefined) → src/event-schema.timestamp` | — | `src/event-schema.ts:54` |  |

### `src/event-schema.wirePageSchema` — zod-object — `src/event-schema.ts:69-73`

`GET /events?after=N`. Each event is parsed one at a time, so one bad one cannot sink a page.

| field | type | default | at |
|---|---|---|---|
| `schema` | `z.literal(TOOL_EVENT_SCHEMA) → src/event-schema.TOOL_EVENT_SCHEMA` | — | `src/event-schema.ts:70` |
| `events` | `z.array(z.unknown())` | — | `src/event-schema.ts:71` |
| `head` | `headNumber → src/event-schema.headNumber` | — | `src/event-schema.ts:72` |

### `src/event-schema.headSchema` — zod-object — `src/event-schema.ts:76-80`

`GET /head`. `upSince` is when the service last started; without it an outage stays "not observed".

*aliases* `Head` `src/event-schema.ts:82`

| field | type | default | at |
|---|---|---|---|
| `head` | `headNumber → src/event-schema.headNumber` | — | `src/event-schema.ts:77` |
| `sourceId` | `shortText → src/event-schema.shortText` | — | `src/event-schema.ts:78` |
| `upSince` | `timestamp.optional().catch(undefined) → src/event-schema.timestamp` | — | `src/event-schema.ts:79` |

### `src/event-schema.seqAtSchema` — zod-object — `src/event-schema.ts:85`

`GET /seq-at?t=`: the last seq received strictly before t; 0 if none.

| field | type | default | at |
|---|---|---|---|
| `seq` | `headNumber → src/event-schema.headNumber` | — | `src/event-schema.ts:85` |

### `src/event-schema.ParsedWireEvent` — type-union on `ok` — `src/event-schema.ts:100-101`

| variant | shape | default | at |
|---|---|---|---|
| `true` | `{ ok: true; event: WireEvent }` | — | `src/event-schema.ts:101` |
| `false` | `{ ok: false; seq: number; field: string }` | — | `src/event-schema.ts:101` |

### `src/event-schema.ParsedWireEvent[ok=false]` — type — `src/event-schema.ts:101`

| field | type | default | at |
|---|---|---|---|
| `ok` | `false` | — | `src/event-schema.ts:101` |
| `seq` | `number` | — | `src/event-schema.ts:101` |
| `field` | `string` | — | `src/event-schema.ts:101` |

### `src/event-schema.ParsedWireEvent[ok=true]` — type — `src/event-schema.ts:101`

| field | type | default | at |
|---|---|---|---|
| `ok` | `true` | — | `src/event-schema.ts:101` |
| `event` | `WireEvent → src/event-schema.WireEvent` | — | `src/event-schema.ts:101` |

### `src/event-schema.ownerId` — zod-scalar — `src/event-schema.ts:132`

Owner ids name files under `data/owners/`, so they are restricted to safe characters.

`z.string().regex(/^[a-z0-9][a-z0-9._-]{0,63}$/)`

### `src/event-schema.httpUrl` — zod-scalar — `src/event-schema.ts:135`

Scheme only. Which hosts are allowed is a rule of the registry (spec §5a).

`z.url({ protocol: /^https?$/ })`

### `src/event-schema.ownerAnnounceSchema` — zod-object — `src/event-schema.ts:137-144`

*aliases* `OwnerAnnounce` `src/event-schema.ts:146`

| field | type | default | at |
|---|---|---|---|
| `schema` | `z.literal(OWNER_ANNOUNCE_SCHEMA) → src/event-schema.OWNER_ANNOUNCE_SCHEMA` | — | `src/event-schema.ts:138` |
| `id` | `ownerId → src/event-schema.ownerId` | — | `src/event-schema.ts:139` |
| `name` | `shortText → src/event-schema.shortText` | — | `src/event-schema.ts:140` |
| `parent` | `ownerId.optional() → src/event-schema.ownerId` | — | `src/event-schema.ts:141` |
| `manifest` | `z.strictObject({ url: httpUrl }) → src/event-schema.httpUrl` | — | `src/event-schema.ts:142` |
| `healthUrl` | `httpUrl.optional() → src/event-schema.httpUrl` | — | `src/event-schema.ts:143` |

### `src/event-schema.ownerAnnounceSchema.manifest` — zod-object — `src/event-schema.ts:142`

| field | type | default | at |
|---|---|---|---|
| `url` | `httpUrl → src/event-schema.httpUrl` | — | `src/event-schema.ts:142` |

### `src/failure-codes.FailureCodeTable` — zod-scalar — `src/failure-codes.ts:52`

An app's frozen name → code table.

*aliases* `FailureCodeTable` `src/failure-codes.ts:53`

`z.record(z.string().min(1), z.number().int())`

### `src/failure-codes.Refusal` — zod-object — `src/failure-codes.ts:132-136`

A refusal as data: the name, a neutral sentence saying WHAT IS TRUE (never what to click), and details typed per

*aliases* `Refusal` `src/failure-codes.ts:137`

| field | type | default | at |
|---|---|---|---|
| `failureMode` | `z.string().min(1)` | — | `src/failure-codes.ts:133` |
| `message` | `z.string()` | — | `src/failure-codes.ts:134` |
| `details` | `z.unknown().optional()` | — | `src/failure-codes.ts:135` |

### `src/failure-codes.ForbiddenDetails` — zod-object — `src/failure-codes.ts:140-149`

`forbidden`: this principal may not call the capability. `humanOnly` says no agent ever may.

*aliases* `ForbiddenDetails` `src/failure-codes.ts:150`

| field | type | default | at | note |
|---|---|---|---|---|
| `capability` | `z.string()` | — | `src/failure-codes.ts:141` |  |
| `principal` | `z.string()` | — | `src/failure-codes.ts:142` |  |
| `allowed` | `z.array(z.enum(['human', 'agent', 'cli']))` | — | `src/failure-codes.ts:143` |  |
| `humanOnly` | `z.boolean()` | — | `src/failure-codes.ts:144` |  |
| `permission` | `z.enum(['human', 'agent', 'agent-on-word']).optional()` | — | `src/failure-codes.ts:146` | human · agent · agent-on-word: which of the three states this call is in. |
| `onWord` | `z.enum(['missing', 'invalid']).optional()` | — | `src/failure-codes.ts:148` | On an agent-on-word call: `missing` (no onWord) or `invalid` (a quote too short, a bad channel…). |

### `src/failure-codes.MissingDetails` — zod-object — `src/failure-codes.ts:153`

`missing`: the required fields the call left out.

*aliases* `MissingDetails` `src/failure-codes.ts:154`

| field | type | default | at |
|---|---|---|---|
| `missing` | `z.array(z.string())` | — | `src/failure-codes.ts:153` |

### `src/failure-codes.BusyWork` — zod-object — `src/failure-codes.ts:157-160`

What an app is doing that a quit would lose.

*aliases* `BusyWork` `src/failure-codes.ts:161`

| field | type | default | at |
|---|---|---|---|
| `what` | `z.string()` | — | `src/failure-codes.ts:158` |
| `since` | `z.iso.datetime().optional()` | — | `src/failure-codes.ts:159` |

### `src/failure-codes.AppBusyDetails` — zod-object — `src/failure-codes.ts:164`

`app-busy`: what is in progress, so a caller can wait and retry rather than force it.

*aliases* `AppBusyDetails` `src/failure-codes.ts:165`

| field | type | default | at |
|---|---|---|---|
| `busy` | `z.array(BusyWork) → src/failure-codes.BusyWork` | — | `src/failure-codes.ts:164` |

### `src/flitools.TranscriptFiles` — zod-object — `src/flitools.ts:15`

Where a transcript's three files live: json (words + timings), srt, txt.

*aliases* `TranscriptFiles` `src/flitools.ts:16`

| field | type | default | at |
|---|---|---|---|
| `json` | `z.string()` | — | `src/flitools.ts:15` |
| `srt` | `z.string()` | — | `src/flitools.ts:15` |
| `txt` | `z.string()` | — | `src/flitools.ts:15` |

### `src/flitools.TranscriptJob` — zod-object — `src/flitools.ts:22-33`

One FliTools job (`transcribe.jobs`, or `transcribe.run { wait: false }`).

*aliases* `TranscriptJob` `src/flitools.ts:34`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.string()` | — | `src/flitools.ts:23` |  |
| `status` | `TranscriptJobStatus → src/flitools.TranscriptJobStatus` | — | `src/flitools.ts:24` |  |
| `phase` | `z.string()` | — | `src/flitools.ts:25` |  |
| `pct` | `z.number()` | — | `src/flitools.ts:26` |  |
| `source` | `z.string()` | — | `src/flitools.ts:28` | The recording's absolute path. |
| `app` | `z.string()` | — | `src/flitools.ts:29` |  |
| `project` | `z.string()` | — | `src/flitools.ts:30` |  |
| `queuedAt` | `z.string()` | — | `src/flitools.ts:31` |  |
| `error` | `z.string().optional()` | — | `src/flitools.ts:32` |  |

### `src/flitools.TranscriptFound` — zod-object — `src/flitools.ts:37-43`

`transcribe.find`: is there a transcript for this recording, and is it for its current content.

*aliases* `TranscriptFound` `src/flitools.ts:44`

| field | type | default | at |
|---|---|---|---|
| `path` | `z.string()` | — | `src/flitools.ts:38` |
| `files` | `TranscriptFiles → src/flitools.TranscriptFiles` | — | `src/flitools.ts:39` |
| `exists` | `z.boolean()` | — | `src/flitools.ts:40` |
| `current` | `z.boolean()` | — | `src/flitools.ts:41` |
| `wordTimings` | `z.boolean()` | — | `src/flitools.ts:42` |

### `src/flitools.FliToolsAnswer` — type-union on `kind` — `src/flitools.ts:46-49`

| variant | shape | default | at |
|---|---|---|---|
| `ok` | `{ kind: 'ok'; value: T }` | — | `src/flitools.ts:47` |
| `refused` | `{ kind: 'refused'; failureMode: string; message: string; details?: unknown }` | — | `src/flitools.ts:48` |
| `unavailable` | `{ kind: 'unavailable'; reason: string }` | — | `src/flitools.ts:49` |

### `src/flitools.FliToolsAnswer[kind=ok]` — type — `src/flitools.ts:47`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'ok'` | — | `src/flitools.ts:47` |
| `value` | `T` | — | `src/flitools.ts:47` |

### `src/flitools.FliToolsAnswer[kind=refused]` — type — `src/flitools.ts:48`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'refused'` | — | `src/flitools.ts:48` |
| `failureMode` | `string` | — | `src/flitools.ts:48` |
| `message` | `string` | — | `src/flitools.ts:48` |
| `details` | `?: unknown` | — | `src/flitools.ts:48` |

### `src/flitools.FliToolsAnswer[kind=unavailable]` — type — `src/flitools.ts:49`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'unavailable'` | — | `src/flitools.ts:49` |
| `reason` | `string` | — | `src/flitools.ts:49` |

### `src/flitools.FliToolsOptions` — interface — `src/flitools.ts:51-68`

| field | type | default | at | note |
|---|---|---|---|---|
| `app` | `string` | — | `src/flitools.ts:53` | The calling app; FliTools records it and scopes its queue by it. Sent as `agent:<app>`. |
| `url` | `?: string` | — | `src/flitools.ts:59` | A shared FliTools on another machine, reached through Tailscale Serve (e.g. `https://<host>.<tailnet>.ts.net:8443`). |
| `controlFile` | `?: string` | — | `src/flitools.ts:61` | FliTools' control file. Default `<home>/Library/Application Support/flitools/control.json`. |
| `home` | `?: string` | — | `src/flitools.ts:62` |  |
| `timeoutMs` | `?: number` | — | `src/flitools.ts:63` |  |
| `ids` | `?: ToolEventIds → src/event-schema.ToolEventIds` | — | `src/flitools.ts:65` | The ids of the call being served (`observer.called`), so FliTools' event carries the trace and original caller. |
| `onBehalfOf` | `?: string` | — | `src/flitools.ts:67` | Who made that call (its principal), when `ids` names no earlier caller. |

### `src/flitools.TranscribeOptions` — interface — `src/flitools.ts:70-76`

*extends* `FliToolsOptions`

| field | type | default | at | note |
|---|---|---|---|---|
| `project` | `?: string` | — | `src/flitools.ts:71` |  |
| `wait` | `?: boolean` | — | `src/flitools.ts:73` | Default true: answer with the transcript. false: answer with the queued job. |
| `language` | `?: string` | — | `src/flitools.ts:74` |  |
| `vocabulary` | `?: string[]` | — | `src/flitools.ts:75` |  |

### `src/flitools.FliToolsEndpoint` — type — `src/flitools.ts:79`

Where a FliTools door is, and the token it wants (none for a shared FliTools behind Serve).

| field | type | default | at |
|---|---|---|---|
| `base` | `string` | — | `src/flitools.ts:79` |
| `token` | `string \| null` | — | `src/flitools.ts:79` |
| `remote` | `boolean` | — | `src/flitools.ts:79` |

### `src/flitools.FliToolsJobBase` — zod-object — `src/flitools.ts:222-228`

The shape every FliTools job view shares (transcribe, audio, face, listen). Looser views pass through as `T`.

*aliases* `FliToolsJobBase` `src/flitools.ts:229`

| field | type | default | at |
|---|---|---|---|
| `id` | `z.string()` | — | `src/flitools.ts:223` |
| `status` | `z.enum(['queued', 'running', 'done', 'failed'])` | — | `src/flitools.ts:224` |
| `phase` | `z.string().optional()` | — | `src/flitools.ts:225` |
| `pct` | `z.number().optional()` | — | `src/flitools.ts:226` |
| `error` | `z.string().optional()` | — | `src/flitools.ts:227` |

### `src/flitools.WaitForJobOptions` — interface — `src/flitools.ts:240-250`

*extends* `FliToolsOptions`

| field | type | default | at | note |
|---|---|---|---|---|
| `pollMs` | `?: number` | — | `src/flitools.ts:242` | Poll gap. Default 1000. |
| `timeoutMs` | `?: number` | — | `src/flitools.ts:244` | Give up after this long and say so plainly. Default 45 minutes (one job at a time; a long file takes minutes). |
| `onProgress` | `?: (job: FliToolsJobBase) => void → src/flitools.FliToolsJobBase` | — | `src/flitools.ts:246` | Called on every poll with the job as FliTools reports it. |
| `sleep` | `?: (ms: number) => Promise<void>` | — | `src/flitools.ts:248` | Injected so a test needs no real wait. |
| `now` | `?: () => number` | — | `src/flitools.ts:249` |  |

### `src/gitignore-rules.Tag` — zod-scalar — `src/gitignore-rules.ts:24`

`z.string().regex(/^[A-Z][A-Z0-9-]*$/, 'a reason tag is UPPER-KEBAB (DAMIT-MASTER)')`

### `src/gitignore-rules.GitignoreOverlayRule` — zod-object — `src/gitignore-rules.ts:38-42`

A brand's own rule, kept in its `fli.brand.json` (`gitignore: [...]`) so it travels with the repo.

*aliases* `GitignoreOverlayRule` `src/gitignore-rules.ts:43`

| field | type | default | at |
|---|---|---|---|
| `pattern` | `GitignorePattern → src/gitignore-rules.GitignorePattern` | — | `src/gitignore-rules.ts:39` |
| `reason` | `Tag → src/gitignore-rules.Tag` | — | `src/gitignore-rules.ts:40` |
| `note` | `OneLine('a note').optional() → src/gitignore-rules.OneLine` | — | `src/gitignore-rules.ts:41` |

### `src/gitignore-rules.GitignoreGroup` — zod-object — `src/gitignore-rules.ts:45-49`

*aliases* `GitignoreGroup` `src/gitignore-rules.ts:50`

| field | type | default | at |
|---|---|---|---|
| `reason` | `Tag → src/gitignore-rules.Tag` | — | `src/gitignore-rules.ts:46` |
| `note` | `z.string()` | — | `src/gitignore-rules.ts:47` |
| `patterns` | `z.array(z.string())` | — | `src/gitignore-rules.ts:48` |

### `src/gitignore-rules.GitignoreRenderOptions` — interface — `src/gitignore-rules.ts:166-170`

| field | type | default | at | note |
|---|---|---|---|---|
| `brand` | `string` | — | `src/gitignore-rules.ts:168` | The brand key (`aitldr`), as in `fli.brand.json`. Named in the marker; no path, host or user ever is. |
| `overlay` | `?: readonly GitignoreOverlayRule[] → src/gitignore-rules.GitignoreOverlayRule` | — | `src/gitignore-rules.ts:169` |  |

### `src/gitignore-rules.Located` — interface — `src/gitignore-rules.ts:199-204`

| field | type | default | at | note |
|---|---|---|---|---|
| `start` | `number` | — | `src/gitignore-rules.ts:201` | Offset of the BEGIN line's first character. |
| `end` | `number` | — | `src/gitignore-rules.ts:203` | Offset just past the END line's newline (or the end of the file). |

### `src/gitignore-rules.GitignoreRenderResult` — zod-object — `src/gitignore-rules.ts:243-257`

*aliases* `GitignoreRenderResult` `src/gitignore-rules.ts:258`

| field | type | default | at | note |
|---|---|---|---|---|
| `status` | `z.enum(['created', 'updated', 'unchanged', 'refused'])` | — | `src/gitignore-rules.ts:244` |  |
| `content` | `z.string()` | — | `src/gitignore-rules.ts:246` | The whole file after the render (the existing text, untouched, when refused). |
| `added` | `z.array(z.string())` | — | `src/gitignore-rules.ts:248` | Lines in the new block that were not in the old one. |
| `removed` | `z.array(z.string())` | — | `src/gitignore-rules.ts:250` | Lines in the old block that are not in the new one. |
| `legacyDuplicates` | `z.array(z.string())` | — | `src/gitignore-rules.ts:252` | Hand-written pattern lines outside the block that the block now also emits: reported, never deleted. |
| `blockNotLast` | `z.boolean()` | — | `src/gitignore-rules.ts:254` | The block is not the last thing in the file: a hand rule after it could undo a re-include. Reported, not moved. |
| `message` | `z.string().optional()` | — | `src/gitignore-rules.ts:256` | Why a render was refused: the markers are broken. |

### `src/gitignore-rules.GitignoreCheckResult` — zod-object — `src/gitignore-rules.ts:339-355`

*aliases* `GitignoreCheckResult` `src/gitignore-rules.ts:356`

| field | type | default | at | note |
|---|---|---|---|---|
| `status` | `z.enum(['ok', 'drift', 'no-block', 'broken-markers'])` | — | `src/gitignore-rules.ts:341` | `ok`: the block is what would be rendered. `drift`: it differs. `no-block`: never generated. `broken-markers`. |
| `ok` | `z.boolean()` | — | `src/gitignore-rules.ts:343` | `status === 'ok'`: the exit code of a hook or a fleet sweep is non-zero for everything else. |
| `missing` | `z.array(z.string())` | — | `src/gitignore-rules.ts:345` | Lines the rendered block has that the file's does not. |
| `extra` | `z.array(z.string())` | — | `src/gitignore-rules.ts:347` | Lines the file's block has that the rendered one does not (someone edited between the markers). |
| `fileBaseVersion` | `z.number().int().nullable()` | — | `src/gitignore-rules.ts:349` | The base version in the file's marker, when there is one. |
| `baseVersion` | `z.number().int()` | — | `src/gitignore-rules.ts:350` |  |
| `reason` | `z.string().optional()` | — | `src/gitignore-rules.ts:352` | Why, in a sentence, when not ok. |
| `legacyDuplicates` | `z.array(z.string())` | — | `src/gitignore-rules.ts:353` |  |
| `blockNotLast` | `z.boolean()` | — | `src/gitignore-rules.ts:354` |  |

### `src/gitignore.TrackedIgnored` — zod-object — `src/gitignore.ts:23-28`

*aliases* `TrackedIgnored` `src/gitignore.ts:29`

| field | type | default | at | note |
|---|---|---|---|---|
| `count` | `z.number().int()` | — | `src/gitignore.ts:25` | How many committed files the rendered rules now ignore. Ignoring a path does not untrack it. |
| `files` | `z.array(z.string())` | — | `src/gitignore.ts:27` | The first 100, `/`-separated, exactly as git names them (`core.quotepath=false`: no octal escapes). |

### `src/gitignore.GitignoreOptions` — interface — `src/gitignore.ts:31-40`

| field | type | default | at | note |
|---|---|---|---|---|
| `check` | `?: boolean` | — | `src/gitignore.ts:33` | Check only: write nothing. |
| `brand` | `?: string` | — | `src/gitignore.ts:35` | The brand key; default `fli.brand.json`'s `brand`, else the folder name without `v-`. |
| `overlay` | `?: readonly GitignoreOverlayRule[] → src/gitignore-rules.GitignoreOverlayRule` | — | `src/gitignore.ts:37` | Override the overlay (a scratch run); default `fli.brand.json`'s `gitignore`. |
| `tracked` | `?: boolean` | — | `src/gitignore.ts:39` | List tracked files the rules ignore (needs `git`; default `true` for a check). `null` in the result when git cannot say. |

### `src/gitignore.GitignoreRefusal` — zod-object — `src/gitignore.ts:42-47`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/gitignore.ts:43` |
| `reason` | `z.enum(['no-brand-root', 'brand-settings-invalid', 'damaged-markers', 'io-error'])` | — | `src/gitignore.ts:44` |
| `path` | `z.string()` | — | `src/gitignore.ts:45` |
| `message` | `z.string()` | — | `src/gitignore.ts:46` |

### `src/gitignore.GitignoreRenderedFile` — zod-object — `src/gitignore.ts:49-56`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.literal('rendered')` | — | `src/gitignore.ts:50` |  |
| `path` | `z.string()` | — | `src/gitignore.ts:51` |  |
| `wrote` | `z.boolean()` | — | `src/gitignore.ts:53` | `true` when the file on disk was changed (never in a check). |
| `render` | `GitignoreRenderResult → src/gitignore-rules.GitignoreRenderResult` | — | `src/gitignore.ts:54` |  |
| `trackedIgnored` | `TrackedIgnored.nullable() → src/gitignore.TrackedIgnored` | — | `src/gitignore.ts:55` |  |

### `src/gitignore.GitignoreCheckedFile` — zod-object — `src/gitignore.ts:57-62`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('checked')` | — | `src/gitignore.ts:58` |
| `path` | `z.string()` | — | `src/gitignore.ts:59` |
| `check` | `GitignoreCheckResult → src/gitignore-rules.GitignoreCheckResult` | — | `src/gitignore.ts:60` |
| `trackedIgnored` | `TrackedIgnored.nullable() → src/gitignore.TrackedIgnored` | — | `src/gitignore.ts:61` |

### `src/gitignore.GitignoreResult` — zod-union on `kind` — `src/gitignore.ts:63-67`

*aliases* `GitignoreResult` `src/gitignore.ts:68`

| variant | shape | default | at |
|---|---|---|---|
| `GitignoreRenderedFile` | `GitignoreRenderedFile → src/gitignore.GitignoreRenderedFile` | — | `src/gitignore.ts:64` |
| `GitignoreCheckedFile` | `GitignoreCheckedFile → src/gitignore.GitignoreCheckedFile` | — | `src/gitignore.ts:65` |
| `GitignoreRefusal` | `GitignoreRefusal → src/gitignore.GitignoreRefusal` | — | `src/gitignore.ts:66` |

### `src/groups.GroupMember` — zod-object — `src/groups.ts:37-44`

*aliases* `GroupMember` `src/groups.ts:45`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.uuid()` | — | `src/groups.ts:39` | The project's identity `id`. |
| `code` | `ProjectCode → src/project-folder.ProjectCode` | — | `src/groups.ts:41` | The project's code when it was added; display only. |
| `label` | `z.string().min(1).optional()` | — | `src/groups.ts:43` | A label for the member in an ordered group ("Day 5"); absent → the project's name. |

### `src/groups.GroupFile` — zod-object — `src/groups.ts:51-62`

`groups/<id>/fli.group.json`. Loose on purpose: a field written by a newer copy survives a write by this one (the

*aliases* `GroupFile` `src/groups.ts:63`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.literal(1)` | — | `src/groups.ts:52` |  |
| `id` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/groups.ts:54` | The folder name under `groups/`. |
| `brand` | `z.string().min(1)` | — | `src/groups.ts:55` |  |
| `title` | `z.string().min(1)` | — | `src/groups.ts:56` |  |
| `ordered` | `z.boolean()` | — | `src/groups.ts:58` | true: numbered in `members` order. false: no order (shown by code). |
| `note` | `z.string().min(1).optional()` | — | `src/groups.ts:59` |  |
| `createdAt` | `z.iso.datetime({ offset: true })` | — | `src/groups.ts:60` |  |
| `members` | `z.array(GroupMember) → src/groups.GroupMember` | — | `src/groups.ts:61` |  |

### `src/groups.Group` — zod-object — `src/groups.ts:69-78`

A group as readers see it, from either folder. `home: 'series'` is an older series file (always ordered, no note).

*aliases* `Group` `src/groups.ts:79`

| field | type | default | at |
|---|---|---|---|
| `id` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/groups.ts:70` |
| `brand` | `z.string().min(1)` | — | `src/groups.ts:71` |
| `title` | `z.string().min(1)` | — | `src/groups.ts:72` |
| `ordered` | `z.boolean()` | — | `src/groups.ts:73` |
| `note` | `z.string().min(1).optional()` | — | `src/groups.ts:74` |
| `createdAt` | `z.iso.datetime({ offset: true })` | — | `src/groups.ts:75` |
| `members` | `z.array(GroupMember) → src/groups.GroupMember` | — | `src/groups.ts:76` |
| `home` | `GroupHome → src/groups.GroupHome` | — | `src/groups.ts:77` |

### `src/groups.ReadGroupResult` — zod-union on `kind` — `src/groups.ts:81-90`

*aliases* `ReadGroupResult` `src/groups.ts:91`

| variant | shape | default | at |
|---|---|---|---|
| `valid` | `z.object({ kind: z.literal('valid'), path: z.string(), value: Group }) → src/groups.Group` | — | `src/groups.ts:82` |
| `invalid` | `z.object({ kind: z.literal('invalid'), path: z.string(), reason: z.enum(['unreadable', 'not-json', 'schema']), message: z.string() })` | — | `src/groups.ts:84` |
| `null` | `z.null()` | — | `src/groups.ts:89` |

### `src/groups.ReadGroupResult[kind=valid]` — zod-object — `src/groups.ts:82`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('valid')` | — | `src/groups.ts:82` |
| `path` | `z.string()` | — | `src/groups.ts:82` |
| `value` | `Group → src/groups.Group` | — | `src/groups.ts:82` |

### `src/groups.ReadGroupResult[kind=invalid]` — zod-object — `src/groups.ts:83-88`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('invalid')` | — | `src/groups.ts:84` |
| `path` | `z.string()` | — | `src/groups.ts:85` |
| `reason` | `z.enum(['unreadable', 'not-json', 'schema'])` | — | `src/groups.ts:86` |
| `message` | `z.string()` | — | `src/groups.ts:87` |

### `src/groups.GroupListing` — zod-object — `src/groups.ts:93-97`

*aliases* `GroupListing` `src/groups.ts:98`

| field | type | default | at | note |
|---|---|---|---|---|
| `groups` | `z.array(Group) → src/groups.Group` | — | `src/groups.ts:94` |  |
| `invalid` | `z.array(z.object({ folder: z.string(), message: z.string() }))` | — | `src/groups.ts:96` | Folders (`groups/<id>` or `series/<id>`) whose file is missing or unusable: listed, never hidden. |

### `src/groups.GroupListing.invalid[]` — zod-object — `src/groups.ts:96`

| field | type | default | at |
|---|---|---|---|
| `folder` | `z.string()` | — | `src/groups.ts:96` |
| `message` | `z.string()` | — | `src/groups.ts:96` |

### `src/groups.GroupRefusal` — zod-object — `src/groups.ts:242-249`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/groups.ts:243` |  |
| `reason` | `GroupRefusalReason → src/groups.GroupRefusalReason` | — | `src/groups.ts:244` |  |
| `path` | `z.string()` | — | `src/groups.ts:245` |  |
| `message` | `z.string()` | — | `src/groups.ts:246` |  |
| `holder` | `z.object({ id: z.string(), title: z.string() }).optional()` | — | `src/groups.ts:248` | For `in-another-ordered-group`: the ordered group the project is already in. |

### `src/groups.GroupRefusal.holder` — zod-object — `src/groups.ts:248`

| field | type | default | at |
|---|---|---|---|
| `id` | `z.string()` | — | `src/groups.ts:248` |
| `title` | `z.string()` | — | `src/groups.ts:248` |

### `src/groups.ChangeGroupResult` — zod-union on `kind` — `src/groups.ts:251-254`

*aliases* `ChangeGroupResult` `src/groups.ts:255`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `z.object({ kind: z.literal('written'), path: z.string(), group: Group }) → src/groups.Group` | — | `src/groups.ts:252` |
| `GroupRefusal` | `GroupRefusal → src/groups.GroupRefusal` | — | `src/groups.ts:253` |

### `src/groups.ChangeGroupResult[kind=written]` — zod-object — `src/groups.ts:252`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('written')` | — | `src/groups.ts:252` |
| `path` | `z.string()` | — | `src/groups.ts:252` |
| `group` | `Group → src/groups.Group` | — | `src/groups.ts:252` |

### `src/groups.ChangeGroupOptions` — interface — `src/groups.ts:257-262`

| field | type | default | at | note |
|---|---|---|---|---|
| `waitMs` | `?: number` | — | `src/groups.ts:259` | How long to wait for another writer's lock (default 3 s). |
| `staleMs` | `?: number` | — | `src/groups.ts:261` | A lock older than this is a crashed writer's and is broken (default 10 s). |

### `src/groups.GroupRef` — zod-object — `src/groups.ts:525`

| field | type | default | at |
|---|---|---|---|
| `brand` | `z.string().min(1)` | — | `src/groups.ts:525` |
| `group` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/groups.ts:525` |

### `src/groups.Changed` — zod-object — `src/groups.ts:526`

| field | type | default | at |
|---|---|---|---|
| `path` | `z.string()` | — | `src/groups.ts:526` |
| `group` | `Group → src/groups.Group` | — | `src/groups.ts:526` |

### `src/guide-doc.GuideDocAppliesTo` — zod-object — `src/guide-doc.ts:44-49`

*aliases* `GuideDocAppliesTo` `src/guide-doc.ts:50`

| field | type | default | at |
|---|---|---|---|
| `form` | `z.enum(['story', 'tutorial', 'sales']).optional()` | — | `src/guide-doc.ts:46` |
| `length` | `z.enum(['short', 'long']).optional()` | — | `src/guide-doc.ts:47` |

### `src/guide-doc.OptText` — zod-scalar — `src/guide-doc.ts:75`

`z.string().trim().min(1).nullable().optional()`

### `src/guide-doc.guideDocWith()` — zod-factory — `src/guide-doc.ts:90-113`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.literal(GUIDE_SCHEMA) → src/guide-doc.GUIDE_SCHEMA` | — | `src/guide-doc.ts:92` |  |
| `id` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/guide-doc.ts:93` |  |
| `label` | `z.string().trim().min(1)` | — | `src/guide-doc.ts:94` |  |
| `type` | `z.preprocess(normaliseGuideType, typeIn(types)) → src/guide-doc.normaliseGuideType, src/guide-doc.typeIn` | — | `src/guide-doc.ts:95` |  |
| `level` | `GuideDocLevel → src/guide-doc.GuideDocLevel` | — | `src/guide-doc.ts:96` |  |
| `gist` | `z.string().trim().min(1).refine((s) => !/[\r\n]/.test(s), 'must be one line')` | — | `src/guide-doc.ts:98` | ONE line: what this guide tells the writer. Shown as the card's one-liner. |
| `appliesTo` | `GuideDocAppliesTo.optional() → src/guide-doc.GuideDocAppliesTo` | — | `src/guide-doc.ts:103` |  |
| `brands` | `z.array(z.string().min(1)).optional()` | — | `src/guide-doc.ts:104` |  |
| `part` | `OptText → src/guide-doc.OptText` | — | `src/guide-doc.ts:105` |  |
| `style` | `OptText → src/guide-doc.OptText` | — | `src/guide-doc.ts:106` |  |
| `narrator` | `OptText → src/guide-doc.OptText` | — | `src/guide-doc.ts:107` |  |
| `author` | `OptText → src/guide-doc.OptText` | — | `src/guide-doc.ts:108` |  |
| `layer` | `GuideDocLayer.optional() → src/guide-doc.GuideDocLayer` | — | `src/guide-doc.ts:109` |  |
| `canonical_source` | `OptText → src/guide-doc.OptText` | — | `src/guide-doc.ts:110` |  |
| `owner` | `OptText → src/guide-doc.OptText` | — | `src/guide-doc.ts:111` |  |
| `promotedTo` | `z.array(z.string().min(1)).optional()` | — | `src/guide-doc.ts:112` |  |

### `src/guide-doc.ParsedGuide` — type-union — `src/guide-doc.ts:121-132`

| variant | shape | default | at |
|---|---|---|---|
| `header` | `{ header: GuideDoc; body: string }` | — | `src/guide-doc.ts:122` |
| `error` | `{ /** One short reason, for the card: `no guide header`, `invalid: missing gist`, `invalid: type must be …`. */ error: string; /** Every pr…` | — | `src/guide-doc.ts:125` |

### `src/guide-doc.ParsedGuide[0]` — type — `src/guide-doc.ts:122`

| field | type | default | at |
|---|---|---|---|
| `header` | `GuideDoc → src/guide-doc.GuideDoc` | — | `src/guide-doc.ts:122` |
| `body` | `string` | — | `src/guide-doc.ts:122` |

### `src/guide-doc.ParsedGuide[1]` — type — `src/guide-doc.ts:123-132`

| field | type | default | at | note |
|---|---|---|---|---|
| `error` | `string` | — | `src/guide-doc.ts:125` | One short reason, for the card: `no guide header`, `invalid: missing gist`, `invalid: type must be …`. |
| `issues` | `string[]` | — | `src/guide-doc.ts:127` | Every problem found (each `key: message`); empty for a file with no header. |
| `body` | `string` | — | `src/guide-doc.ts:129` | The file's text after any frontmatter, so a reader can still show or summarise it. |
| `raw` | `Record<string, unknown> \| null` | — | `src/guide-doc.ts:131` | The header as read, when there was one. |

### `src/guide-doc.ParseGuideOptions` — interface — `src/guide-doc.ts:147-149`

What `parseGuide` may be told: the guide types it accepts (default `GUIDE_DOC_TYPES`).

| field | type | default | at |
|---|---|---|---|
| `types` | `?: readonly string[]` | — | `src/guide-doc.ts:148` |

### `src/help.HelpRow` — zod-object — `src/help.ts:21`

One row of the sheet: the key(s) and what they do.

*aliases* `HelpRow` `src/help.ts:22`

| field | type | default | at |
|---|---|---|---|
| `keys` | `z.string()` | — | `src/help.ts:21` |
| `what` | `z.string()` | — | `src/help.ts:21` |

### `src/help.HelpGroup` — zod-object — `src/help.ts:24`

*aliases* `HelpGroup` `src/help.ts:25`

| field | type | default | at |
|---|---|---|---|
| `group` | `z.string()` | — | `src/help.ts:24` |
| `rows` | `z.array(HelpRow) → src/help.HelpRow` | — | `src/help.ts:24` |

### `src/help.HelpScreen` — zod-object — `src/help.ts:27`

*aliases* `HelpScreen` `src/help.ts:28`

| field | type | default | at |
|---|---|---|---|
| `title` | `z.string()` | — | `src/help.ts:27` |
| `groups` | `z.array(HelpGroup) → src/help.HelpGroup` | — | `src/help.ts:27` |

### `src/hooks-setup.HooksSetup` — type — `src/hooks-setup.ts:16`

| field | type | default | at |
|---|---|---|---|
| `installed` | `boolean` | — | `src/hooks-setup.ts:16` |
| `message` | `string` | — | `src/hooks-setup.ts:16` |

### `src/identity.ProjectLanguage` — zod-scalar — `src/identity.ts:28`

A spoken language, as a lower-case ISO 639-1 code (`en`, `th`).

`z.string().regex(/^[a-z]{2}$/)`

### `src/identity.ProjectIdentity` — zod-object — `src/identity.ts:31-46`

*aliases* `ProjectIdentity` `src/identity.ts:47`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.literal(1)` | — | `src/identity.ts:32` |  |
| `id` | `z.uuid()` | — | `src/identity.ts:33` |  |
| `brand` | `z.string().min(1)` | — | `src/identity.ts:34` |  |
| `code` | `ProjectCode → src/project-folder.ProjectCode` | — | `src/identity.ts:35` |  |
| `name` | `z.string().min(1)` | — | `src/identity.ts:36` |  |
| `createdAt` | `z.iso.datetime({ offset: true })` | — | `src/identity.ts:37` |  |
| `aspect` | `ProjectAspect.optional() → src/identity.ProjectAspect` | — | `src/identity.ts:39` | Intent (B584): the aspect the videos are made for. Absent → `16:9` (`projectIntents`). |
| `languages` | `z.array(ProjectLanguage).min(1).optional() → src/identity.ProjectLanguage` | — | `src/identity.ts:41` | Intent (B584): what is spoken, dominant first — `["en"]`, `["th"]`, `["en","th"]`. Absent → `["en"]`. |
| `shape` | `ProjectShape.optional() → src/identity.ProjectShape` | — | `src/identity.ts:43` | Hint (§8): `single` \| `shorts` \| `episodes`. Absent → `single`. No behaviour yet. |
| `transcription` | `TranscriptionChoice.optional() → src/brand-settings.TranscriptionChoice` | — | `src/identity.ts:45` | The project's transcription providers, over the brand's and the suite's (FliTools reads them). |

### `src/identity.Refused()` — zod-factory — `src/identity.ts:57-63`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/identity.ts:59` |
| `reason` | `z.literal(reason)` | — | `src/identity.ts:60` |
| `path` | `z.string()` | — | `src/identity.ts:61` |
| `message` | `z.string()` | — | `src/identity.ts:62` |

### `src/identity.WriteIdentityResult` — zod-union on `kind` — `src/identity.ts:65-71`

*aliases* `WriteIdentityResult` `src/identity.ts:72`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `z.object({ kind: z.literal('written'), path: z.string(), replaced: z.boolean() })` | — | `src/identity.ts:66` |
| `Refused('invalid-input')` | `Refused('invalid-input') → src/identity.Refused()` | — | `src/identity.ts:67` |
| `Refused('different-id').extend({ existingId: z.string() })` | `Refused('different-id').extend({ existingId: z.string() }) → src/identity.Refused()` | — | `src/identity.ts:68` |
| `Refused('existing-invalid')` | `Refused('existing-invalid') → src/identity.Refused()` | — | `src/identity.ts:69` |
| `Refused('io-error')` | `Refused('io-error') → src/identity.Refused()` | — | `src/identity.ts:70` |

### `src/identity.WriteIdentityResult[kind=written]` — zod-object — `src/identity.ts:66`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('written')` | — | `src/identity.ts:66` |
| `path` | `z.string()` | — | `src/identity.ts:66` |
| `replaced` | `z.boolean()` | — | `src/identity.ts:66` |

### `src/identity.WriteIdentityResult[2]` — zod-object — `src/identity.ts:68`

*extends* `Refused(...)`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/identity.ts:59` |
| `reason` | `z.literal(reason)` | — | `src/identity.ts:60` |
| `path` | `z.string()` | — | `src/identity.ts:61` |
| `message` | `z.string()` | — | `src/identity.ts:62` |
| `existingId` | `z.string()` | — | `src/identity.ts:68` |

### `src/identity.AdoptIdentityResult` — zod-union — `src/identity.ts:178-189`

*aliases* `AdoptIdentityResult` `src/identity.ts:190`

| variant | shape | default | at |
|---|---|---|---|
| `object` | `z.object({ /** `created`: a new `fli.studio.json`. `updated`: the same `id`, other fields changed. `kept`: nothing to change. */ kind: z.en… → src/identity.ProjectIdentity` | — | `src/identity.ts:179` |
| `Refused('invalid-input')` | `Refused('invalid-input') → src/identity.Refused()` | — | `src/identity.ts:185` |
| `Refused('different-id').extend({ existingId: z.string() })` | `Refused('different-id').extend({ existingId: z.string() }) → src/identity.Refused()` | — | `src/identity.ts:186` |
| `Refused('existing-invalid')` | `Refused('existing-invalid') → src/identity.Refused()` | — | `src/identity.ts:187` |
| `Refused('io-error')` | `Refused('io-error') → src/identity.Refused()` | — | `src/identity.ts:188` |

### `src/identity.AdoptIdentityResult[0]` — zod-object — `src/identity.ts:179-184`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.enum(['created', 'updated', 'kept'])` | — | `src/identity.ts:181` | `created`: a new `fli.studio.json`. `updated`: the same `id`, other fields changed. `kept`: nothing to change. |
| `path` | `z.string()` | — | `src/identity.ts:182` |  |
| `identity` | `ProjectIdentity → src/identity.ProjectIdentity` | — | `src/identity.ts:183` |  |

### `src/identity.AdoptIdentityResult[2]` — zod-object — `src/identity.ts:186`

*extends* `Refused(...)`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/identity.ts:59` |
| `reason` | `z.literal(reason)` | — | `src/identity.ts:60` |
| `path` | `z.string()` | — | `src/identity.ts:61` |
| `message` | `z.string()` | — | `src/identity.ts:62` |
| `existingId` | `z.string()` | — | `src/identity.ts:186` |

### `src/identity.AdoptIdentityInput` — type — `src/identity.ts:193-204`

What `adoptIdentity` may be told; everything but `brand` (when no identity exists yet) can be left out.

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `?: string` | — | `src/identity.ts:195` | Keep this id: a re-run, or a project re-routed from another folder, must not mint a new uuid (plan §4C item 5). |
| `brand` | `?: string` | — | `src/identity.ts:196` |  |
| `code` | `?: string` | — | `src/identity.ts:198` | Default: the folder's `<code>-<name>`. |
| `name` | `?: string` | — | `src/identity.ts:199` |  |
| `aspect` | `?: ProjectAspect → src/identity.ProjectAspect` | — | `src/identity.ts:200` |  |
| `languages` | `?: string[]` | — | `src/identity.ts:201` |  |
| `shape` | `?: ProjectShape → src/identity.ProjectShape` | — | `src/identity.ts:202` |  |
| `createdAt` | `?: string` | — | `src/identity.ts:203` |  |

### `src/lab-path.PathSegment` — zod-scalar — `src/lab-path.ts:8-14`

`z.string().min(1).refine((value) => !/[/\\]/.test(value) && value !== '.' && value !== '..', 'must be a single path segment')`

### `src/lab-path.LabPathInput` — zod-object — `src/lab-path.ts:16-39`

*aliases* `LabPathInput` `src/lab-path.ts:40`

| field | type | default | at | note |
|---|---|---|---|---|
| `brandRoot` | `z.string().refine((value) => path.isAbsolute(value), 'must be an absolute path').optional() → path (node:path)` | — | `src/lab-path.ts:22` | The resolved brand root (`resolveBrandRoot`). Preferred: the lab folder is its basename, so a brand whose root is |
| `brand` | `PathSegment.optional() → src/lab-path.PathSegment` | — | `src/lab-path.ts:30` | Brand key (`appydave` → `v-appydave`) or brand folder name (`v-appydave`). Correct only when the brand root is |
| `project` | `PathSegment → src/lab-path.PathSegment` | — | `src/lab-path.ts:32` | The project folder name, `<code>-<project>` (`a01-xmen`). |
| `app` | `PathSegment → src/lab-path.PathSegment` | — | `src/lab-path.ts:33` |  |
| `subject` | `PathSegment.optional() → src/lab-path.PathSegment` | — | `src/lab-path.ts:34` |  |

### `src/lab-path.ResolvedLabPath` — zod-object — `src/lab-path.ts:84-91`

Where a project's lab is after `resolveLabPath`: the path, and what (if anything) was moved into place.

*aliases* `ResolvedLabPath` `src/lab-path.ts:92`

| field | type | default | at | note |
|---|---|---|---|---|
| `path` | `z.string()` | — | `src/lab-path.ts:86` | Same as `labPath(input)`. |
| `migratedFrom` | `z.string().nullable()` | — | `src/lab-path.ts:88` | The old project lab folder (`<code>-<old name>`) renamed into place, or null. |
| `ambiguous` | `z.array(z.string())` | — | `src/lab-path.ts:90` | Two or more `<code>-*` labs and none under the current name: nothing was moved; they are listed. |

### `src/lifecycle.SystemStatus` — zod-object — `src/lifecycle.ts:21-31`

*aliases* `SystemStatus` `src/lifecycle.ts:32`

| field | type | default | at | note |
|---|---|---|---|---|
| `app` | `z.string()` | — | `src/lifecycle.ts:22` |  |
| `version` | `z.string()` | — | `src/lifecycle.ts:23` |  |
| `pid` | `z.number().int().positive()` | — | `src/lifecycle.ts:24` |  |
| `startedAt` | `z.iso.datetime()` | — | `src/lifecycle.ts:25` |  |
| `context` | `z.object({ brand: z.string(), project: z.string(), video: z.string().optional() }).nullable()` | — | `src/lifecycle.ts:27` | The brand + project this run is pointed at, when it has one. |
| `busy` | `z.array(BusyWork) → src/failure-codes.BusyWork` | — | `src/lifecycle.ts:30` |  |

### `src/lifecycle.SystemStatus.context` — zod-object — `src/lifecycle.ts:27`

| field | type | default | at |
|---|---|---|---|
| `brand` | `z.string()` | — | `src/lifecycle.ts:28` |
| `project` | `z.string()` | — | `src/lifecycle.ts:28` |
| `video` | `z.string().optional()` | — | `src/lifecycle.ts:28` |

### `src/lifecycle.SystemQuitInput` — zod-object — `src/lifecycle.ts:34-37`

*aliases* `SystemQuitInput` `src/lifecycle.ts:38`

| field | type | default | at | note |
|---|---|---|---|---|
| `force` | `z.boolean().optional()` | — | `src/lifecycle.ts:36` | Quit even while busy. Human-only: an agent waits for the work to finish instead. |

### `src/lifecycle.SystemQuitOutput` — zod-object — `src/lifecycle.ts:40-44`

*aliases* `SystemQuitOutput` `src/lifecycle.ts:45`

| field | type | default | at | note |
|---|---|---|---|---|
| `pid` | `z.number().int().positive()` | — | `src/lifecycle.ts:41` |  |
| `quittingInMs` | `z.number().int().min(0)` | — | `src/lifecycle.ts:43` | When the process will be gone, roughly — the reply leaves first. |

### `src/lifecycle.AppScriptOpen` — zod-object — `src/lifecycle.ts:84-88`

*aliases* `AppScriptOpen` `src/lifecycle.ts:89`

| field | type | default | at |
|---|---|---|---|
| `brand` | `z.string().min(1)` | — | `src/lifecycle.ts:85` |
| `project` | `z.string().min(1)` | — | `src/lifecycle.ts:86` |
| `video` | `z.string().min(1).optional()` | — | `src/lifecycle.ts:87` |

### `src/locked-change.LockedChangeResult` — type-union on `kind` — `src/locked-change.ts:16-17`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `{ kind: 'written'; value: T }` | — | `src/locked-change.ts:17` |
| `refused` | `{ kind: 'refused'; reason: LockedRefusalReason; message: string }` | — | `src/locked-change.ts:17` |

### `src/locked-change.LockedChangeResult[kind=refused]` — type — `src/locked-change.ts:17`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'refused'` | — | `src/locked-change.ts:17` |
| `reason` | `LockedRefusalReason → src/locked-change.LockedRefusalReason` | — | `src/locked-change.ts:17` |
| `message` | `string` | — | `src/locked-change.ts:17` |

### `src/locked-change.LockedChangeResult[kind=written]` — type — `src/locked-change.ts:17`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'written'` | — | `src/locked-change.ts:17` |
| `value` | `T` | — | `src/locked-change.ts:17` |

### `src/locked-change.LockedChangeOptions` — interface — `src/locked-change.ts:19-33`

| field | type | default | at | note |
|---|---|---|---|---|
| `file` | `string` | — | `src/locked-change.ts:20` |  |
| `noun` | `string` | — | `src/locked-change.ts:22` | What the thing is called in messages ("series", "group"). |
| `id` | `string` | — | `src/locked-change.ts:23` |  |
| `brandRoot` | `string` | — | `src/locked-change.ts:24` |  |
| `fileName` | `string` | — | `src/locked-change.ts:25` |  |
| `read` | `() => Promise<ReadFileResult<T>> → src/results.ReadFileResult` | — | `src/locked-change.ts:26` |  |
| `schema` | `z.ZodType<T> → z (zod), ZodType (zod)` | — | `src/locked-change.ts:27` |  |
| `check` | `?: (value: T) => string \| null` | — | `src/locked-change.ts:29` | Extra checks on the parsed result (duplicate members…): a message refuses as `invalid-input`. |
| `change` | `(value: T) => T \| null` | — | `src/locked-change.ts:30` |  |
| `waitMs` | `?: number` | — | `src/locked-change.ts:31` |  |
| `staleMs` | `?: number` | — | `src/locked-change.ts:32` |  |

### `src/log-safe.Def` — type — `src/log-safe.ts:31`

| field | type | default | at |
|---|---|---|---|
| `innerType` | `?: unknown` | — | `src/log-safe.ts:31` |
| `out` | `?: unknown` | — | `src/log-safe.ts:31` |

### `src/machine.AbsolutePath` — zod-scalar — `src/machine.ts:7-9`

`z.string().refine((value) => path.isAbsolute(value), 'must be an absolute path')`

### `src/machine.MachineSettings` — zod-object — `src/machine.ts:12-20`

`~/.fli/machine.json` (D5, roadmap §1.2b): this machine's settings.

*aliases* `MachineSettings` `src/machine.ts:21`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.literal(1)` | — | `src/machine.ts:13` |  |
| `brandRoots` | `z.record(z.string().min(1), AbsolutePath).optional() → src/machine.AbsolutePath` | — | `src/machine.ts:15` | Per-brand override of the brand root, keyed by `brands.json` key (A5). |
| `labRoot` | `AbsolutePath.optional() → src/machine.AbsolutePath` | — | `src/machine.ts:17` | Root of working files outside projects. Default `<home>/fli/lab`. |
| `apps` | `z.record(z.string().min(1), AbsolutePath).optional() → src/machine.AbsolutePath` | — | `src/machine.ts:19` | Per-app checkout path, keyed by app name. |

### `src/machine.ResolvedMachineSettings` — zod-object — `src/machine.ts:24`

Machine settings with the defaults filled in.

*extends* `MachineSettings`

*aliases* `ResolvedMachineSettings` `src/machine.ts:25`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.literal(1)` | — | `src/machine.ts:13` |  |
| `brandRoots` | `z.record(z.string().min(1), AbsolutePath).optional() → src/machine.AbsolutePath` | — | `src/machine.ts:15` | Per-brand override of the brand root, keyed by `brands.json` key (A5). |
| `apps` | `z.record(z.string().min(1), AbsolutePath).optional() → src/machine.AbsolutePath` | — | `src/machine.ts:19` | Per-app checkout path, keyed by app name. |
| `labRoot` | `AbsolutePath → src/machine.AbsolutePath` | — | `src/machine.ts:24` |  |

### `src/machine.MachineSettingsOptions` — interface — `src/machine.ts:27-30`

| field | type | default | at | note |
|---|---|---|---|---|
| `home` | `?: string` | — | `src/machine.ts:29` | Home directory; default `os.homedir()`. The file is `<home>/.fli/machine.json`. |

### `src/machine.MachineSettingsResult` — zod-discriminated-union on `kind` — `src/machine.ts:32-40`

*aliases* `MachineSettingsResult` `src/machine.ts:41`

| variant | shape | default | at |
|---|---|---|---|
| `valid` | `z.object({ kind: z.literal('valid'), path: z.string(), source: z.enum(['file', 'default']), value: ResolvedMachineSettings }) → src/machine.ResolvedMachineSettings` | — | `src/machine.ts:34` |
| `InvalidFile` | `InvalidFile → src/results.InvalidFile` | — | `src/machine.ts:39` |

### `src/machine.MachineSettingsResult[kind=valid]` — zod-object — `src/machine.ts:33-38`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('valid')` | — | `src/machine.ts:34` |
| `path` | `z.string()` | — | `src/machine.ts:35` |
| `source` | `z.enum(['file', 'default'])` | — | `src/machine.ts:36` |
| `value` | `ResolvedMachineSettings → src/machine.ResolvedMachineSettings` | — | `src/machine.ts:37` |

### `src/manifest-index.Method` — zod-object — `src/manifest-index.ts:20-23`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/manifest-index.ts:21` |
| `params` | `z.array(z.looseObject({ name: z.string(), schema: z.unknown() })).default([])` | `[]` | `src/manifest-index.ts:22` |

### `src/manifest-index.Method.params[]` — zod-object — `src/manifest-index.ts:22`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/manifest-index.ts:22` |
| `schema` | `z.unknown()` | — | `src/manifest-index.ts:22` |

### `src/manifest-index.VerbTraits` — type — `src/manifest-index.ts:72-77`

What the manifest says about a verb, beyond what may be recorded of it.

| field | type | default | at | note |
|---|---|---|---|---|
| `read` | `boolean` | — | `src/manifest-index.ts:74` | Declared `read-only` and not a task. A verb that does not say is not a read. |
| `refuses` | `(principal: string): boolean` | — | `src/manifest-index.ts:76` | Whether the manifest's own fence refuses this caller before any input is read. |

### `src/manifest-index.Traits` — zod-object — `src/manifest-index.ts:79-85`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/manifest-index.ts:80` |
| `x-kind` | `z.unknown().optional()` | — | `src/manifest-index.ts:81` |
| `x-side-effects` | `z.unknown().optional()` | — | `src/manifest-index.ts:82` |
| `x-principals` | `z.array(z.string()).optional().catch(undefined)` | — | `src/manifest-index.ts:83` |
| `x-human-only` | `z.unknown().optional()` | — | `src/manifest-index.ts:84` |

### `src/map-page.MapPageOptions` — interface — `src/map-page.ts:14-27`

| field | type | default | at | note |
|---|---|---|---|---|
| `describePath` | `string` | — | `src/map-page.ts:16` | Where the page reads the document: same-origin GET answering `describe/1` (e.g. `/api/describe`). |
| `rpcPath` | `string` | — | `src/map-page.ts:18` | Same-origin JSON-RPC endpoint the Try-it button calls (e.g. `/api/rpc`). |
| `tokenPath` | `?: string` | — | `src/map-page.ts:20` | Same-origin GET answering `{ token }` (e.g. `/api/session`), when the door needs a bearer token. |
| `principal` | `?: string` | — | `src/map-page.ts:22` | Who Try-it calls as. Default `agent:map`. |
| `snapshot` | `?: DescribeDocument → src/describe.DescribeDocument` | — | `src/map-page.ts:24` | A saved copy of the document to show instead of fetching one (a snapshot page). |
| `consoleHref` | `?: string` | — | `src/map-page.ts:26` | A link to the full console, for writes. |

### `src/mcp-server.McpServerOptions` — type — `src/mcp-server.ts:42-60`

| field | type | default | at | note |
|---|---|---|---|---|
| `app` | `string` | — | `src/mcp-server.ts:43` |  |
| `title` | `string` | — | `src/mcp-server.ts:44` |  |
| `version` | `string` | — | `src/mcp-server.ts:45` |  |
| `manifestFile` | `string` | — | `src/mcp-server.ts:46` |  |
| `toolsFile` | `string` | — | `src/mcp-server.ts:47` |  |
| `skillDir` | `string` | — | `src/mcp-server.ts:48` |  |
| `controlFile` | `string` | — | `src/mcp-server.ts:49` |  |
| `principal` | `?: string` | — | `src/mcp-server.ts:51` | Who calls are from. Default `agent:mcp`; `FLI_PRINCIPAL` overrides. A person's name and `app:<name>` are refused. |
| `logFile` | `?: string` | — | `src/mcp-server.ts:53` | One JSON line per frame in and out; the door's token is never written. |
| `notRunning` | `string` | — | `src/mcp-server.ts:55` | What a call answers when the app is not running. |
| `timeoutMs` | `?: number` | — | `src/mcp-server.ts:57` | How long a call to the app may take. Default 120 s. |
| `env` | `?: Readonly<Record<string, string \| undefined>>` | — | `src/mcp-server.ts:59` | The environment read for `FLI_PRINCIPAL` and `FLI_MCP_INTERACTION`. Default `process.env`. |

### `src/mcp-server.McpServer` — type — `src/mcp-server.ts:62-65`

| field | type | default | at | note |
|---|---|---|---|---|
| `handle` | `(frame: unknown): Promise<unknown>` | — | `src/mcp-server.ts:64` | One parsed frame in; its answer, or null when none is due (a notification, a client's reply). |

### `src/mcp-server.ToolResult` — type — `src/mcp-server.ts:83-87`

| field | type | default | at |
|---|---|---|---|
| `content` | `{ type: 'text'; text: string }[]` | — | `src/mcp-server.ts:84` |
| `structuredContent` | `?: unknown` | — | `src/mcp-server.ts:85` |
| `isError` | `?: boolean` | — | `src/mcp-server.ts:86` |

### `src/mcp-server.StdioOptions` — type — `src/mcp-server.ts:469`

| field | type | default | at |
|---|---|---|---|
| `input` | `?: Readable → Readable (node:stream)` | — | `src/mcp-server.ts:469` |
| `output` | `?: Writable → Writable (node:stream)` | — | `src/mcp-server.ts:469` |

### `src/mcp-tools.McpTool` — zod-object — `src/mcp-tools.ts:9-22`

MCP tools generated from an app's manifest (`api/openrpc.json`), one tool per verb. The manifest is the input, not

*aliases* `McpTool` `src/mcp-tools.ts:23`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/mcp-tools.ts:10` |
| `description` | `z.string()` | — | `src/mcp-tools.ts:11` |
| `inputSchema` | `z.record(z.string(), z.unknown())` | — | `src/mcp-tools.ts:12` |
| `outputSchema` | `z.record(z.string(), z.unknown()).optional()` | — | `src/mcp-tools.ts:13` |
| `annotations` | `z.object({ readOnlyHint: z.boolean().optional(), destructiveHint: z.boolean().optional(), idempotentHint: z.boolean().optional() }).optiona…` | — | `src/mcp-tools.ts:14` |
| `_meta` | `z.record(z.string(), z.unknown()).optional()` | — | `src/mcp-tools.ts:21` |

### `src/mcp-tools.McpTool.annotations` — zod-object — `src/mcp-tools.ts:14`

| field | type | default | at |
|---|---|---|---|
| `readOnlyHint` | `z.boolean().optional()` | — | `src/mcp-tools.ts:16` |
| `destructiveHint` | `z.boolean().optional()` | — | `src/mcp-tools.ts:17` |
| `idempotentHint` | `z.boolean().optional()` | — | `src/mcp-tools.ts:18` |

### `src/mcp-tools.McpToolSet` — zod-object — `src/mcp-tools.ts:25-31`

*aliases* `McpToolSet` `src/mcp-tools.ts:32`

| field | type | default | at | note |
|---|---|---|---|---|
| `tools` | `z.array(McpTool) → src/mcp-tools.McpTool` | — | `src/mcp-tools.ts:26` |  |
| `verbOf` | `z.record(z.string(), z.string())` | — | `src/mcp-tools.ts:28` | Tool name → verb name. |
| `readOnly` | `z.array(z.string())` | — | `src/mcp-tools.ts:30` | Tool names that change nothing. |

### `src/mcp-tools.McpToolOptions` — type — `src/mcp-tools.ts:39-46`

| field | type | default | at | note |
|---|---|---|---|---|
| `app` | `string` | — | `src/mcp-tools.ts:41` | The app's server name, `flicut`. |
| `interaction` | `?: 'confirmation-required' \| 'none'` | — | `src/mcp-tools.ts:43` | `confirmation-required` (default): verbs the manifest marks so prompt on every call. `none`: never. |
| `provenShapes` | `?: readonly string[]` | — | `src/mcp-tools.ts:45` | Verbs whose real answer a test has checked against the manifest's result shape. Only they get `outputSchema`. |

### `src/note-record.Name` — zod-scalar — `src/note-record.ts:52`

`z.string().trim().min(1)`

### `src/note-record.NoteTarget` — zod-object — `src/note-record.ts:58-81`

What the record is about. Plain strings, synthetic keys allowed (`entityType: 'beat'`, `entityId: 'd13/beat-4'`).

*aliases* `NoteTarget` `src/note-record.ts:82`

| field | type | default | at | note |
|---|---|---|---|---|
| `app` | `Name → src/note-record.Name` | — | `src/note-record.ts:61` | The app the target lives in (`flistudio`, `flicut`). |
| `entityType` | `Name → src/note-record.Name` | — | `src/note-record.ts:62` |  |
| `scope` | `NoteScope.default('one') → src/note-record.NoteScope` | `'one'` | `src/note-record.ts:63` |  |
| `entityId` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:64` |  |
| `entityIds` | `z.array(Name).min(1).optional() → src/note-record.Name` | — | `src/note-record.ts:65` |  |
| `query` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:67` | For `aggregate`: the query, described ("every StoryPilot script in v-appydave"). |
| `field` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:68` |  |
| `region` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:69` |  |

### `src/note-record.NoteWhere` — zod-object — `src/note-record.ts:88-94`

Where the target sits. All optional: a note on an app itself has none. `brand` / `project` / `video` are the keys the

*aliases* `NoteWhere` `src/note-record.ts:95`

| field | type | default | at |
|---|---|---|---|
| `brand` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:90` |
| `project` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:91` |
| `video` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:92` |

### `src/note-record.NoteProducer` — zod-object — `src/note-record.ts:98-103`

What produced the "before" (the prompt, skill, model and version), where known.

*aliases* `NoteProducer` `src/note-record.ts:104`

| field | type | default | at |
|---|---|---|---|
| `prompt` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:99` |
| `skill` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:100` |
| `model` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:101` |
| `version` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:102` |

### `src/note-record.NoteLinks` — zod-object — `src/note-record.ts:106-121`

*aliases* `NoteLinks` `src/note-record.ts:122`

| field | type | default | at | note |
|---|---|---|---|---|
| `session` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:108` | The Claude Code session id the words or the change came from. |
| `capture` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:110` | A Captain's Log capture code (`B535`). |
| `commit` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:111` |  |
| `answers` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:113` | On a `change`: the ask it fulfilled. |
| `follows` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:115` | The record this one follows on from (v1's resolve: the change that did the work). |
| `to` | `Name.optional() → src/note-record.Name` | — | `src/note-record.ts:120` | On a settle line: what the record went to — the record that `replaced` it, what it was `used` in (a prompt |

### `src/note-record.NoteExcerpt` — zod-object — `src/note-record.ts:133-144`

The words around a change, kept because paragraph numbers move. Offsets are in UTF-16 units of the full text.

*aliases* `NoteExcerpt` `src/note-record.ts:145`

| field | type | default | at | note |
|---|---|---|---|---|
| `text` | `z.string()` | — | `src/note-record.ts:134` |  |
| `start` | `z.int().min(0)` | — | `src/note-record.ts:136` | Where `text` starts in the full value. |
| `line` | `z.int().min(1)` | — | `src/note-record.ts:138` | The 1-based line the changed part starts on, in the full value. |
| `length` | `z.int().min(0)` | — | `src/note-record.ts:140` | The full value's length. |
| `from` | `z.int().min(0)` | — | `src/note-record.ts:142` | The changed part, within `text`: `[from, to)`. |
| `to` | `z.int().min(0)` | — | `src/note-record.ts:143` |  |

### `src/note-record.NoteRecord` — zod-object — `src/note-record.ts:147-187`

*aliases* `NoteRecord` `src/note-record.ts:188`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.union([z.literal(1), z.literal(2)])` | — | `src/note-record.ts:150` | 1: v1 (carries `status`). 2: v0.28.0 on (no `status`; the life state is folded from settle lines). |
| `id` | `Name → src/note-record.Name` | — | `src/note-record.ts:151` |  |
| `at` | `z.iso.datetime({ offset: true })` | — | `src/note-record.ts:152` |  |
| `by` | `PrincipalName → src/capability.PrincipalName` | — | `src/note-record.ts:153` |  |
| `kind` | `NoteKind → src/note-record.NoteKind` | — | `src/note-record.ts:154` |  |
| `channel` | `NoteChannel → src/note-record.NoteChannel` | — | `src/note-record.ts:155` |  |
| `status` | `NoteStatus.optional() → src/note-record.NoteStatus` | — | `src/note-record.ts:157` | Schema 1 only: `kept` on a note, `open` on an ask. Never written from v0.28.0. |
| `where` | `NoteWhere.default({}) → src/note-record.NoteWhere` | `{}` | `src/note-record.ts:158` |  |
| `target` | `NoteTarget → src/note-record.NoteTarget` | — | `src/note-record.ts:159` |  |
| `text` | `z.string().min(1).optional()` | — | `src/note-record.ts:161` | The human's words, verbatim — the most valuable field. On a `change`: the `because`, when one was given. |
| `before` | `z.unknown().optional()` | — | `src/note-record.ts:162` |  |
| `after` | `z.unknown().optional()` | — | `src/note-record.ts:163` |  |
| `form` | `NoteForm.optional() → src/note-record.NoteForm` | — | `src/note-record.ts:164` |  |
| `producer` | `NoteProducer.optional() → src/note-record.NoteProducer` | — | `src/note-record.ts:165` |  |
| `links` | `NoteLinks.optional() → src/note-record.NoteLinks` | — | `src/note-record.ts:166` |  |
| `meta` | `z.record(z.string(), z.unknown()).optional()` | — | `src/note-record.ts:167` |  |

### `src/note-record.NoteInput` — zod-object — `src/note-record.ts:194-207`

What a caller hands `addNote`: the record without `schema`, `id`, `at` and `status` (the helper fills them).

*aliases* `NoteInput` `src/note-record.ts:208`

| field | type | default | at |
|---|---|---|---|
| `by` | `PrincipalName → src/capability.PrincipalName` | — | `src/note-record.ts:195` |
| `kind` | `NoteKind → src/note-record.NoteKind` | — | `src/note-record.ts:196` |
| `channel` | `NoteChannel.optional() → src/note-record.NoteChannel` | — | `src/note-record.ts:197` |
| `where` | `NoteWhere.optional() → src/note-record.NoteWhere` | — | `src/note-record.ts:198` |
| `target` | `NoteTarget → src/note-record.NoteTarget` | — | `src/note-record.ts:199` |
| `text` | `z.string().min(1).optional()` | — | `src/note-record.ts:200` |
| `before` | `z.unknown().optional()` | — | `src/note-record.ts:201` |
| `after` | `z.unknown().optional()` | — | `src/note-record.ts:202` |
| `form` | `NoteForm.optional() → src/note-record.NoteForm` | — | `src/note-record.ts:203` |
| `producer` | `NoteProducer.optional() → src/note-record.NoteProducer` | — | `src/note-record.ts:204` |
| `links` | `NoteLinks.optional() → src/note-record.NoteLinks` | — | `src/note-record.ts:205` |
| `meta` | `z.record(z.string(), z.unknown()).optional()` | — | `src/note-record.ts:206` |

### `src/note-record.ChangeInput` — zod-object — `src/note-record.ts:211-226`

What a write command knows at the door, for `logChange`.

*aliases* `ChangeInput` `src/note-record.ts:227`

| field | type | default | at | note |
|---|---|---|---|---|
| `by` | `PrincipalName → src/capability.PrincipalName` | — | `src/note-record.ts:212` |  |
| `target` | `NoteTarget → src/note-record.NoteTarget` | — | `src/note-record.ts:213` |  |
| `where` | `NoteWhere.optional() → src/note-record.NoteWhere` | — | `src/note-record.ts:214` |  |
| `before` | `z.unknown().optional()` | — | `src/note-record.ts:215` |  |
| `after` | `z.unknown().optional()` | — | `src/note-record.ts:216` |  |
| `because` | `z.string().optional()` | — | `src/note-record.ts:218` | The human's words for why, verbatim. Missing → still logged, just no why. |
| `session` | `z.string().optional()` | — | `src/note-record.ts:220` | The Claude Code session id. |
| `answers` | `z.string().optional()` | — | `src/note-record.ts:222` | The ask this change fulfils (`links.answers`). |
| `producer` | `NoteProducer.optional() → src/note-record.NoteProducer` | — | `src/note-record.ts:223` |  |
| `links` | `NoteLinks.optional() → src/note-record.NoteLinks` | — | `src/note-record.ts:224` |  |
| `meta` | `z.record(z.string(), z.unknown()).optional()` | — | `src/note-record.ts:225` |  |

### `src/note-record.SettleInput` — zod-object — `src/note-record.ts:234-266`

What settling a record takes, for `settleNote` (and an app's settle verb). `reason` is the human's words (stored as

*aliases* `SettleInput` `src/note-record.ts:267`

| field | type | default | at |
|---|---|---|---|
| `by` | `PrincipalName → src/capability.PrincipalName` | — | `src/note-record.ts:236` |
| `state` | `LifeState → src/note-record.LifeState` | — | `src/note-record.ts:237` |
| `reason` | `z.string().optional()` | — | `src/note-record.ts:238` |
| `to` | `z.string().optional()` | — | `src/note-record.ts:239` |
| `session` | `z.string().optional()` | — | `src/note-record.ts:240` |

### `src/note-record.ResolveAskInput` — zod-object — `src/note-record.ts:270-276`

What closing an ask takes, for `resolveAsk` (an app's `notes.resolve`): `settleNote` to `done`, asks only.

*aliases* `ResolveAskInput` `src/note-record.ts:277`

| field | type | default | at | note |
|---|---|---|---|---|
| `by` | `PrincipalName → src/capability.PrincipalName` | — | `src/note-record.ts:271` |  |
| `change` | `z.string().optional()` | — | `src/note-record.ts:273` | The change that did the work (linked as `to`). |
| `because` | `z.string().optional()` | — | `src/note-record.ts:274` |  |
| `session` | `z.string().optional()` | — | `src/note-record.ts:275` |  |

### `src/note-record.SnapshotOptions` — interface — `src/note-record.ts:318-323`

| field | type | default | at | note |
|---|---|---|---|---|
| `limit` | `?: number` | — | `src/note-record.ts:320` | Keep values whole up to this size (default `NOTE_FULL_LIMIT`). |
| `context` | `?: number` | — | `src/note-record.ts:322` | Unchanged characters kept either side of a text change (default `NOTE_EXCERPT_CONTEXT`). |

### `src/note-record.ChangeSnapshot` — zod-object — `src/note-record.ts:325-329`

*aliases* `ChangeSnapshot` `src/note-record.ts:330`

| field | type | default | at |
|---|---|---|---|
| `before` | `z.unknown().optional()` | — | `src/note-record.ts:326` |
| `after` | `z.unknown().optional()` | — | `src/note-record.ts:327` |
| `form` | `NoteForm → src/note-record.NoteForm` | — | `src/note-record.ts:328` |

### `src/note-record.NoteState` — zod-object — `src/note-record.ts:411-421`

Where a record stands after every line of its file is read.

*aliases* `NoteState` `src/note-record.ts:422`

| field | type | default | at | note |
|---|---|---|---|---|
| `life` | `LifeState → src/note-record.LifeState` | — | `src/note-record.ts:412` |  |
| `settledBy` | `z.string().optional()` | — | `src/note-record.ts:414` | The settle line that set `life`, when one did. |
| `reason` | `z.string().optional()` | — | `src/note-record.ts:416` | That line's words: why. |
| `to` | `z.string().optional()` | — | `src/note-record.ts:418` | That line's pointer (`links.to`). |
| `answeredBy` | `z.array(z.string())` | — | `src/note-record.ts:420` | Ids of the changes whose `links.answers` names this record. |

### `src/note-record.NoteFilter` — zod-object — `src/note-record.ts:488-512`

Which records to answer with. Every field is optional and they all have to match.

*aliases* `NoteFilter` `src/note-record.ts:513`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.union([NoteKind, z.array(NoteKind)]).optional() → src/note-record.NoteKind` | — | `src/note-record.ts:489` |  |
| `state` | `z.union([LifeState, z.array(LifeState)]).optional() → src/note-record.LifeState` | — | `src/note-record.ts:494` | Which life states to answer with. Default: `live` only — unless `history` is on, which answers every state AND the |
| `history` | `z.boolean().optional()` | — | `src/note-record.ts:495` |  |
| `open` | `z.boolean().optional()` | — | `src/note-record.ts:497` | Only asks still live (v1's "open asks"; implies `kind: 'ask'`). |
| `app` | `z.string().optional()` | — | `src/note-record.ts:498` |  |
| `entityType` | `z.string().optional()` | — | `src/note-record.ts:499` |  |
| `entityId` | `z.string().optional()` | — | `src/note-record.ts:501` | Matches `entityId`, or any of `entityIds`. |
| `field` | `z.string().optional()` | — | `src/note-record.ts:502` |  |
| `brand` | `z.string().optional()` | — | `src/note-record.ts:503` |  |
| `project` | `z.string().optional()` | — | `src/note-record.ts:504` |  |
| `video` | `z.string().optional()` | — | `src/note-record.ts:505` |  |
| `by` | `z.string().optional()` | — | `src/note-record.ts:506` |  |
| `since` | `z.string().optional()` | — | `src/note-record.ts:508` | ISO times, inclusive. |
| `until` | `z.string().optional()` | — | `src/note-record.ts:509` |  |
| `text` | `z.string().optional()` | — | `src/note-record.ts:511` | A case-insensitive substring of `text`. |

### `src/note-record.NoteFilter.kind` — zod-union — `src/note-record.ts:489`

| variant | shape | default | at |
|---|---|---|---|
| `NoteKind` | `NoteKind → src/note-record.NoteKind` | — | `src/note-record.ts:489` |
| `array` | `z.array(NoteKind) → src/note-record.NoteKind` | — | `src/note-record.ts:489` |

### `src/note-record.NoteFilter.state` — zod-union — `src/note-record.ts:494`

| variant | shape | default | at |
|---|---|---|---|
| `LifeState` | `LifeState → src/note-record.LifeState` | — | `src/note-record.ts:494` |
| `array` | `z.array(LifeState) → src/note-record.LifeState` | — | `src/note-record.ts:494` |

### `src/notes.AddNoteResult` — zod-discriminated-union on `kind` — `src/notes.ts:44-53`

*aliases* `AddNoteResult` `src/notes.ts:54`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `z.object({ kind: z.literal('written'), path: z.string(), record: NoteRecord }) → src/note-record.NoteRecord` | — | `src/notes.ts:45` |
| `refused` | `z.object({ kind: z.literal('refused'), /** `NOTE_REFUSALS`: the suite's names; each app maps them to its own failure codes. */ reason: Note… → src/note-record.NoteRefusal` | — | `src/notes.ts:47` |

### `src/notes.AddNoteResult[kind=written]` — zod-object — `src/notes.ts:45`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('written')` | — | `src/notes.ts:45` |
| `path` | `z.string()` | — | `src/notes.ts:45` |
| `record` | `NoteRecord → src/note-record.NoteRecord` | — | `src/notes.ts:45` |

### `src/notes.AddNoteResult[kind=refused]` — zod-object — `src/notes.ts:46-52`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/notes.ts:47` |  |
| `reason` | `NoteRefusal → src/note-record.NoteRefusal` | — | `src/notes.ts:49` | `NOTE_REFUSALS`: the suite's names; each app maps them to its own failure codes. |
| `path` | `z.string()` | — | `src/notes.ts:50` |  |
| `message` | `z.string()` | — | `src/notes.ts:51` |  |

### `src/notes.AddNoteOptions` — interface — `src/notes.ts:57-68`

| field | type | default | at | note |
|---|---|---|---|---|
| `createDir` | `?: boolean` | — | `src/notes.ts:59` | Create `dir` first (an app's data folder). A project folder is never created: leave this off for one. |
| `waitMs` | `?: number` | — | `src/notes.ts:61` | How long to wait for another writer's lock (default 3 s). |
| `staleMs` | `?: number` | — | `src/notes.ts:63` | A lock older than this is a crashed writer's and is broken (default 10 s). |
| `now` | `?: Date` | — | `src/notes.ts:65` | The record's time (default now). |
| `id` | `?: string` | — | `src/notes.ts:67` | The record's id (default `newNoteId()`). |

### `src/notes.NoteLineProblem` — zod-object — `src/notes.ts:292`

*aliases* `NoteLineProblem` `src/notes.ts:293`

| field | type | default | at |
|---|---|---|---|
| `line` | `z.int().min(1)` | — | `src/notes.ts:292` |
| `message` | `z.string()` | — | `src/notes.ts:292` |

### `src/notes.NotesRead` — zod-object — `src/notes.ts:295-310`

*aliases* `NotesRead` `src/notes.ts:311`

| field | type | default | at | note |
|---|---|---|---|---|
| `path` | `z.string()` | — | `src/notes.ts:296` |  |
| `exists` | `z.boolean()` | — | `src/notes.ts:298` | False when there is no notes file. An empty file and no file both have no records: this tells them apart. |
| `records` | `z.array(NoteRecord) → src/note-record.NoteRecord` | — | `src/notes.ts:303` | The records the filter answers with, in file order. Default: the `live` ones (settle lines left out). With |
| `states` | `z.record(z.string(), NoteState) → src/note-record.NoteState` | — | `src/notes.ts:305` | Where every record in the file stands (by id), whatever the filter. |
| `invalid` | `z.array(NoteLineProblem) → src/notes.NoteLineProblem` | — | `src/notes.ts:307` | Lines that are not a record: listed, never hidden, never fatal. |
| `error` | `z.string().optional()` | — | `src/notes.ts:309` | The file exists but could not be read. |

### `src/notes.ScannedNote` — zod-object — `src/notes.ts:356-362`

*aliases* `ScannedNote` `src/notes.ts:363`

| field | type | default | at | note |
|---|---|---|---|---|
| `path` | `z.string()` | — | `src/notes.ts:358` | The notes file the record is in. |
| `record` | `NoteRecord → src/note-record.NoteRecord` | — | `src/notes.ts:359` |  |
| `state` | `NoteState.optional() → src/note-record.NoteState` | — | `src/notes.ts:361` | Where the record stands now (`noteStates`); absent on a settle line. |

### `src/notes.NotesScan` — zod-object — `src/notes.ts:365-373`

*aliases* `NotesScan` `src/notes.ts:374`

| field | type | default | at | note |
|---|---|---|---|---|
| `notes` | `z.array(ScannedNote) → src/notes.ScannedNote` | — | `src/notes.ts:367` | Matching records across every file, oldest first. |
| `files` | `z.array(z.string())` | — | `src/notes.ts:369` | Every notes file read. |
| `invalid` | `z.array(NoteLineProblem.extend({ path: z.string() })) → src/notes.NoteLineProblem` | — | `src/notes.ts:370` |  |
| `errors` | `z.array(z.object({ path: z.string(), message: z.string() }))` | — | `src/notes.ts:372` | Files or folders that could not be read: a scan that missed them says so. |

### `src/notes.NotesScan.invalid[]` — zod-object — `src/notes.ts:370`

*extends* `NoteLineProblem`

| field | type | default | at |
|---|---|---|---|
| `line` | `z.int().min(1)` | — | `src/notes.ts:292` |
| `message` | `z.string()` | — | `src/notes.ts:292` |
| `path` | `z.string()` | — | `src/notes.ts:370` |

### `src/notes.NotesScan.errors[]` — zod-object — `src/notes.ts:372`

| field | type | default | at |
|---|---|---|---|
| `path` | `z.string()` | — | `src/notes.ts:372` |
| `message` | `z.string()` | — | `src/notes.ts:372` |

### `src/notes.ScanNotesOptions` — interface — `src/notes.ts:376-379`

| field | type | default | at | note |
|---|---|---|---|---|
| `maxDepth` | `?: number` | — | `src/notes.ts:378` | How many folder levels below each root to look (default 4: estate → brand → archived → bucket → project). |

### `src/observer.ObserverOptions` — interface — `src/observer.ts:27-38`

| field | type | default | at | note |
|---|---|---|---|---|
| `owner` | `string \| ((tool: string) => string)` | — | `src/observer.ts:29` | The app's id in Tool Trail (`flicut`), or, per verb, the owner of it (a FliStudio extension's key). |
| `manifest` | `ObserverManifest → src/manifest-index.ObserverManifest` | — | `src/observer.ts:30` |  |
| `publish` | `?: (event: ToolEvent) => void → src/event-schema.ToolEvent` | — | `src/observer.ts:32` | Where events go. Default: the process's shared publisher, to this Mac's event service. |
| `aliases` | `?: Readonly<Record<string, string>>` | — | `src/observer.ts:34` | Old name → the manifest's name, for an app that still answers old names. |
| `now` | `?: () => Date` | — | `src/observer.ts:35` |  |
| `rollUpMs` | `?: number` | — | `src/observer.ts:37` | How long identical reads are collected into one event. Default 60 s; `0` sends every read at once. |

### `src/observer.CallObserver` — type — `src/observer.ts:40-71`

| field | type | default | at | note |
|---|---|---|---|---|
| `called` | `(name: string, input: unknown, principal: string, ids?: ToolEventIds): ToolEventIds & { trace: string }` | — | `src/observer.ts:45` | Record one call as it arrives. Synchronous; never throws, never waits. A name that is not in the manifest is not |
| `refused` | `(name: string, input: unknown, principal: string, ids?: ToolEventIds): ToolEventIds & { trace: string }` | — | `src/observer.ts:54` | Record a call a door refused before the seam: `called`, but never a read, so it is sent at once and on its own. |
| `failed` | `(ids: ToolEventIds): void` | — | `src/observer.ts:65` | A call recorded with `called` was then refused or failed. Pass the very object `called` returned. A read still |
| `flush` | `(ms?: number): Promise<boolean>` | — | `src/observer.ts:70` | Send the reads this observer holds, then what the shared publisher holds (≤ 500 ms). Call it before a process |

### `src/open-args.OpenContext` — zod-object — `src/open-args.ts:11-23`

The resolved context an app is pointed at.

*aliases* `OpenContext` `src/open-args.ts:24`

| field | type | default | at | note |
|---|---|---|---|---|
| `brand` | `z.string().min(1)` | — | `src/open-args.ts:13` | `brands.json` key. |
| `projectDir` | `z.string().min(1).refine((value) => path.isAbsolute(value), 'projectDir must be an absolute path') → path (node:path)` | — | `src/open-args.ts:15` | Absolute path of the project folder on this machine (D4). |
| `projectId` | `z.uuid()` | — | `src/open-args.ts:20` | `fli.studio.json` `id`. |
| `video` | `VideoFolderName.optional() → src/video-file.VideoFolderName` | — | `src/open-args.ts:22` | Video folder name: the video's kebab name (`flivideo-tour`). |

### `src/open-args.OpenArgs` — zod-object — `src/open-args.ts:27-33`

What door 2 carries before resolution: names, not paths or ids.

*aliases* `OpenArgs` `src/open-args.ts:34`

| field | type | default | at | note |
|---|---|---|---|---|
| `brand` | `z.string().min(1)` | — | `src/open-args.ts:28` |  |
| `project` | `z.string().min(1)` | — | `src/open-args.ts:30` | Project folder name (or anything `resolveProject` accepts). |
| `video` | `VideoFolderName.optional() → src/video-file.VideoFolderName` | — | `src/open-args.ts:32` | Video folder name: the video's kebab name (`flivideo-tour`). |

### `src/open-args.RawOpenArgs` — zod-object — `src/open-args.ts:40-44`

Door-2 values exactly as given (argv or env): present and non-empty, not yet validated or resolved.

*aliases* `RawOpenArgs` `src/open-args.ts:45`

| field | type | default | at |
|---|---|---|---|
| `brand` | `z.string().min(1).optional()` | — | `src/open-args.ts:41` |
| `project` | `z.string().min(1).optional()` | — | `src/open-args.ts:42` |
| `video` | `z.string().min(1).optional()` | — | `src/open-args.ts:43` |

### `src/open-args.ParseOpenArgsOptions` — interface — `src/open-args.ts:53-56`

| field | type | default | at | note |
|---|---|---|---|---|
| `requireVideo` | `?: boolean` | — | `src/open-args.ts:55` | Report `video` as missing when absent. Default `false`. |

### `src/open-args.ParsedOpenArgs` — zod-object — `src/open-args.ts:58-62`

*aliases* `ParsedOpenArgs` `src/open-args.ts:63`

| field | type | default | at | note |
|---|---|---|---|---|
| `context` | `RawOpenArgs → src/open-args.RawOpenArgs` | — | `src/open-args.ts:59` |  |
| `missing` | `z.array(OpenArgName) → src/open-args.OpenArgName` | — | `src/open-args.ts:61` | Each missing argument, in `brand`, `project`, `video` order — each becomes a picker (R25). |

### `src/open-context.OpenContextResult` — zod-discriminated-union on `kind` — `src/open-context.ts:16-30`

Door 2 end to end (open contract §3, §5; C1, C3): turn the names an app was launched with into the `OpenContext` it

*aliases* `OpenContextResult` `src/open-context.ts:31`

| variant | shape | default | at |
|---|---|---|---|
| `resolved` | `z.object({ kind: z.literal('resolved'), context: OpenContext }) → src/open-args.OpenContext` | — | `src/open-context.ts:17` |
| `missing` | `z.object({ kind: z.literal('missing'), missing: z.array(OpenArgName) }) → src/open-args.OpenArgName` | — | `src/open-context.ts:19` |
| `unknown-brand` | `z.object({ kind: z.literal('unknown-brand'), brand: z.string() })` | — | `src/open-context.ts:20` |
| `no-brand-root` | `z.object({ kind: z.literal('no-brand-root'), brand: z.string(), message: z.string() })` | — | `src/open-context.ts:21` |
| `project-refused` | `z.object({ kind: z.literal('project-refused'), result: ProjectRefusal }) → src/estate.ProjectRefusal` | — | `src/open-context.ts:22` |
| `video-invalid` | `z.object({ kind: z.literal('video-invalid'), video: z.string() })` | — | `src/open-context.ts:23` |
| `video-not-found` | `z.object({ kind: z.literal('video-not-found'), video: z.string(), path: z.string(), message: z.string() })` | — | `src/open-context.ts:25` |

### `src/open-context.OpenContextResult[kind=resolved]` — zod-object — `src/open-context.ts:17`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('resolved')` | — | `src/open-context.ts:17` |
| `context` | `OpenContext → src/open-args.OpenContext` | — | `src/open-context.ts:17` |

### `src/open-context.OpenContextResult[kind=missing]` — zod-object — `src/open-context.ts:19`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('missing')` | — | `src/open-context.ts:19` |
| `missing` | `z.array(OpenArgName) → src/open-args.OpenArgName` | — | `src/open-context.ts:19` |

### `src/open-context.OpenContextResult[kind=unknown-brand]` — zod-object — `src/open-context.ts:20`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('unknown-brand')` | — | `src/open-context.ts:20` |
| `brand` | `z.string()` | — | `src/open-context.ts:20` |

### `src/open-context.OpenContextResult[kind=no-brand-root]` — zod-object — `src/open-context.ts:21`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('no-brand-root')` | — | `src/open-context.ts:21` |
| `brand` | `z.string()` | — | `src/open-context.ts:21` |
| `message` | `z.string()` | — | `src/open-context.ts:21` |

### `src/open-context.OpenContextResult[kind=project-refused]` — zod-object — `src/open-context.ts:22`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('project-refused')` | — | `src/open-context.ts:22` |
| `result` | `ProjectRefusal → src/estate.ProjectRefusal` | — | `src/open-context.ts:22` |

### `src/open-context.OpenContextResult[kind=video-invalid]` — zod-object — `src/open-context.ts:23`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('video-invalid')` | — | `src/open-context.ts:23` |
| `video` | `z.string()` | — | `src/open-context.ts:23` |

### `src/open-context.OpenContextResult[kind=video-not-found]` — zod-object — `src/open-context.ts:24-29`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('video-not-found')` | — | `src/open-context.ts:25` |
| `video` | `z.string()` | — | `src/open-context.ts:26` |
| `path` | `z.string()` | — | `src/open-context.ts:27` |
| `message` | `z.string()` | — | `src/open-context.ts:28` |

### `src/open-context.ResolveOpenContextOptions` — interface — `src/open-context.ts:33-42`

| field | type | default | at | note |
|---|---|---|---|---|
| `brands` | `readonly Brand[] → src/brands.Brand` | — | `src/open-context.ts:35` | The registry, from `readBrands`. |
| `machine` | `?: Pick<MachineSettings, 'brandRoots'> \| null → src/machine.MachineSettings` | — | `src/open-context.ts:37` | This machine's settings, from `readMachineSettings` (for `brandRoots`). |
| `home` | `?: string` | — | `src/open-context.ts:39` | Home directory for the A5 rewrite; default `os.homedir()`. |
| `requireVideo` | `?: boolean` | — | `src/open-context.ts:41` | Refuse with `missing: ['video']` when no video is given. Default `false`. |

### `src/openrpc.OpenRpcServer` — zod-object — `src/openrpc.ts:19-26`

One OpenRPC generator for every Fli app (agent-drivable step 2), built from FliCast's `scripts/gen-openrpc.mjs`.

*aliases* `OpenRpcServer` `src/openrpc.ts:27`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/openrpc.ts:20` |
| `url` | `z.string()` | — | `src/openrpc.ts:21` |
| `summary` | `z.string().optional()` | — | `src/openrpc.ts:22` |
| `variables` | `z.record(z.string(), z.object({ default: z.string(), description: z.string().optional() })).optional()` | — | `src/openrpc.ts:23` |

### `src/openrpc.OpenRpcDocument` — zod-object — `src/openrpc.ts:30-50`

The generated document, loosely typed: enough for the page renderer and tests to read.

*aliases* `OpenRpcDocument` `src/openrpc.ts:51`

| field | type | default | at |
|---|---|---|---|
| `openrpc` | `z.literal('1.3.2')` | — | `src/openrpc.ts:31` |
| `info` | `z.looseObject({ title: z.string(), version: z.string(), description: z.string().optional() })` | — | `src/openrpc.ts:32` |
| `servers` | `z.array(OpenRpcServer) → src/openrpc.OpenRpcServer` | — | `src/openrpc.ts:37` |
| `methods` | `z.array(z.looseObject({ name: z.string(), summary: z.string(), params: z.array(z.looseObject({ name: z.string(), required: z.boolean(), sch…` | — | `src/openrpc.ts:38` |

### `src/openrpc.OpenRpcDocument.info` — zod-object — `src/openrpc.ts:32`

| field | type | default | at |
|---|---|---|---|
| `title` | `z.string()` | — | `src/openrpc.ts:33` |
| `version` | `z.string()` | — | `src/openrpc.ts:34` |
| `description` | `z.string().optional()` | — | `src/openrpc.ts:35` |

### `src/openrpc.OpenRpcDocument.methods[]` — zod-object — `src/openrpc.ts:38`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/openrpc.ts:40` |
| `summary` | `z.string()` | — | `src/openrpc.ts:41` |
| `params` | `z.array(z.looseObject({ name: z.string(), required: z.boolean(), schema: z.unknown() }))` | — | `src/openrpc.ts:42` |
| `errors` | `z.array(z.looseObject({ code: z.number(), message: z.string() }))` | — | `src/openrpc.ts:45` |
| `x-principals` | `z.array(z.string())` | — | `src/openrpc.ts:46` |
| `x-human-only` | `z.union([z.boolean(), z.object({ when: z.string() })])` | — | `src/openrpc.ts:47` |

### `src/openrpc.OpenRpcDocument.methods[].params[]` — zod-object — `src/openrpc.ts:42`

| field | type | default | at |
|---|---|---|---|
| `name` | `z.string()` | — | `src/openrpc.ts:43` |
| `required` | `z.boolean()` | — | `src/openrpc.ts:43` |
| `schema` | `z.unknown()` | — | `src/openrpc.ts:43` |

### `src/openrpc.OpenRpcDocument.methods[].errors[]` — zod-object — `src/openrpc.ts:45`

| field | type | default | at |
|---|---|---|---|
| `code` | `z.number()` | — | `src/openrpc.ts:45` |
| `message` | `z.string()` | — | `src/openrpc.ts:45` |

### `src/openrpc.OpenRpcDocument.methods[].x-human-only` — zod-union — `src/openrpc.ts:47`

| variant | shape | default | at |
|---|---|---|---|
| `boolean` | `z.boolean()` | — | `src/openrpc.ts:47` |
| `object` | `z.object({ when: z.string() })` | — | `src/openrpc.ts:47` |

### `src/openrpc.OpenRpcDocument.methods[].x-human-only[1]` — zod-object — `src/openrpc.ts:47`

| field | type | default | at |
|---|---|---|---|
| `when` | `z.string()` | — | `src/openrpc.ts:47` |

### `src/openrpc.OpenRpcOptions` — interface — `src/openrpc.ts:53-68`

| field | type | default | at | note |
|---|---|---|---|---|
| `title` | `string` | — | `src/openrpc.ts:54` |  |
| `version` | `string` | — | `src/openrpc.ts:56` | App version, and the API version when it moves separately (`0.3.1+api1`). |
| `description` | `?: string` | — | `src/openrpc.ts:57` |  |
| `servers` | `OpenRpcServer[] → src/openrpc.OpenRpcServer` | — | `src/openrpc.ts:58` |  |
| `capabilities` | `Record<string, CapabilityContract> → src/capability.CapabilityContract` | — | `src/openrpc.ts:59` |  |
| `codes` | `Readonly<Record<string, number>>` | — | `src/openrpc.ts:61` | The app's frozen name → code table (`defineFailureCodes`). |
| `refusalDetails` | `?: Readonly<Record<string, z.ZodType>> → ZodType (zod)` | — | `src/openrpc.ts:63` | Typed details per refusal name (zod), e.g. `{ ...SUITE_REFUSAL_DETAILS, overlap: OverlapDetails }`. |
| `alwaysPossible` | `?: readonly string[]` | — | `src/openrpc.ts:65` | Refusals ANY call can make (a bad principal, bad input, an unknown name, a fault) — listed on every method. |
| `generatedBy` | `?: string` | — | `src/openrpc.ts:67` | Where the document came from, for `x-generated-by`. |

### `src/openrpc.JsonRpcRequest` — zod-object — `src/openrpc.ts:182-187`

*aliases* `JsonRpcRequest` `src/openrpc.ts:188`

| field | type | default | at |
|---|---|---|---|
| `jsonrpc` | `z.literal('2.0')` | — | `src/openrpc.ts:183` |
| `method` | `z.string().min(1)` | — | `src/openrpc.ts:184` |
| `params` | `z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())]).optional()` | — | `src/openrpc.ts:185` |
| `id` | `z.union([z.string(), z.number(), z.null()]).optional()` | — | `src/openrpc.ts:186` |

### `src/openrpc.JsonRpcRequest.params` — zod-union — `src/openrpc.ts:185`

| variant | shape | default | at |
|---|---|---|---|
| `record` | `z.record(z.string(), z.unknown())` | — | `src/openrpc.ts:185` |
| `array` | `z.array(z.unknown())` | — | `src/openrpc.ts:185` |

### `src/openrpc.JsonRpcRequest.id` — zod-union — `src/openrpc.ts:186`

| variant | shape | default | at |
|---|---|---|---|
| `string` | `z.string()` | — | `src/openrpc.ts:186` |
| `number` | `z.number()` | — | `src/openrpc.ts:186` |
| `null` | `z.null()` | — | `src/openrpc.ts:186` |

### `src/openrpc.CallAnswer` — type-union on `ok` — `src/openrpc.ts:191`

What an app's seam answers: the value, or a named refusal.

| variant | shape | default | at |
|---|---|---|---|
| `true` | `{ ok: true; value: unknown }` | — | `src/openrpc.ts:191` |
| `false` | `{ ok: false; error: Refusal }` | — | `src/openrpc.ts:191` |

### `src/openrpc.CallAnswer[ok=false]` — type — `src/openrpc.ts:191`

| field | type | default | at |
|---|---|---|---|
| `ok` | `false` | — | `src/openrpc.ts:191` |
| `error` | `Refusal → src/failure-codes.Refusal` | — | `src/openrpc.ts:191` |

### `src/openrpc.CallAnswer[ok=true]` — type — `src/openrpc.ts:191`

| field | type | default | at |
|---|---|---|---|
| `ok` | `true` | — | `src/openrpc.ts:191` |
| `value` | `unknown` | — | `src/openrpc.ts:191` |

### `src/openrpc.JsonRpcOptions` — interface — `src/openrpc.ts:193-203`

| field | type | default | at | note |
|---|---|---|---|---|
| `codes` | `Readonly<Record<string, number>>` | — | `src/openrpc.ts:194` |  |
| `names` | `?: { unknownCapability?: string; invalidInput?: string; internal?: string }` | — | `src/openrpc.ts:196` | The app's names for the three standard cases, when it does not use these. |
| `refuseNotifications` | `?: boolean` | — | `src/openrpc.ts:202` | Refuse a notification (a request with no `id`) instead of running it. JSON-RPC lets a server stay silent on one, |

### `src/openrpc.JsonRpcOptions.names` — type — `src/openrpc.ts:196`

| field | type | default | at |
|---|---|---|---|
| `unknownCapability` | `?: string` | — | `src/openrpc.ts:196` |
| `invalidInput` | `?: string` | — | `src/openrpc.ts:196` |
| `internal` | `?: string` | — | `src/openrpc.ts:196` |

### `src/project-folder.ProjectCode` — zod-scalar — `src/project-folder.ts:5-7`

A project code: one lowercase letter and two digits (`a01`, `d02`).

*aliases* `ProjectCode` `src/project-folder.ts:8`

`z.string().regex(/^[a-z]\d{2}$/, 'code must be one lowercase letter + two digits')`

### `src/project-folder.KebabSlug` — zod-scalar — `src/project-folder.ts:11-13`

Kebab-case: lowercase letters and digits, single hyphens between words.

`z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be kebab-case (a-z, 0-9, single hyphens)')`

### `src/project-folder.ProjectFolder` — zod-object — `src/project-folder.ts:15`

*aliases* `ProjectFolder` `src/project-folder.ts:16`

| field | type | default | at |
|---|---|---|---|
| `code` | `ProjectCode → src/project-folder.ProjectCode` | — | `src/project-folder.ts:15` |
| `slug` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/project-folder.ts:15` |

### `src/publish.Iso` — zod-scalar — `src/publish.ts:94`

`z.iso.datetime({ offset: true })`

### `src/publish.PublishExport` — zod-object — `src/publish.ts:97-118`

One file in `videos/<name>/` that a person could ship, with its caption file beside it (same stem) if any.

*aliases* `PublishExport` `src/publish.ts:119`

| field | type | default | at | note |
|---|---|---|---|---|
| `file` | `z.string().min(1)` | — | `src/publish.ts:99` | Project-relative, `/`-separated. |
| `kind` | `z.enum(['cut', 'audio', 'overlay', 'part', 'edit', 'cast', 'legacy']).nullable()` | — | `src/publish.ts:104` | `cut` · `audio` · `overlay` (D15) · `part` · `edit` · `cast` (v0.26.0); `legacy` for a file named with a retired |
| `variant` | `z.string().nullable()` | — | `src/publish.ts:105` |  |
| `app` | `WholeVideoApp.nullable() → src/video-file.WholeVideoApp` | — | `src/publish.ts:107` | Who made it: `wholeVideoOwner`'s answer (the gatherer has the project), else `exportApp(kind)`. |
| `source` | `z.string().nullable().default(null)` | `null` | `src/publish.ts:112` | Where the file came from, in words, when the app knows better than the kind does ("FliCut export", "FliEdit |
| `modifiedAt` | `Iso → src/publish.Iso` | — | `src/publish.ts:113` |  |
| `durationSec` | `z.number().nullable()` | — | `src/publish.ts:114` |  |
| `srt` | `z.object({ file: z.string().min(1), modifiedAt: Iso, durationSec: z.number().nullable() }).nullable() → src/publish.Iso` | — | `src/publish.ts:115` |  |

### `src/publish.PublishExport.srt` — zod-object — `src/publish.ts:115`

| field | type | default | at |
|---|---|---|---|
| `file` | `z.string().min(1)` | — | `src/publish.ts:116` |
| `modifiedAt` | `Iso → src/publish.Iso` | — | `src/publish.ts:116` |
| `durationSec` | `z.number().nullable()` | — | `src/publish.ts:116` |

### `src/publish.PublishEdit` — zod-object — `src/publish.ts:122`

An edit document for the video: FliCut's `fli.cut.<name>.json` or FliEdit's `fli.edit.<name>.json`.

*aliases* `PublishEdit` `src/publish.ts:123`

| field | type | default | at |
|---|---|---|---|
| `file` | `z.string().min(1)` | — | `src/publish.ts:122` |
| `app` | `EditApp → src/publish.EditApp` | — | `src/publish.ts:122` |
| `modifiedAt` | `Iso → src/publish.Iso` | — | `src/publish.ts:122` |

### `src/publish.PublishLaunch` — zod-object — `src/publish.ts:126-135`

What YLO's `launch.json` (the workshop) offers, reduced to what the rules need.

*aliases* `PublishLaunch` `src/publish.ts:136`

| field | type | default | at | note |
|---|---|---|---|---|
| `file` | `z.string().min(1)` | — | `src/publish.ts:127` |  |
| `madeAt` | `Iso → src/publish.Iso` | — | `src/publish.ts:129` | When its texts were made (`updated_at`, else the file's time). |
| `titles` | `z.array(z.object({ id: z.string().nullable(), text: z.string() }))` | — | `src/publish.ts:131` | The titles bound to YLO's variant slots, slot 1 first. |
| `description` | `z.string().nullable()` | — | `src/publish.ts:132` |  |
| `chapters` | `z.array(z.record(z.string(), z.unknown()))` | — | `src/publish.ts:134` | YLO's `Chapter{n,title,timestamp}` list (empty when none). |

### `src/publish.PublishLaunch.titles[]` — zod-object — `src/publish.ts:131`

| field | type | default | at |
|---|---|---|---|
| `id` | `z.string().nullable()` | — | `src/publish.ts:131` |
| `text` | `z.string()` | — | `src/publish.ts:131` |

### `src/publish.PublishFacts` — zod-object — `src/publish.ts:138-146`

*aliases* `PublishFacts` `src/publish.ts:147`

| field | type | default | at | note |
|---|---|---|---|---|
| `video` | `z.string().nullable()` | — | `src/publish.ts:140` | The video folder name, or null for a project with no video yet. |
| `exports` | `z.array(PublishExport) → src/publish.PublishExport` | — | `src/publish.ts:141` |  |
| `edits` | `z.array(PublishEdit) → src/publish.PublishEdit` | — | `src/publish.ts:142` |  |
| `resources` | `z.array(Resource) → src/resources.Resource` | — | `src/publish.ts:144` | The project's resources for this video (and the project's own, `video: null`). |
| `launch` | `PublishLaunch.nullable() → src/publish.PublishLaunch` | — | `src/publish.ts:145` |  |

### `src/publish.PublishRow` — zod-object — `src/publish.ts:149-167`

*aliases* `PublishRow` `src/publish.ts:168`

| field | type | default | at | note |
|---|---|---|---|---|
| `piece` | `PublishPiece → src/publish.PublishPiece` | — | `src/publish.ts:150` |  |
| `label` | `z.string()` | — | `src/publish.ts:151` |  |
| `state` | `PublishState → src/publish.PublishState` | — | `src/publish.ts:152` |  |
| `value` | `z.string().nullable()` | — | `src/publish.ts:154` | What would ship, in a few words (a file name, a title, "Strong noise removal"). |
| `file` | `z.string().nullable()` | — | `src/publish.ts:156` | The project-relative file behind it, when there is one. |
| `source` | `z.enum(['choice', 'rule', 'brand', 'ylo', 'none'])` | — | `src/publish.ts:158` | Where the answer came from: `choice`, `rule`, `brand`, `ylo`, or `none`. |
| `why` | `z.string()` | — | `src/publish.ts:160` | One line: why this state. Kept for the audit trail. |
| `resourceId` | `z.string().nullable()` | — | `src/publish.ts:162` | The resource behind a choice, so a person or agent can change it. |
| `by` | `z.string().nullable()` | — | `src/publish.ts:164` | Who made it: a principal (`human:ui`, `agent:tuber`, `cli`) or `rule:<id>`; null when nothing is there. |
| `at` | `Iso.nullable() → src/publish.Iso` | — | `src/publish.ts:166` | When the thing behind it was made or chosen (for an ⓘ, never shown as a timestamp). |

### `src/publish.PublishReadiness` — zod-object — `src/publish.ts:170-183`

*aliases* `PublishReadiness` `src/publish.ts:184`

| field | type | default | at | note |
|---|---|---|---|---|
| `video` | `z.string().nullable()` | — | `src/publish.ts:171` |  |
| `rows` | `z.array(PublishRow) → src/publish.PublishRow` | — | `src/publish.ts:172` |  |
| `ready` | `z.number().int()` | — | `src/publish.ts:173` |  |
| `total` | `z.number().int()` | — | `src/publish.ts:174` |  |
| `suggestions` | `z.number().int()` | — | `src/publish.ts:176` | Ready rows a person has not decided (agent choices + rule guesses). |
| `counts` | `z.object({ set: z.number().int(), suggested: z.number().int(), inferred: z.number().int(), notReady: z.number().int() })` | — | `src/publish.ts:177` |  |

### `src/publish.PublishReadiness.counts` — zod-object — `src/publish.ts:177`

| field | type | default | at |
|---|---|---|---|
| `set` | `z.number().int()` | — | `src/publish.ts:178` |
| `suggested` | `z.number().int()` | — | `src/publish.ts:179` |
| `inferred` | `z.number().int()` | — | `src/publish.ts:180` |
| `notReady` | `z.number().int()` | — | `src/publish.ts:181` |

### `src/publish.PublishedVideo` — zod-object — `src/publish.ts:705-715`

*aliases* `PublishedVideo` `src/publish.ts:716`

| field | type | default | at | note |
|---|---|---|---|---|
| `resourceId` | `z.string()` | — | `src/publish.ts:706` |  |
| `video` | `z.string().nullable()` | — | `src/publish.ts:707` |  |
| `path` | `z.string().nullable()` | — | `src/publish.ts:708` |  |
| `youtubeId` | `z.string().optional()` | — | `src/publish.ts:710` | Only for YouTube publishes; a platform-URL publish (Skool, other) has none. |
| `platform` | `z.enum(PUBLISH_PLATFORMS) → src/publish.PUBLISH_PLATFORMS` | — | `src/publish.ts:711` |  |
| `url` | `z.string()` | — | `src/publish.ts:712` |  |
| `publishedAt` | `Iso → src/publish.Iso` | — | `src/publish.ts:713` |  |
| `by` | `z.string()` | — | `src/publish.ts:714` |  |

### `src/publisher.PublisherOptions` — interface — `src/publisher.ts:24-42`

| field | type | default | at | note |
|---|---|---|---|---|
| `url` | `?: string` | — | `src/publisher.ts:26` | The service's base address, or its full `/events` address. Overrides `FLI_EVENTS_URL` and discovery. |
| `allowRemote` | `?: boolean` | — | `src/publisher.ts:28` | Accept an address that is not on this Mac. For tests only: history is per Mac. |
| `controlFile` | `?: string` | — | `src/publisher.ts:30` | FliTools' control file. Default `<home>/Library/Application Support/flitools/control.json`. |
| `home` | `?: string` | — | `src/publisher.ts:31` |  |
| `queueLimit` | `?: number` | — | `src/publisher.ts:32` |  |
| `timeoutMs` | `?: number` | — | `src/publisher.ts:34` | How long one request may take. Default 1 s. |
| `backoffMs` | `?: number` | — | `src/publisher.ts:36` | First and longest wait while the service is away. Defaults 500 ms and 30 s; the wait doubles. |
| `maxBackoffMs` | `?: number` | — | `src/publisher.ts:37` |  |
| `log` | `?: (line: string) => void` | — | `src/publisher.ts:39` | Where the lines about lost events and an unreachable service go. Default `console.warn`. |
| `env` | `?: Readonly<Record<string, string \| undefined>>` | — | `src/publisher.ts:41` | The environment read for `FLI_EVENTS_URL`. Default `process.env`. |

### `src/publisher.PublisherStats` — type — `src/publisher.ts:44-51`

| field | type | default | at | note |
|---|---|---|---|---|
| `queued` | `number` | — | `src/publisher.ts:45` |  |
| `sent` | `number` | — | `src/publisher.ts:46` |  |
| `dropped` | `number` | — | `src/publisher.ts:48` | Pushed out of a full queue. |
| `refused` | `number` | — | `src/publisher.ts:50` | Refused by the service and not retried, or not sent because the address is not on this Mac. |

### `src/publisher.Publisher` — type — `src/publisher.ts:53-61`

| field | type | default | at | note |
|---|---|---|---|---|
| `publish` | `(event: ToolEvent): void` | — | `src/publisher.ts:55` | Queue one event. Synchronous, never throws. |
| `flush` | `(ms?: number): Promise<boolean>` | — | `src/publisher.ts:57` | Try to send what is queued, for at most `ms` (≤ 500). True when the queue emptied. Never rejects. |
| `close` | `(ms?: number): Promise<void>` | — | `src/publisher.ts:59` | `flush`, then stop: drop what is left and abort a request in flight. |
| `stats` | `(): PublisherStats` | — | `src/publisher.ts:60` |  |

### `src/recipe-paths.RecipePathWarning` — zod-object — `src/recipe-paths.ts:18-27`

*aliases* `RecipePathWarning` `src/recipe-paths.ts:28`

| field | type | default | at | note |
|---|---|---|---|---|
| `file` | `z.string()` | — | `src/recipe-paths.ts:20` | Project-relative file, `/`-separated; empty for a bare value. |
| `pointer` | `z.string()` | — | `src/recipe-paths.ts:22` | RFC 6901 JSON pointer to the string (`/audio/arms/0/path`). |
| `value` | `z.string()` | — | `src/recipe-paths.ts:23` |  |
| `problem` | `RecipePathProblem → src/recipe-paths.RecipePathProblem` | — | `src/recipe-paths.ts:24` |  |
| `insideProject` | `z.boolean().nullable()` | — | `src/recipe-paths.ts:26` | An absolute path that is inside this project is still absolute (it breaks on another machine); null when unknown. |

### `src/recording-sets.SetId` — zod-scalar — `src/recording-sets.ts:31-33`

`z.string().regex(SET_ID, 'set id must be kebab-case (a-z, 0-9, single hyphens)')`

### `src/recording-sets.SetEntry` — zod-object — `src/recording-sets.ts:36-41`

One entry of `hub/sets.json`. `id` is the folder name; the array order is the set order.

*aliases* `SetEntry` `src/recording-sets.ts:42`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `SetId → src/recording-sets.SetId` | — | `src/recording-sets.ts:37` |  |
| `title` | `z.string().min(1)` | — | `src/recording-sets.ts:38` |  |
| `role` | `SetRole → src/recording-sets.SetRole` | — | `src/recording-sets.ts:40` | `video`: the set is its own video. `part`: it is one part of a video made from several sets. |

### `src/recording-sets.SetsFile` — zod-object — `src/recording-sets.ts:44`

*aliases* `SetsFile` `src/recording-sets.ts:45`

| field | type | default | at |
|---|---|---|---|
| `sets` | `z.array(SetEntry) → src/recording-sets.SetEntry` | — | `src/recording-sets.ts:44` |

### `src/recording-sets.ProjectSet` — zod-object — `src/recording-sets.ts:47-60`

*aliases* `ProjectSet` `src/recording-sets.ts:61`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `SetId.nullable() → src/recording-sets.SetId` | — | `src/recording-sets.ts:49` | The folder name; `null` for the one implicit set of a project without sets. |
| `title` | `z.string()` | — | `src/recording-sets.ts:50` |  |
| `role` | `SetRole → src/recording-sets.SetRole` | — | `src/recording-sets.ts:51` |  |
| `legacy` | `z.boolean()` | — | `src/recording-sets.ts:53` | True for the implicit set of a project without `hub/sets/`: its folders are the project's own. |
| `listed` | `z.boolean()` | — | `src/recording-sets.ts:55` | False when the folder exists but `sets.json` does not name it (shown after the listed sets, titled by id). |
| `recordings` | `z.string()` | — | `src/recording-sets.ts:57` | Absolute recordings folder (it may not exist yet). |
| `transcripts` | `z.string()` | — | `src/recording-sets.ts:59` | Absolute transcripts folder (it may not exist yet). |

### `src/recording-sets.MediaLocation` — zod-object — `src/recording-sets.ts:227-233`

*aliases* `MediaLocation` `src/recording-sets.ts:234`

| field | type | default | at | note |
|---|---|---|---|---|
| `projectDir` | `z.string()` | — | `src/recording-sets.ts:229` | The project folder (never `<project>/hub`, never a set folder). |
| `set` | `SetId.nullable() → src/recording-sets.SetId` | — | `src/recording-sets.ts:231` | The set the file is in; `null` in a project without sets. |
| `layout` | `ProjectLayoutSchema → src/classify.ProjectLayout` | — | `src/recording-sets.ts:232` |  |

### `src/recording.RecordingTag` — zod-scalar — `src/recording.ts:14-16`

`z.string().regex(TAG, 'tag must be uppercase letters/digits with a letter')`

### `src/recording.Recording` — zod-object — `src/recording.ts:18-45`

*aliases* `Recording` `src/recording.ts:46`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `z.number().int().min(1).max(99)` | — | `src/recording.ts:20` |
| `segment` | `z.number().int().min(1).nullable()` | — | `src/recording.ts:21` |
| `slug` | `z.string().regex(/^[a-z0-9.]+(?:-[a-z0-9.]+)*$/, 'slug must be kebab-case (a-z, 0-9, periods, hyphens)')` | — | `src/recording.ts:22` |
| `tags` | `z.array(RecordingTag) → src/recording.RecordingTag` | — | `src/recording.ts:28` |
| `ext` | `z.string().regex(/^[A-Za-z0-9]*[A-Za-z][A-Za-z0-9]*$/, 'ext must be letters/digits with a letter, without the dot')` | — | `src/recording.ts:29` |

### `src/renders.PathSegment` — zod-scalar — `src/renders.ts:15-21`

`<project>/-renders/<tool>/` (R2, David 2026-10-05: "they only need to live around long enough for the video to get

`z.string().min(1).refine((value) => !/[/\\]/.test(value) && value !== '.' && value !== '..', 'must be a single path segment')`

### `src/renders.RendersPathInput` — zod-object — `src/renders.ts:23-29`

*aliases* `RendersPathInput` `src/renders.ts:30`

| field | type | default | at | note |
|---|---|---|---|---|
| `projectDir` | `z.string().refine((value) => path.isAbsolute(value), 'must be an absolute path') → path (node:path)` | — | `src/renders.ts:25` | The absolute project folder (`<brand root>/<code>-<name>`). |
| `tool` | `PathSegment → src/renders.PathSegment` | — | `src/renders.ts:27` | The tool that renders: `remotion`, `hyperframes`, `ffmpeg`, `flicut`… |
| `subject` | `PathSegment.optional() → src/renders.PathSegment` | — | `src/renders.ts:28` |  |

### `src/renders.RendersTool` — zod-object — `src/renders.ts:52-56`

*aliases* `RendersTool` `src/renders.ts:57`

| field | type | default | at |
|---|---|---|---|
| `tool` | `z.string()` | — | `src/renders.ts:53` |
| `files` | `z.number().int()` | — | `src/renders.ts:54` |
| `bytes` | `z.number().int()` | — | `src/renders.ts:55` |

### `src/renders.RendersTally` — zod-object — `src/renders.ts:59-68`

*aliases* `RendersTally` `src/renders.ts:69`

| field | type | default | at | note |
|---|---|---|---|---|
| `present` | `z.boolean()` | — | `src/renders.ts:61` | Is `-renders/` a real folder here (never a link elsewhere)? |
| `files` | `z.number().int()` | — | `src/renders.ts:62` |  |
| `bytes` | `z.number().int()` | — | `src/renders.ts:63` |  |
| `heavy` | `z.boolean()` | — | `src/renders.ts:65` | Over `FOLDER_HEAVY.heavyBytes`: amber. |
| `tools` | `z.array(RendersTool) → src/renders.RendersTool` | — | `src/renders.ts:67` | One row per tool folder, biggest first. Loose files directly in `-renders/` count under the tool `""`. |

### `src/renders.ClearRendersResult` — zod-union on `kind` — `src/renders.ts:121-134`

*aliases* `ClearRendersResult` `src/renders.ts:135`

| variant | shape | default | at |
|---|---|---|---|
| `cleared` | `z.object({ kind: z.literal('cleared'), /** Top-level entries of `-renders/` removed (a tool folder, or a loose file). */ removed: z.array(z…` | — | `src/renders.ts:123` |
| `refused` | `z.object({ kind: z.literal('refused'), reason: z.enum(['invalid-input', 'not-a-folder', 'io-error']), message: z.string() })` | — | `src/renders.ts:130` |

### `src/renders.ClearRendersResult[kind=cleared]` — zod-object — `src/renders.ts:122-128`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.literal('cleared')` | — | `src/renders.ts:123` |  |
| `removed` | `z.array(z.string())` | — | `src/renders.ts:125` | Top-level entries of `-renders/` removed (a tool folder, or a loose file). |
| `files` | `z.number().int()` | — | `src/renders.ts:126` |  |
| `bytes` | `z.number().int()` | — | `src/renders.ts:127` |  |

### `src/renders.ClearRendersResult[kind=refused]` — zod-object — `src/renders.ts:129-133`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/renders.ts:130` |
| `reason` | `z.enum(['invalid-input', 'not-a-folder', 'io-error'])` | — | `src/renders.ts:131` |
| `message` | `z.string()` | — | `src/renders.ts:132` |

### `src/resources.Text` — zod-scalar — `src/resources.ts:25`

`z.string().trim().min(1).max(200)`

### `src/resources.Key` — zod-scalar — `src/resources.ts:26-28`

`z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'a kind or group is kebab-case, e.g. shorts-hook')`

### `src/resources.ResourceGroup` — zod-object — `src/resources.ts:56-61`

*aliases* `ResourceGroup` `src/resources.ts:62`

| field | type | default | at |
|---|---|---|---|
| `group` | `Key → src/resources.Key` | — | `src/resources.ts:57` |
| `label` | `Text → src/resources.Text` | — | `src/resources.ts:58` |
| `order` | `z.number().int().default(50)` | `50` | `src/resources.ts:59` |
| `changed` | `Stamp → src/stamp.Stamp` | — | `src/resources.ts:60` |

### `src/resources.ResourceKind` — zod-object — `src/resources.ts:64-75`

*aliases* `ResourceKind` `src/resources.ts:76`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `Key → src/resources.Key` | — | `src/resources.ts:65` |  |
| `group` | `Key → src/resources.Key` | — | `src/resources.ts:66` |  |
| `label` | `Text → src/resources.Text` | — | `src/resources.ts:67` |  |
| `value` | `ResourceValue → src/resources.ResourceValue` | — | `src/resources.ts:68` |  |
| `many` | `z.boolean().default(false)` | `false` | `src/resources.ts:69` |  |
| `choose` | `ResourceChoose.default('none') → src/resources.ResourceChoose` | `'none'` | `src/resources.ts:70` |  |
| `audience` | `z.array(ResourceAudience).optional() → src/resources.ResourceAudience` | — | `src/resources.ts:72` | Who sees it by default when a resource gives none. |
| `hint` | `z.string().max(300).optional()` | — | `src/resources.ts:73` |  |
| `changed` | `Stamp → src/stamp.Stamp` | — | `src/resources.ts:74` |  |

### `src/resources.ResourceOff` — zod-object — `src/resources.ts:79-81`

A lower level switching off an inherited kind or group.

*aliases* `ResourceOff` `src/resources.ts:82`

| field | type | default | at |
|---|---|---|---|
| `kind` | `Key.optional() → src/resources.Key` | — | `src/resources.ts:80` |
| `group` | `Key.optional() → src/resources.Key` | — | `src/resources.ts:80` |
| `changed` | `Stamp → src/stamp.Stamp` | — | `src/resources.ts:80` |

### `src/resources.ResourceVideo` — zod-scalar — `src/resources.ts:85-88`

A video name in the `videos/` naming; the folder need not exist yet (ideas come first). `null` = the project's.

`z.string().regex(VIDEO_FOLDER_PATTERN, 'video must be a kebab-case video name').nullable()`

### `src/resources.ResourceRef` — zod-object — `src/resources.ts:90-94`

*aliases* `ResourceRef` `src/resources.ts:95`

| field | type | default | at |
|---|---|---|---|
| `schema` | `z.string().min(1).max(80)` | — | `src/resources.ts:91` |
| `id` | `z.string().max(200).optional()` | — | `src/resources.ts:92` |
| `file` | `z.string().max(1000).optional()` | — | `src/resources.ts:93` |

### `src/resources.Resource` — zod-object — `src/resources.ts:97-115`

*aliases* `Resource` `src/resources.ts:116`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.string().regex(/^r_[a-z0-9]{6 }$/)` | — | `src/resources.ts:98` |  |
| `kind` | `Key → src/resources.Key` | — | `src/resources.ts:99` |  |
| `video` | `ResourceVideo.default(null) → src/resources.ResourceVideo` | `null` | `src/resources.ts:100` |  |
| `title` | `z.string().max(300).optional()` | — | `src/resources.ts:101` |  |
| `text` | `z.string().max(20_000).optional()` | — | `src/resources.ts:102` |  |
| `url` | `z.string().max(2000).optional()` | — | `src/resources.ts:104` | Where it came from on the web. A file's own copy is `path`; the url is then only provenance. |
| `path` | `z.string().max(1000).optional()` | — | `src/resources.ts:106` | Project-relative (`resources/…`) when inside the project, else absolute. |
| `tags` | `z.array(z.string().trim().min(1).max(60)).default([])` | `[]` | `src/resources.ts:107` |  |
| `audience` | `z.array(ResourceAudience).default([]) → src/resources.ResourceAudience` | `[]` | `src/resources.ts:108` |  |
| `status` | `ResourceStatus.default('candidate') → src/resources.ResourceStatus` | `'candidate'` | `src/resources.ts:109` |  |
| `ref` | `ResourceRef.optional() → src/resources.ResourceRef` | — | `src/resources.ts:110` |  |
| `meta` | `z.record(z.string(), z.unknown()).optional()` | — | `src/resources.ts:112` | The producer's payload, stored as given (a thumbnail's generation_record, chapters, provenance fields…). |
| `added` | `Stamp → src/stamp.Stamp` | — | `src/resources.ts:113` |  |
| `changed` | `Stamp → src/stamp.Stamp` | — | `src/resources.ts:114` |  |

### `src/resources.ResourcesFile` — zod-object — `src/resources.ts:118-124`

*aliases* `ResourcesFile` `src/resources.ts:125`

| field | type | default | at |
|---|---|---|---|
| `schema` | `z.literal(1)` | — | `src/resources.ts:119` |
| `groups` | `z.array(ResourceGroup).default([]) → src/resources.ResourceGroup` | `[]` | `src/resources.ts:120` |
| `kinds` | `z.array(ResourceKind).default([]) → src/resources.ResourceKind` | `[]` | `src/resources.ts:121` |
| `off` | `z.array(ResourceOff).default([]) → src/resources.ResourceOff` | `[]` | `src/resources.ts:122` |
| `resources` | `z.array(Resource).default([]) → src/resources.Resource` | `[]` | `src/resources.ts:123` |

### `src/resources.ResourceRegistry` — zod-object — `src/resources.ts:147-150`

The merged registry: each row with the level it came from.

*aliases* `ResourceRegistry` `src/resources.ts:151`

| field | type | default | at |
|---|---|---|---|
| `groups` | `z.array(ResourceGroup.extend(From)) → src/resources.ResourceGroup, src/resources.From` | — | `src/resources.ts:148` |
| `kinds` | `z.array(ResourceKind.extend(From)) → src/resources.ResourceKind, src/resources.From` | — | `src/resources.ts:149` |

### `src/resources.ReadResourcesOptions` — interface — `src/resources.ts:156-160`

| field | type | default | at |
|---|---|---|---|
| `globalFile` | `?: string` | — | `src/resources.ts:157` |
| `brandRoot` | `?: string` | — | `src/resources.ts:158` |
| `projectDir` | `?: string` | — | `src/resources.ts:159` |

### `src/resources.ResourcesRead` — zod-object — `src/resources.ts:162-172`

*aliases* `ResourcesRead` `src/resources.ts:173`

| field | type | default | at | note |
|---|---|---|---|---|
| `registry` | `ResourceRegistry → src/resources.ResourceRegistry` | — | `src/resources.ts:163` |  |
| `resources` | `z.array(Resource) → src/resources.Resource` | — | `src/resources.ts:165` | The project's resources (empty without a project). |
| `levels` | `z.object({ global: ResourcesFile.nullable(), brand: ResourcesFile.nullable(), project: ResourcesFile.nullable() }) → src/resources.ResourcesFile` | — | `src/resources.ts:166` |  |
| `invalid` | `z.array(InvalidFile) → src/results.InvalidFile` | — | `src/resources.ts:171` |  |

### `src/resources.ResourcesRead.levels` — zod-object — `src/resources.ts:166`

| field | type | default | at |
|---|---|---|---|
| `global` | `ResourcesFile.nullable() → src/resources.ResourcesFile` | — | `src/resources.ts:167` |
| `brand` | `ResourcesFile.nullable() → src/resources.ResourcesFile` | — | `src/resources.ts:168` |
| `project` | `ResourcesFile.nullable() → src/resources.ResourcesFile` | — | `src/resources.ts:169` |

### `src/resources.ResourceInput` — zod-object — `src/resources.ts:285-298`

*aliases* `ResourceInput` `src/resources.ts:299`

| field | type | default | at |
|---|---|---|---|
| `video` | `ResourceVideo.optional() → src/resources.ResourceVideo` | — | `src/resources.ts:294` |
| `tags` | `z.array(z.string().trim().min(1).max(60)).optional()` | — | `src/resources.ts:295` |
| `audience` | `z.array(ResourceAudience).optional() → src/resources.ResourceAudience` | — | `src/resources.ts:296` |
| `status` | `ResourceStatus.optional() → src/resources.ResourceStatus` | — | `src/resources.ts:297` |

### `src/resources.ResourceChange` — type — `src/resources.ts:309`

| field | type | default | at |
|---|---|---|---|
| `file` | `ResourcesFile → src/resources.ResourcesFile` | — | `src/resources.ts:309` |
| `resource` | `Resource → src/resources.Resource` | — | `src/resources.ts:309` |
| `warnings` | `string[]` | — | `src/resources.ts:309` |

### `src/resources.ResourcePatch` — zod-object — `src/resources.ts:387-394`

*aliases* `ResourcePatch` `src/resources.ts:395`

| field | type | default | at |
|---|---|---|---|
| `video` | `ResourceVideo.optional() → src/resources.ResourceVideo` | — | `src/resources.ts:394` |
| `audience` | `z.array(ResourceAudience).optional() → src/resources.ResourceAudience` | — | `src/resources.ts:394` |

### `src/resources.WriteResourcesResult` — zod-discriminated-union on `kind` — `src/resources.ts:531-539`

*aliases* `WriteResourcesResult` `src/resources.ts:540`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `z.object({ kind: z.literal('written'), path: z.string() })` | — | `src/resources.ts:532` |
| `refused` | `z.object({ kind: z.literal('refused'), reason: z.enum(['invalid-input', 'io-error']), path: z.string(), message: z.string() })` | — | `src/resources.ts:534` |

### `src/resources.WriteResourcesResult[kind=written]` — zod-object — `src/resources.ts:532`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('written')` | — | `src/resources.ts:532` |
| `path` | `z.string()` | — | `src/resources.ts:532` |

### `src/resources.WriteResourcesResult[kind=refused]` — zod-object — `src/resources.ts:533-538`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/resources.ts:534` |
| `reason` | `z.enum(['invalid-input', 'io-error'])` | — | `src/resources.ts:535` |
| `path` | `z.string()` | — | `src/resources.ts:536` |
| `message` | `z.string()` | — | `src/resources.ts:537` |

### `src/results.InvalidFile` — zod-object — `src/results.ts:4-9`

A JSON file that was found but could not be used. Readers return this instead of throwing.

*aliases* `InvalidFile` `src/results.ts:10`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('invalid')` | — | `src/results.ts:5` |
| `path` | `z.string()` | — | `src/results.ts:6` |
| `reason` | `z.enum(['unreadable', 'not-json', 'schema'])` | — | `src/results.ts:7` |
| `message` | `z.string()` | — | `src/results.ts:8` |

### `src/results.validFile()` — zod-factory — `src/results.ts:13-15`

A JSON file that was found and matched `value`'s schema.

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('valid')` | — | `src/results.ts:14` |
| `path` | `z.string()` | — | `src/results.ts:14` |
| `value` | `value` | — | `src/results.ts:14` |

### `src/results.readFileResult()` — zod-factory (zod-union) on `kind` — `src/results.ts:19-21`

Absent → `null`; present and valid → `ValidFile`; present and unusable → `InvalidFile`.

| variant | shape | default | at |
|---|---|---|---|
| `validFile` | `validFile(value) → src/results.validFile()` | — | `src/results.ts:20` |
| `InvalidFile` | `InvalidFile → src/results.InvalidFile` | — | `src/results.ts:20` |
| `null` | `z.null()` | — | `src/results.ts:20` |

### `src/reveal.RevealResult` — zod-discriminated-union on `kind` — `src/reveal.ts:13-21`

Open a location in Finder (David 2026-09-24, folder access — "Open in Finder" and "Copy full path" on every location

*aliases* `RevealResult` `src/reveal.ts:22`

| variant | shape | default | at |
|---|---|---|---|
| `revealed` | `z.object({ kind: z.literal('revealed'), path: z.string(), selected: z.boolean() })` | — | `src/reveal.ts:14` |
| `refused` | `z.object({ kind: z.literal('refused'), path: z.string(), reason: z.enum(['outside-roots', 'not-found', 'not-absolute', 'failed']), message:…` | — | `src/reveal.ts:16` |

### `src/reveal.RevealResult[kind=revealed]` — zod-object — `src/reveal.ts:14`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('revealed')` | — | `src/reveal.ts:14` |
| `path` | `z.string()` | — | `src/reveal.ts:14` |
| `selected` | `z.boolean()` | — | `src/reveal.ts:14` |

### `src/reveal.RevealResult[kind=refused]` — zod-object — `src/reveal.ts:15-20`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/reveal.ts:16` |
| `path` | `z.string()` | — | `src/reveal.ts:17` |
| `reason` | `z.enum(['outside-roots', 'not-found', 'not-absolute', 'failed'])` | — | `src/reveal.ts:18` |
| `message` | `z.string()` | — | `src/reveal.ts:19` |

### `src/reveal.RevealOptions` — interface — `src/reveal.ts:24-29`

| field | type | default | at | note |
|---|---|---|---|---|
| `roots` | `readonly string[]` | — | `src/reveal.ts:26` | Absolute folders the path must be inside (after resolving links). |
| `run` | `?: (args: string[]) => Promise<void>` | — | `src/reveal.ts:28` | Runs `open`; tests pass a stub so no window is ever raised. |

### `src/rollup.Window` — type — `src/rollup.ts:17-27`

| field | type | default | at | note |
|---|---|---|---|---|
| `openedAt` | `number` | — | `src/rollup.ts:18` |  |
| `timer` | `NodeJS.Timeout → NodeJS (@types/node), Timeout (@types/node)` | — | `src/rollup.ts:19` |  |
| `count` | `number` | — | `src/rollup.ts:20` |  |
| `head` | `ToolEvent \| undefined → src/event-schema.ToolEvent` | — | `src/rollup.ts:22` | The event sent for the window: the first call still counted. |
| `next` | `ToolEvent \| undefined → src/event-schema.ToolEvent` | — | `src/rollup.ts:24` | The call after `head`, which takes its place if `head` is taken out. |
| `last` | `string` | — | `src/rollup.ts:26` | When the latest call arrived, even if it was taken out since. |

### `src/rollup.RollUp` — type — `src/rollup.ts:38-43`

| field | type | default | at | note |
|---|---|---|---|---|
| `add` | `(key: string, event: ToolEvent, at: number): () => ToolEvent` | — | `src/rollup.ts:40` | Hold one read. `at` is when it arrived. Returns a way to take it out again and have it sent alone. |
| `flush` | `(): void` | — | `src/rollup.ts:42` | Send every open window now. |

### `src/series.SeriesMember` — zod-object — `src/series.ts:23-30`

*aliases* `SeriesMember` `src/series.ts:31`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.uuid()` | — | `src/series.ts:25` | The project's identity `id`. |
| `code` | `ProjectCode → src/project-folder.ProjectCode` | — | `src/series.ts:27` | The project's code when it was added; display only. |
| `label` | `z.string().min(1).optional()` | — | `src/series.ts:29` | A label for the member in this series ("Day 5"); absent → the project's name. |

### `src/series.SeriesFile` — zod-object — `src/series.ts:33-41`

*aliases* `SeriesFile` `src/series.ts:42`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.literal(1)` | — | `src/series.ts:34` |  |
| `id` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/series.ts:36` | The folder name under `series/`. |
| `brand` | `z.string().min(1)` | — | `src/series.ts:37` |  |
| `title` | `z.string().min(1)` | — | `src/series.ts:38` |  |
| `createdAt` | `z.iso.datetime({ offset: true })` | — | `src/series.ts:39` |  |
| `members` | `z.array(SeriesMember) → src/series.SeriesMember` | — | `src/series.ts:40` |  |

### `src/series.SeriesListing` — zod-object — `src/series.ts:75-79`

*aliases* `SeriesListing` `src/series.ts:80`

| field | type | default | at | note |
|---|---|---|---|---|
| `series` | `z.array(SeriesFile) → src/series.SeriesFile` | — | `src/series.ts:76` |  |
| `invalid` | `z.array(z.object({ folder: z.string(), message: z.string() }))` | — | `src/series.ts:78` | Folders under `series/` whose file is missing or unusable: listed, never hidden. |

### `src/series.SeriesListing.invalid[]` — zod-object — `src/series.ts:78`

| field | type | default | at |
|---|---|---|---|
| `folder` | `z.string()` | — | `src/series.ts:78` |
| `message` | `z.string()` | — | `src/series.ts:78` |

### `src/series.Refusal` — zod-object — `src/series.ts:103-116`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/series.ts:104` |
| `reason` | `z.enum(['invalid-input', 'series-exists', 'series-not-found', 'member-not-found', 'unusable-file', 'busy', 'io-error'])` | — | `src/series.ts:105` |
| `path` | `z.string()` | — | `src/series.ts:114` |
| `message` | `z.string()` | — | `src/series.ts:115` |

### `src/series.ChangeSeriesResult` — zod-union on `kind` — `src/series.ts:118-121`

*aliases* `ChangeSeriesResult` `src/series.ts:122`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `z.object({ kind: z.literal('written'), path: z.string(), series: SeriesFile }) → src/series.SeriesFile` | — | `src/series.ts:119` |
| `Refusal` | `Refusal → src/series.Refusal` | — | `src/series.ts:120` |

### `src/series.ChangeSeriesResult[kind=written]` — zod-object — `src/series.ts:119`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('written')` | — | `src/series.ts:119` |
| `path` | `z.string()` | — | `src/series.ts:119` |
| `series` | `SeriesFile → src/series.SeriesFile` | — | `src/series.ts:119` |

### `src/series.ChangeSeriesOptions` — interface — `src/series.ts:124-129`

| field | type | default | at | note |
|---|---|---|---|---|
| `waitMs` | `?: number` | — | `src/series.ts:126` | How long to wait for another writer's lock (default 3 s). |
| `staleMs` | `?: number` | — | `src/series.ts:128` | A lock older than this is a crashed writer's and is broken (default 10 s). |

### `src/series.SeriesRef` — zod-object — `src/series.ts:243`

| field | type | default | at |
|---|---|---|---|
| `brand` | `z.string().min(1)` | — | `src/series.ts:243` |
| `series` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/series.ts:243` |

### `src/series.Changed` — zod-object — `src/series.ts:244`

| field | type | default | at |
|---|---|---|---|
| `path` | `z.string()` | — | `src/series.ts:244` |
| `series` | `SeriesFile → src/series.SeriesFile` | — | `src/series.ts:244` |

### `src/serve.ServeCaller` — type-union on `kind` — `src/serve.ts:100-112`

| variant | shape | default | at |
|---|---|---|---|
| `direct` | `{ kind: 'direct'; loopback: boolean }` | — | `src/serve.ts:102` |
| `serve` | `{ kind: 'serve'; login: string; name: string; ip: string }` | — | `src/serve.ts:104` |
| `refused` | `{ kind: 'refused'; reason: 'funnel' \| 'no-login' \| 'not-listed'; why: string; login?: string; ip: string; }` | — | `src/serve.ts:107` |

### `src/serve.ServeCaller[kind=direct]` — type — `src/serve.ts:102`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'direct'` | — | `src/serve.ts:102` |
| `loopback` | `boolean` | — | `src/serve.ts:102` |

### `src/serve.ServeCaller[kind=serve]` — type — `src/serve.ts:104`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'serve'` | — | `src/serve.ts:104` |
| `login` | `string` | — | `src/serve.ts:104` |
| `name` | `string` | — | `src/serve.ts:104` |
| `ip` | `string` | — | `src/serve.ts:104` |

### `src/serve.ServeCaller[kind=refused]` — type — `src/serve.ts:106-112`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'refused'` | — | `src/serve.ts:107` |
| `reason` | `'funnel' \| 'no-login' \| 'not-listed'` | — | `src/serve.ts:108` |
| `why` | `string` | — | `src/serve.ts:109` |
| `login` | `?: string` | — | `src/serve.ts:110` |
| `ip` | `string` | — | `src/serve.ts:111` |

### `src/skill-cli.SkillCliOptions` — type — `src/skill-cli.ts:14-17`

The `fli-skill` command, run from an app's repository root.

| field | type | default | at |
|---|---|---|---|
| `root` | `?: string` | — | `src/skill-cli.ts:15` |
| `out` | `?: (line: string) => void` | — | `src/skill-cli.ts:16` |

### `src/skill-files.SkillFileBytes` — type — `src/skill-files.ts:15-19`

| field | type | default | at | note |
|---|---|---|---|---|
| `path` | `string` | — | `src/skill-files.ts:17` | Path inside the skill folder, with `/`. |
| `bytes` | `Buffer → Buffer (@types/node)` | — | `src/skill-files.ts:18` |  |

### `src/skill-source.SkillProblem` — zod-object — `src/skill-source.ts:48-53`

*aliases* `SkillProblem` `src/skill-source.ts:54`

| field | type | default | at |
|---|---|---|---|
| `file` | `z.string()` | — | `src/skill-source.ts:49` |
| `line` | `z.number().int().positive()` | — | `src/skill-source.ts:50` |
| `rule` | `SkillRule → src/skill-source.SkillRule` | — | `src/skill-source.ts:51` |
| `message` | `z.string()` | — | `src/skill-source.ts:52` |

### `src/skill-source.SkillLock` — zod-object — `src/skill-source.ts:57-60`

What a person or agent last re-read the prose against: each mentioned verb's contract, and its fingerprint.

*aliases* `SkillLock` `src/skill-source.ts:61`

| field | type | default | at |
|---|---|---|---|
| `schema` | `z.literal('skill-lock/1')` | — | `src/skill-source.ts:58` |
| `verbs` | `z.record(z.string(), z.object({ fingerprint: z.string(), contract: z.unknown() }))` | — | `src/skill-source.ts:59` |

### `src/skill-source.SkillConfig` — zod-object — `src/skill-source.ts:64-76`

`skill/skill.config.json`. Paths are relative to the app's repository root.

*aliases* `SkillConfig` `src/skill-source.ts:77`

| field | type | default | at | note |
|---|---|---|---|---|
| `app` | `z.string().regex(/^[a-z][a-z0-9-]*$/)` | — | `src/skill-source.ts:65` |  |
| `manifest` | `z.string()` | — | `src/skill-source.ts:66` |  |
| `toolsOut` | `z.string()` | — | `src/skill-source.ts:67` |  |
| `provenShapes` | `z.string().optional()` | — | `src/skill-source.ts:69` | A JSON list of verbs whose result shape a test proved. |
| `notVerbs` | `z.array(z.string()).default([])` | `[]` | `src/skill-source.ts:71` | Backticked `family.name` words that are not verbs, such as `settings.json`. |
| `foreignVerbs` | `z.record(z.string(), z.array(z.string())).default({})` | `{}` | `src/skill-source.ts:73` | Other apps' verbs written without their app prefix. Prefer `flitools:audio.clean` in the prose. |
| `allowRoutes` | `z.array(z.string()).default([])` | `[]` | `src/skill-source.ts:75` | Web routes the prose may name although the manifest cannot vouch for them. |

### `src/skill-source.SkillOptions` — type — `src/skill-source.ts:79-90`

| field | type | default | at | note |
|---|---|---|---|---|
| `app` | `string` | — | `src/skill-source.ts:80` |  |
| `manifest` | `OpenRpcDocument → src/openrpc.OpenRpcDocument` | — | `src/skill-source.ts:81` |  |
| `dir` | `string` | — | `src/skill-source.ts:83` | The skill folder. |
| `notVerbs` | `?: string[]` | — | `src/skill-source.ts:84` |  |
| `foreignVerbs` | `?: Record<string, string[]>` | — | `src/skill-source.ts:85` |  |
| `allowRoutes` | `?: string[]` | — | `src/skill-source.ts:86` |  |
| `toolsFile` | `?: string` | — | `src/skill-source.ts:88` | Where the generated tool list goes; absent = no tool list is built or checked. |
| `provenShapes` | `?: string[]` | — | `src/skill-source.ts:89` |  |

### `src/skill-source.Line` — type — `src/skill-source.ts:298`

| field | type | default | at |
|---|---|---|---|
| `file` | `string` | — | `src/skill-source.ts:298` |
| `line` | `number` | — | `src/skill-source.ts:298` |
| `text` | `string` | — | `src/skill-source.ts:298` |

### `src/skill-source.Example` — type — `src/skill-source.ts:299`

| field | type | default | at |
|---|---|---|---|
| `file` | `string` | — | `src/skill-source.ts:299` |
| `line` | `number` | — | `src/skill-source.ts:299` |
| `lines` | `string[]` | — | `src/skill-source.ts:299` |

### `src/skill-source.Prose` — type — `src/skill-source.ts:300`

| field | type | default | at |
|---|---|---|---|
| `lines` | `Line[] → src/skill-source.Line` | — | `src/skill-source.ts:300` |
| `spans` | `Line[] → src/skill-source.Line` | — | `src/skill-source.ts:300` |
| `examples` | `Example[] → src/skill-source.Example` | — | `src/skill-source.ts:300` |

### `src/skill-source.Mention` — type — `src/skill-source.ts:346`

| field | type | default | at |
|---|---|---|---|
| `file` | `string` | — | `src/skill-source.ts:346` |
| `line` | `number` | — | `src/skill-source.ts:346` |

### `src/skill-source.Reading` — type — `src/skill-source.ts:347`

| field | type | default | at |
|---|---|---|---|
| `problems` | `SkillProblem[] → src/skill-source.SkillProblem` | — | `src/skill-source.ts:347` |
| `mentions` | `Map<string, Mention> → src/skill-source.Mention` | — | `src/skill-source.ts:347` |

### `src/skill-source.StaleStamp` — zod-object — `src/skill-source.ts:466-473`

A verb the prose mentions whose contract is not the one the prose was last read against.

*aliases* `StaleStamp` `src/skill-source.ts:474`

| field | type | default | at | note |
|---|---|---|---|---|
| `verb` | `z.string()` | — | `src/skill-source.ts:467` |  |
| `file` | `z.string()` | — | `src/skill-source.ts:468` |  |
| `line` | `z.number().int()` | — | `src/skill-source.ts:469` |  |
| `old` | `z.string().nullable()` | — | `src/skill-source.ts:471` | The contract as last stamped; null when the verb was never stamped. |
| `new` | `z.string()` | — | `src/skill-source.ts:472` |  |

### `src/skill-source.ProvenShapes[]` — zod-scalar — `src/skill-source.ts:639`

`z.array(z.string())`

### `src/stamp.Stamp` — zod-object — `src/stamp.ts:9-12`

Who changed a record, and when (David 2026-09-24: "keep a time updated and a who agent versus human"). `by` is the

*aliases* `Stamp` `src/stamp.ts:13`

| field | type | default | at |
|---|---|---|---|
| `at` | `z.iso.datetime({ offset: true })` | — | `src/stamp.ts:10` |
| `by` | `PrincipalName → src/capability.PrincipalName` | — | `src/stamp.ts:11` |

### `src/tell.Name` — zod-scalar — `src/tell.ts:22`

Point and tell: a person marks a moment in an app, says what's wrong and sends it to a conversation they choose.

`z.string().trim().min(1)`

### `src/tell.TellOpen` — zod-object — `src/tell.ts:25-29`

What's open in the app: `{ kind: 'document', id: 'chapter-2.md' }`.

*aliases* `TellOpen` `src/tell.ts:30`

| field | type | default | at |
|---|---|---|---|
| `kind` | `Name → src/tell.Name` | — | `src/tell.ts:26` |
| `id` | `Name → src/tell.Name` | — | `src/tell.ts:27` |
| `label` | `Name.optional() → src/tell.Name` | — | `src/tell.ts:28` |

### `src/tell.TellPosition` — zod-object — `src/tell.ts:33-37`

Where the moment sits on the thing being reviewed: `{ unit: 'line', value: 42 }`.

*aliases* `TellPosition` `src/tell.ts:38`

| field | type | default | at |
|---|---|---|---|
| `unit` | `Name → src/tell.Name` | — | `src/tell.ts:34` |
| `value` | `z.number()` | — | `src/tell.ts:35` |
| `label` | `Name.optional() → src/tell.Name` | — | `src/tell.ts:36` |

### `src/tell.TellMoment` — zod-object — `src/tell.ts:40-50`

*aliases* `TellMoment` `src/tell.ts:51`

| field | type | default | at | note |
|---|---|---|---|---|
| `capturedAt` | `z.iso.datetime({ offset: true })` | — | `src/tell.ts:42` | The instant of the person's action, not of finishing typing. |
| `origin` | `Name → src/tell.Name` | — | `src/tell.ts:44` | How it was marked: `key` or `pointer` today. Open, so a later way of marking fits. |
| `position` | `TellPosition → src/tell.TellPosition` | — | `src/tell.ts:45` |  |
| `pointedAt` | `z.looseObject({ entityType: Name, entityId: Name, label: z.string().optional() }).optional() → src/tell.Name` | — | `src/tell.ts:47` | The thing pointed at, when the person pointed at one. |

### `src/tell.TellMoment.pointedAt` — zod-object — `src/tell.ts:47`

| field | type | default | at |
|---|---|---|---|
| `entityType` | `Name → src/tell.Name` | — | `src/tell.ts:48` |
| `entityId` | `Name → src/tell.Name` | — | `src/tell.ts:48` |
| `label` | `z.string().optional()` | — | `src/tell.ts:48` |

### `src/tell.TellSaid` — zod-object — `src/tell.ts:54-57`

The person's words. Optional so a voice-only moment can be added later; a text box always fills it.

*aliases* `TellSaid` `src/tell.ts:58`

| field | type | default | at |
|---|---|---|---|
| `text` | `z.string().min(1).optional()` | — | `src/tell.ts:55` |
| `channel` | `NoteChannel → src/note-record.NoteChannel` | — | `src/tell.ts:56` |

### `src/tell.TellTo` — zod-object — `src/tell.ts:61-65`

Where it went. For a conversation: `kind: 'conversation'`, `id` the session id, `label` the name a person reads.

*aliases* `TellTo` `src/tell.ts:66`

| field | type | default | at |
|---|---|---|---|
| `kind` | `Name → src/tell.Name` | — | `src/tell.ts:62` |
| `id` | `Name → src/tell.Name` | — | `src/tell.ts:63` |
| `label` | `Name.optional() → src/tell.Name` | — | `src/tell.ts:64` |

### `src/tell.TellMessage` — zod-object — `src/tell.ts:68-90`

*aliases* `TellMessage` `src/tell.ts:91`

| field | type | default | at | note |
|---|---|---|---|---|
| `v` | `z.literal(1)` | — | `src/tell.ts:70` |  |
| `app` | `Name → src/tell.Name` | — | `src/tell.ts:71` |  |
| `open` | `TellOpen → src/tell.TellOpen` | — | `src/tell.ts:72` |  |
| `moment` | `TellMoment → src/tell.TellMoment` | — | `src/tell.ts:73` |  |
| `said` | `TellSaid → src/tell.TellSaid` | — | `src/tell.ts:74` |  |
| `from` | `PrincipalName → src/capability.PrincipalName` | — | `src/tell.ts:75` |  |
| `to` | `TellTo.nullable() → src/tell.TellTo` | — | `src/tell.ts:77` | Null when it was only kept. |
| `detail` | `z.record(z.string(), z.unknown())` | — | `src/tell.ts:79` | The app-owned block: exactly one key, equal to `app`. |

### `src/tell.TellDelivery` — zod-object — `src/tell.ts:103-109`

*aliases* `TellDelivery` `src/tell.ts:110`

| field | type | default | at | note |
|---|---|---|---|---|
| `outcome` | `TellOutcome → src/tell.TellOutcome` | — | `src/tell.ts:104` |  |
| `conversation` | `Name → src/tell.Name` | — | `src/tell.ts:105` |  |
| `at` | `z.iso.datetime({ offset: true })` | — | `src/tell.ts:106` |  |
| `error` | `z.string().optional()` | — | `src/tell.ts:108` | Why, on a refusal. |

### `src/tell.TellNoteOptions` — interface — `src/tell.ts:112-118`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `?: 'note' \| 'ask'` | — | `src/tell.ts:114` | `note` by default. |
| `where` | `?: NoteWhere → src/note-record.NoteWhere` | — | `src/tell.ts:115` |  |
| `standIn` | `?: string` | — | `src/tell.ts:117` | What goes in `note.text` when the message has no words of its own (a voice-only moment). |

### `src/tell.TellLineOptions` — interface — `src/tell.ts:164-171`

| field | type | default | at | note |
|---|---|---|---|---|
| `noteId` | `string` | — | `src/tell.ts:166` | The saved note, always named, so a reader can get the whole record however much was dropped here. |
| `notesFile` | `string` | — | `src/tell.ts:167` |  |
| `maxChars` | `?: number` | — | `src/tell.ts:168` |  |
| `dropOrder` | `?: readonly string[]` | — | `src/tell.ts:170` | `detail.<app>` keys to drop, first to go first, when the line is over the limit. |

### `src/testing.EventRecorder` — type — `src/testing.ts:24-28`

| field | type | default | at | note |
|---|---|---|---|---|
| `publish` | `(event: ToolEvent) => void → src/event-schema.ToolEvent` | — | `src/testing.ts:26` | Give this to the app's observer as `publish`. |
| `events` | `ToolEvent[] → src/event-schema.ToolEvent` | — | `src/testing.ts:27` |  |

### `src/testing.KitOptions` — interface — `src/testing.ts:38-48`

| field | type | default | at | note |
|---|---|---|---|---|
| `manifest` | `ObserverManifest → src/manifest-index.ObserverManifest` | — | `src/testing.ts:39` |  |
| `recorder` | `EventRecorder → src/testing.EventRecorder` | — | `src/testing.ts:40` |  |
| `callThroughSeam` | `SeamCall → src/testing.SeamCall` | — | `src/testing.ts:41` |  |
| `principal` | `?: string` | — | `src/testing.ts:43` | The caller the app refuses. Default `probe!`. |
| `acceptedPrincipal` | `?: string` | — | `src/testing.ts:45` | A caller the app accepts. Default `human:ui`. |
| `timeoutMs` | `?: number` | — | `src/testing.ts:47` | How long to wait for one call before moving on (its event must be there already). Default 2 s. |

### `src/testing.KitReport` — type — `src/testing.ts:50`

| field | type | default | at |
|---|---|---|---|
| `verbs` | `number` | — | `src/testing.ts:50` |
| `events` | `number` | — | `src/testing.ts:50` |

### `src/testing.DoorOptions` — interface — `src/testing.ts:121-132`

| field | type | default | at | note |
|---|---|---|---|---|
| `recorder` | `EventRecorder → src/testing.EventRecorder` | — | `src/testing.ts:122` |  |
| `doors` | `Readonly<Record<string, (verb: string) => unknown>>` | — | `src/testing.ts:127` | Each way into the app (RPC, REST, CLI, window), as one real call of `verb` through it, in this process so the |
| `verb` | `string` | — | `src/testing.ts:129` | A harmless verb that every door can call. |
| `timeoutMs` | `?: number` | — | `src/testing.ts:131` | How long to wait for one call before moving on. Default 2 s. |

### `src/testing.DoorReport` — type — `src/testing.ts:134`

| field | type | default | at |
|---|---|---|---|
| `doors` | `number` | — | `src/testing.ts:134` |
| `events` | `number` | — | `src/testing.ts:134` |

### `src/testing.FailureOptions` — interface — `src/testing.ts:156-169`

| field | type | default | at | note |
|---|---|---|---|---|
| `manifest` | `ObserverManifest → src/manifest-index.ObserverManifest` | — | `src/testing.ts:157` |  |
| `recorder` | `EventRecorder → src/testing.EventRecorder` | — | `src/testing.ts:158` |  |
| `callThroughSeam` | `SeamCall → src/testing.SeamCall` | — | `src/testing.ts:160` | The app's seam, with the handler of `verb` stubbed to throw. |
| `verb` | `string` | — | `src/testing.ts:162` | A read: declared `read-only`, not a task. |
| `input` | `?: Record<string, unknown>` | — | `src/testing.ts:164` | Input the seam accepts, so that the call gets as far as the handler. Default `{}`. |
| `acceptedPrincipal` | `?: string` | — | `src/testing.ts:166` | A caller the app accepts. Default `human:ui`. |
| `timeoutMs` | `?: number` | — | `src/testing.ts:168` | How long to wait for the call before moving on. Default 2 s. |

### `src/testing.TroubledService` — type — `src/testing.ts:277`

| field | type | default | at |
|---|---|---|---|
| `url` | `string` | — | `src/testing.ts:277` |
| `close` | `(): Promise<void>` | — | `src/testing.ts:277` |

### `src/testing.TroubleOptions` — interface — `src/testing.ts:296-306`

| field | type | default | at | note |
|---|---|---|---|---|
| `build` | `(publish: (event: ToolEvent) => void) => SeamCall \| Promise<SeamCall> → src/event-schema.ToolEvent, src/testing.SeamCall` | — | `src/testing.ts:298` | Build the app's seam with this publisher, as the app wires it. |
| `verb` | `string` | — | `src/testing.ts:300` | A harmless verb to call. |
| `input` | `?: Record<string, unknown>` | — | `src/testing.ts:301` |  |
| `principal` | `?: string` | — | `src/testing.ts:302` |  |
| `calls` | `?: number` | — | `src/testing.ts:303` |  |
| `slackMs` | `?: number` | — | `src/testing.ts:305` | How much longer the whole run may take than with publishing doing nothing. Default 500 ms. |

### `src/testing.McpDriveOptions` — interface — `src/testing.ts:362-370`

| field | type | default | at | note |
|---|---|---|---|---|
| `server` | `McpServer → src/mcp-server.McpServer` | — | `src/testing.ts:364` | The app's adapter, pointed at its real door in this process, so the recorder sees the calls. |
| `readVerb` | `string` | — | `src/testing.ts:366` | A read verb that takes no input. |
| `humanOnlyCall` | `{ tool: string; input: Record<string, unknown> }` | — | `src/testing.ts:368` | A call only a person may make. |
| `recorder` | `EventRecorder → src/testing.EventRecorder` | — | `src/testing.ts:369` |  |

### `src/testing.McpDriveOptions.humanOnlyCall` — type — `src/testing.ts:368`

| field | type | default | at |
|---|---|---|---|
| `tool` | `string` | — | `src/testing.ts:368` |
| `input` | `Record<string, unknown>` | — | `src/testing.ts:368` |

### `src/testing.McpReply` — type — `src/testing.ts:372-379`

| field | type | default | at |
|---|---|---|---|
| `result` | `?: { tools?: { name: string }[]; content?: { text: string }[]; isError?: boolean; }` | — | `src/testing.ts:373` |
| `error` | `?: { message: string }` | — | `src/testing.ts:378` |

### `src/testing.McpReply.result` — type — `src/testing.ts:373-377`

| field | type | default | at |
|---|---|---|---|
| `tools` | `?: { name: string }[]` | — | `src/testing.ts:374` |
| `content` | `?: { text: string }[]` | — | `src/testing.ts:375` |
| `isError` | `?: boolean` | — | `src/testing.ts:376` |

### `src/testing.McpReply.error` — type — `src/testing.ts:378`

| field | type | default | at |
|---|---|---|---|
| `message` | `string` | — | `src/testing.ts:378` |

### `src/transport.ShuttleState` — zod-object — `src/transport.ts:15-18`

Playing or not, and the signed rate: +1 forward at 1×, −2 backward at 2×.

*aliases* `ShuttleState` `src/transport.ts:19`

| field | type | default | at |
|---|---|---|---|
| `playing` | `z.boolean()` | — | `src/transport.ts:16` |
| `rate` | `z.number()` | — | `src/transport.ts:17` |

### `src/transport.SpeedWindow` — type — `src/transport.ts:78-91`

Where the speed control's window sits on a ladder (v0.32.0).

| field | type | default | at | note |
|---|---|---|---|---|
| `rates` | `number[]` | — | `src/transport.ts:80` | The rungs on show: `visible` consecutive rungs, the window pinned (not shrunk) at either end of the ladder. |
| `start` | `number` | — | `src/transport.ts:82` | Index in `ladder` of the first rung shown. |
| `index` | `number` | — | `src/transport.ts:84` | Index in `ladder` of the rung nearest the current rate. |
| `exact` | `boolean` | — | `src/transport.ts:86` | True when the current rate is exactly that rung; false for an off-ladder rate (no rung is lit). |
| `canBack` | `boolean` | — | `src/transport.ts:88` | False at the first rung: the slower chevron greys out. |
| `canForward` | `boolean` | — | `src/transport.ts:90` | False at the last rung: the faster chevron greys out. |

### `src/ui/SpeedControl.SpeedControlProps` — type — `src/ui/SpeedControl.tsx:12-29`

The shared speed control (v0.32.0): `[‹] [0.75x] [1x] [1.5x] [›]`. Three rungs of the ladder are visible, centred on

| field | type | default | at | note |
|---|---|---|---|---|
| `value` | `number` | — | `src/ui/SpeedControl.tsx:14` | The current playback rate. |
| `onChange` | `(rate: number) => void` | — | `src/ui/SpeedControl.tsx:16` | The user picked a rung or a chevron. |
| `visible` | `?: number` | — | `src/ui/SpeedControl.tsx:18` | Rungs on show (default 3). |
| `ladder` | `?: readonly number[]` | — | `src/ui/SpeedControl.tsx:20` | The ladder (default `FORWARD_SPEEDS`). |
| `disabled` | `?: boolean` | — | `src/ui/SpeedControl.tsx:22` | No media loaded: everything greys out. |
| `triage` | `?: boolean` | — | `src/ui/SpeedControl.tsx:24` | Footage triage: K keeps there, so the tooltip drops "K 1x". |
| `trailing` | `?: ReactElement \| null → ReactElement (react)` | — | `src/ui/SpeedControl.tsx:26` | Extra content after the right chevron (FliCut's reverse badge). |
| `className` | `?: string` | — | `src/ui/SpeedControl.tsx:27` |  |
| `data-testid` | `?: string` | — | `src/ui/SpeedControl.tsx:28` |  |

### `src/ui/remembered-speed.RememberedSpeedOptions` — type — `src/ui/remembered-speed.ts:6-11`

| field | type | default | at | note |
|---|---|---|---|---|
| `migrateFrom` | `?: string[]` | — | `src/ui/remembered-speed.ts:8` | Old keys read once: the first one holding a number is copied to the new key, then every old key is removed. |
| `storage` | `?: SpeedStorage \| null → src/ui/remembered-speed.SpeedStorage` | — | `src/ui/remembered-speed.ts:10` | Defaults to `globalThis.localStorage`; blocked or absent storage just means "no memory". |

### `src/ui/remembered-speed.RememberedSpeed` — type — `src/ui/remembered-speed.ts:13`

| field | type | default | at |
|---|---|---|---|
| `get` | `(): number` | — | `src/ui/remembered-speed.ts:13` |
| `set` | `(rate: number): void` | — | `src/ui/remembered-speed.ts:13` |

### `src/usage.UsageFile` — zod-object — `src/usage.ts:22-27`

*aliases* `UsageFile` `src/usage.ts:28`

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `z.literal(USAGE_SCHEMA) → src/usage.USAGE_SCHEMA` | — | `src/usage.ts:23` |  |
| `since` | `z.string()` | — | `src/usage.ts:25` | When this file's counting began (the first run that wrote it). |
| `verbs` | `z.record(z.string(), UsageRecord) → src/describe.UsageRecord` | — | `src/usage.ts:26` |  |

### `src/usage.UsageTelemetryOptions` — interface — `src/usage.ts:35-43`

| field | type | default | at | note |
|---|---|---|---|---|
| `file` | `?: string` | — | `src/usage.ts:37` | The file; none → counts live in memory only (tests, the CLI). |
| `flushMs` | `?: number` | — | `src/usage.ts:39` | Least time between two writes. Default 5 s. |
| `now` | `?: () => Date` | — | `src/usage.ts:40` |  |
| `onError` | `?: (error: unknown) => void` | — | `src/usage.ts:42` | Told when a write fails (the app logs it); never throws. |

### `src/video-file.Ext` — zod-scalar — `src/video-file.ts:23`

Video files and folders (ruling "B only", 👤 David 2026-09-22 — supersedes the 09-09 numbered shape):

`z.string().regex(/^[A-Za-z0-9]+$/, 'ext must be letters/digits, without the dot')`

### `src/video-file.VideoFile` — zod-discriminated-union on `kind` — `src/video-file.ts:39-46`

*aliases* `VideoFile` `src/video-file.ts:47`

| variant | shape | default | at |
|---|---|---|---|
| `cut` | `z.object({ name: KebabSlug, kind: z.literal('cut'), variant: z.null().default(null), ext: Ext }) → src/project-folder.KebabSlug, src/video-file.Ext` | — | `src/video-file.ts:40` |
| `audio` | `z.object({ name: KebabSlug, kind: z.literal('audio'), variant: KebabSlug, ext: Ext }) → src/project-folder.KebabSlug, src/video-file.Ext` | — | `src/video-file.ts:41` |
| `overlay` | `z.object({ name: KebabSlug, kind: z.literal('overlay'), variant: KebabSlug, ext: Ext }) → src/project-folder.KebabSlug, src/video-file.Ext` | — | `src/video-file.ts:42` |
| `part` | `z.object({ name: KebabSlug, kind: z.literal('part'), variant: VideoPart, ext: Ext }) → src/project-folder.KebabSlug, src/video-file.VideoPart, src/video-file.Ext` | — | `src/video-file.ts:43` |
| `edit` | `z.object({ name: KebabSlug, kind: z.literal('edit'), variant: z.null().default(null), ext: Ext }) → src/project-folder.KebabSlug, src/video-file.Ext` | — | `src/video-file.ts:44` |
| `cast` | `z.object({ name: KebabSlug, kind: z.literal('cast'), variant: z.null().default(null), ext: Ext }) → src/project-folder.KebabSlug, src/video-file.Ext` | — | `src/video-file.ts:45` |

### `src/video-file.VideoFile[kind=cut]` — zod-object — `src/video-file.ts:40`

| field | type | default | at |
|---|---|---|---|
| `name` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/video-file.ts:40` |
| `kind` | `z.literal('cut')` | — | `src/video-file.ts:40` |
| `variant` | `z.null().default(null)` | `null` | `src/video-file.ts:40` |
| `ext` | `Ext → src/video-file.Ext` | — | `src/video-file.ts:40` |

### `src/video-file.VideoFile[kind=audio]` — zod-object — `src/video-file.ts:41`

| field | type | default | at |
|---|---|---|---|
| `name` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/video-file.ts:41` |
| `kind` | `z.literal('audio')` | — | `src/video-file.ts:41` |
| `variant` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/video-file.ts:41` |
| `ext` | `Ext → src/video-file.Ext` | — | `src/video-file.ts:41` |

### `src/video-file.VideoFile[kind=overlay]` — zod-object — `src/video-file.ts:42`

| field | type | default | at |
|---|---|---|---|
| `name` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/video-file.ts:42` |
| `kind` | `z.literal('overlay')` | — | `src/video-file.ts:42` |
| `variant` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/video-file.ts:42` |
| `ext` | `Ext → src/video-file.Ext` | — | `src/video-file.ts:42` |

### `src/video-file.VideoFile[kind=part]` — zod-object — `src/video-file.ts:43`

| field | type | default | at |
|---|---|---|---|
| `name` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/video-file.ts:43` |
| `kind` | `z.literal('part')` | — | `src/video-file.ts:43` |
| `variant` | `VideoPart → src/video-file.VideoPart` | — | `src/video-file.ts:43` |
| `ext` | `Ext → src/video-file.Ext` | — | `src/video-file.ts:43` |

### `src/video-file.VideoFile[kind=edit]` — zod-object — `src/video-file.ts:44`

| field | type | default | at |
|---|---|---|---|
| `name` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/video-file.ts:44` |
| `kind` | `z.literal('edit')` | — | `src/video-file.ts:44` |
| `variant` | `z.null().default(null)` | `null` | `src/video-file.ts:44` |
| `ext` | `Ext → src/video-file.Ext` | — | `src/video-file.ts:44` |

### `src/video-file.VideoFile[kind=cast]` — zod-object — `src/video-file.ts:45`

| field | type | default | at |
|---|---|---|---|
| `name` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/video-file.ts:45` |
| `kind` | `z.literal('cast')` | — | `src/video-file.ts:45` |
| `variant` | `z.null().default(null)` | `null` | `src/video-file.ts:45` |
| `ext` | `Ext → src/video-file.Ext` | — | `src/video-file.ts:45` |

### `src/video-file.UnknownVideoFile` — zod-object — `src/video-file.ts:49-53`

*aliases* `UnknownVideoFile` `src/video-file.ts:54`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('unknown-kind')` | — | `src/video-file.ts:50` |
| `name` | `z.string()` | — | `src/video-file.ts:51` |
| `ext` | `z.string().nullable()` | — | `src/video-file.ts:52` |

### `src/video-file.LegacyVideoFile` — zod-object — `src/video-file.ts:61-67`

`<name>-final.<ext>`: a whole-video candidate written before R11. Its name says nothing about being the final.

*aliases* `LegacyVideoFile` `src/video-file.ts:68`

| field | type | default | at |
|---|---|---|---|
| `name` | `KebabSlug → src/project-folder.KebabSlug` | — | `src/video-file.ts:62` |
| `kind` | `z.literal('legacy')` | — | `src/video-file.ts:63` |
| `tag` | `RetiredVideoTag → src/video-file.RetiredVideoTag` | — | `src/video-file.ts:64` |
| `variant` | `z.null().default(null)` | `null` | `src/video-file.ts:65` |
| `ext` | `Ext → src/video-file.Ext` | — | `src/video-file.ts:66` |

### `src/video-file.ParsedVideoFile` — zod-union on `kind` — `src/video-file.ts:70`

*aliases* `ParsedVideoFile` `src/video-file.ts:71`

| variant | shape | default | at |
|---|---|---|---|
| `VideoFile` | `VideoFile → src/video-file.VideoFile` | — | `src/video-file.ts:70` |
| `LegacyVideoFile` | `LegacyVideoFile → src/video-file.LegacyVideoFile` | — | `src/video-file.ts:70` |
| `UnknownVideoFile` | `UnknownVideoFile → src/video-file.UnknownVideoFile` | — | `src/video-file.ts:70` |

### `src/video-file.VideoFolder` — zod-object — `src/video-file.ts:115-120`

*aliases* `VideoFolder` `src/video-file.ts:121`

| field | type | default | at |
|---|---|---|---|
| `name` | `KebabSlug.refine((name) => !LEGACY_FOLDERS.includes(name), 'a legacy layout name (first-edit, edits, …) is never a video') → src/project-folder.KebabSlug, src/classify.LEGACY_FOLDERS` | — | `src/video-file.ts:116` |

### `src/video-file.VideoFolderName` — zod-scalar — `src/video-file.ts:127-132`

The same rule as a string schema, for contexts that carry the folder name (`OpenContext.video`).

`z.string().regex(VIDEO_FOLDER_PATTERN, 'video must be a video folder name: a kebab-case name, e.g. flivideo-tour')`

### `src/whole-video.WholeVideoOwner` — zod-object — `src/whole-video.ts:24-28`

Who made a whole-video file in `videos/<video>/` (v0.26.0, ruling by flivideo-arch-rsch on David's delegation,

*aliases* `WholeVideoOwner` `src/whole-video.ts:29`

| field | type | default | at | note |
|---|---|---|---|---|
| `app` | `WholeVideoApp.nullable() → src/video-file.WholeVideoApp` | — | `src/whole-video.ts:25` |  |
| `source` | `z.string()` | — | `src/whole-video.ts:27` | Said to a person: `FliCut export`, `Overlay Pilot render`, `placed file`, `two candidates: fliedit, flicast`… |

### `src/window-state.WindowRect` — zod-object — `src/window-state.ts:17-22`

Window positions that survive a restart (David, 2026-09-22): every Fli app window reopens where he last put it —

*aliases* `WindowRect` `src/window-state.ts:23`

| field | type | default | at |
|---|---|---|---|
| `x` | `z.number()` | — | `src/window-state.ts:18` |
| `y` | `z.number()` | — | `src/window-state.ts:19` |
| `width` | `z.number()` | — | `src/window-state.ts:20` |
| `height` | `z.number()` | — | `src/window-state.ts:21` |

### `src/window-state.SavedWindow` — zod-object — `src/window-state.ts:25-29`

*extends* `WindowRect`

*aliases* `SavedWindow` `src/window-state.ts:30`

| field | type | default | at | note |
|---|---|---|---|---|
| `x` | `z.number()` | — | `src/window-state.ts:18` |  |
| `y` | `z.number()` | — | `src/window-state.ts:19` |  |
| `width` | `z.number()` | — | `src/window-state.ts:20` |  |
| `height` | `z.number()` | — | `src/window-state.ts:21` |  |
| `maximized` | `z.boolean().optional()` | — | `src/window-state.ts:26` |  |
| `displayId` | `z.number().optional()` | — | `src/window-state.ts:28` | Electron display id the window was on — informational; placement is decided by geometry. |

### `src/window-state.WindowStateFile` — zod-object — `src/window-state.ts:33-36`

The store: `{ schema: 1, windows: { "<app>/<role>": SavedWindow } }`.

*aliases* `WindowStateFile` `src/window-state.ts:37`

| field | type | default | at |
|---|---|---|---|
| `schema` | `z.literal(1)` | — | `src/window-state.ts:34` |
| `windows` | `z.record(z.string(), SavedWindow) → src/window-state.SavedWindow` | — | `src/window-state.ts:35` |

### `src/window-state.DisplayArea` — zod-object — `src/window-state.ts:40-45`

One display as the app sees it: Electron's `display.id`, `display.workArea` and whether it is the primary one.

*aliases* `DisplayArea` `src/window-state.ts:46`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.number()` | — | `src/window-state.ts:41` |  |
| `workArea` | `WindowRect → src/window-state.WindowRect` | — | `src/window-state.ts:43` | The display's work area (excludes the menu bar and Dock). |
| `primary` | `z.boolean().optional()` | — | `src/window-state.ts:44` |  |

### `src/window-state.PlaceOptions` — interface — `src/window-state.ts:48-58`

| field | type | default | at | note |
|---|---|---|---|---|
| `width` | `number` | — | `src/window-state.ts:49` |  |
| `height` | `number` | — | `src/window-state.ts:50` |  |
| `minWidth` | `?: number` | — | `src/window-state.ts:51` |  |
| `minHeight` | `?: number` | — | `src/window-state.ts:52` |  |
| `keepSize` | `?: boolean` | — | `src/window-state.ts:57` | `false`: restore the monitor and position but open at `width` × `height` (FliCast's uat harness — its layout |

### `src/window-state.TrackedWindow` — type — `src/window-state.ts:251-258`

The part of an Electron `BrowserWindow` that `trackWindow` needs. Methods, not data — so a structural type rather

| field | type | default | at |
|---|---|---|---|
| `on` | `(event: 'move' \| 'resize' \| 'close', listener: () => void): unknown` | — | `src/window-state.ts:252` |
| `isDestroyed` | `(): boolean` | — | `src/window-state.ts:253` |
| `isMinimized` | `(): boolean` | — | `src/window-state.ts:254` |
| `isFullScreen` | `(): boolean` | — | `src/window-state.ts:255` |
| `isMaximized` | `(): boolean` | — | `src/window-state.ts:256` |
| `getNormalBounds` | `(): WindowRect` | — | `src/window-state.ts:257` |

### `src/window-state.TrackOptions` — interface — `src/window-state.ts:260-266`

| field | type | default | at | note |
|---|---|---|---|---|
| `displayIdOf` | `?: (bounds: WindowRect) => number → src/window-state.WindowRect` | — | `src/window-state.ts:262` | `screen.getDisplayMatching(bounds).id`, to record which monitor it was on. |
| `file` | `?: string` | — | `src/window-state.ts:263` |  |
| `debounceMs` | `?: number` | — | `src/window-state.ts:265` | Wait this long after the last move/resize before saving; default 400 ms. |

### `src/words.Text` — zod-scalar — `src/words.ts:29`

`z.string().trim().min(1).max(200)`

### `src/words.WordName` — zod-object — `src/words.ts:32-36`

A name spelled exactly like this. `heardAs` are the ways the transcriber gets it wrong (proposed fixes).

*aliases* `WordName` `src/words.ts:37`

| field | type | default | at |
|---|---|---|---|
| `term` | `Text → src/words.Text` | — | `src/words.ts:33` |
| `heardAs` | `z.array(Text).optional() → src/words.Text` | — | `src/words.ts:34` |
| `changed` | `Stamp → src/stamp.Stamp` | — | `src/words.ts:35` |

### `src/words.WordRule` — zod-object — `src/words.ts:40`

A literal, whole-word, case-insensitive spelling rule: `find` in a transcript is proposed as `write`.

*aliases* `WordRule` `src/words.ts:41`

| field | type | default | at |
|---|---|---|---|
| `find` | `Text → src/words.Text` | — | `src/words.ts:40` |
| `write` | `Text → src/words.Text` | — | `src/words.ts:40` |
| `changed` | `Stamp → src/stamp.Stamp` | — | `src/words.ts:40` |

### `src/words.WordFiller` — zod-object — `src/words.ts:44-49`

A filler word for a language, or with `never: true` a word that is never proposed as a filler.

*aliases* `WordFiller` `src/words.ts:50`

| field | type | default | at |
|---|---|---|---|
| `word` | `Text → src/words.Text` | — | `src/words.ts:45` |
| `lang` | `z.string().min(2).max(10).default('en')` | `'en'` | `src/words.ts:46` |
| `never` | `z.boolean().optional()` | — | `src/words.ts:47` |
| `changed` | `Stamp → src/stamp.Stamp` | — | `src/words.ts:48` |

### `src/words.WordOff` — zod-object — `src/words.ts:56`

Turns off an entry inherited from a higher level (`text` is its term, `find`, or `lang:word`).

*aliases* `WordOff` `src/words.ts:57`

| field | type | default | at |
|---|---|---|---|
| `kind` | `WordKind → src/words.WordKind` | — | `src/words.ts:56` |
| `text` | `Text → src/words.Text` | — | `src/words.ts:56` |
| `changed` | `Stamp → src/stamp.Stamp` | — | `src/words.ts:56` |

### `src/words.WordsFile` — zod-object — `src/words.ts:59-65`

*aliases* `WordsFile` `src/words.ts:66`

| field | type | default | at |
|---|---|---|---|
| `schema` | `z.literal(1)` | — | `src/words.ts:60` |
| `names` | `z.array(WordName).default([]) → src/words.WordName` | `[]` | `src/words.ts:61` |
| `rules` | `z.array(WordRule).default([]) → src/words.WordRule` | `[]` | `src/words.ts:62` |
| `fillers` | `z.array(WordFiller).default([]) → src/words.WordFiller` | `[]` | `src/words.ts:63` |
| `off` | `z.array(WordOff).default([]) → src/words.WordOff` | `[]` | `src/words.ts:64` |

### `src/words.WordInput` — zod-discriminated-union on `kind` — `src/words.ts:72-91`

What a caller asks to add. The stamp is added by `addWord`.

*aliases* `WordInput` `src/words.ts:92`

| variant | shape | default | at |
|---|---|---|---|
| `name` | `z.object({ kind: z.literal('name'), term: Text, heardAs: z.array(Text).optional(), /** * "Remember" rather than "set": keep this level's ex… → src/words.Text` | — | `src/words.ts:74` |
| `rule` | `z.object({ kind: z.literal('rule'), find: Text, write: Text }) → src/words.Text` | — | `src/words.ts:83` |
| `filler` | `z.object({ kind: z.literal('filler'), word: Text, lang: z.string().min(2).max(10).optional(), never: z.boolean().optional() }) → src/words.Text` | — | `src/words.ts:85` |
| `off` | `z.object({ kind: z.literal('off'), of: WordKind, text: Text }) → src/words.WordKind, src/words.Text` | — | `src/words.ts:90` |

### `src/words.WordInput[kind=name]` — zod-object — `src/words.ts:73-82`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.literal('name')` | — | `src/words.ts:74` |  |
| `term` | `Text → src/words.Text` | — | `src/words.ts:75` |  |
| `heardAs` | `z.array(Text).optional() → src/words.Text` | — | `src/words.ts:76` |  |
| `merge` | `z.boolean().optional()` | — | `src/words.ts:81` | "Remember" rather than "set": keep this level's existing mishearings for the term (and its spelling), adding |

### `src/words.WordInput[kind=rule]` — zod-object — `src/words.ts:83`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('rule')` | — | `src/words.ts:83` |
| `find` | `Text → src/words.Text` | — | `src/words.ts:83` |
| `write` | `Text → src/words.Text` | — | `src/words.ts:83` |

### `src/words.WordInput[kind=filler]` — zod-object — `src/words.ts:84-89`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('filler')` | — | `src/words.ts:85` |
| `word` | `Text → src/words.Text` | — | `src/words.ts:86` |
| `lang` | `z.string().min(2).max(10).optional()` | — | `src/words.ts:87` |
| `never` | `z.boolean().optional()` | — | `src/words.ts:88` |

### `src/words.WordInput[kind=off]` — zod-object — `src/words.ts:90`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('off')` | — | `src/words.ts:90` |
| `of` | `WordKind → src/words.WordKind` | — | `src/words.ts:90` |
| `text` | `Text → src/words.Text` | — | `src/words.ts:90` |

### `src/words.WordRef` — zod-object — `src/words.ts:95`

Which entry to remove: its kind (or `off`) and its text, as `wordKey` reads it.

*aliases* `WordRef` `src/words.ts:96`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.enum(['name', 'rule', 'filler', 'off'])` | — | `src/words.ts:95` |
| `text` | `Text → src/words.Text` | — | `src/words.ts:95` |

### `src/words.MergedWords` — zod-object — `src/words.ts:99-105`

*aliases* `MergedWords` `src/words.ts:106`

| field | type | default | at | note |
|---|---|---|---|---|
| `names` | `z.array(WordName.extend(From)) → src/words.WordName, src/words.From` | — | `src/words.ts:100` |  |
| `rules` | `z.array(WordRule.extend(From)) → src/words.WordRule, src/words.From` | — | `src/words.ts:101` |  |
| `fillers` | `z.array(WordFiller.extend(From)) → src/words.WordFiller, src/words.From` | — | `src/words.ts:102` |  |
| `off` | `z.array(WordOff.extend(From)) → src/words.WordOff, src/words.From` | — | `src/words.ts:104` | The entries a level turned off, and which level did it. |

### `src/words.WordsRead` — zod-object — `src/words.ts:108-118`

*aliases* `WordsRead` `src/words.ts:119`

| field | type | default | at | note |
|---|---|---|---|---|
| `words` | `MergedWords → src/words.MergedWords` | — | `src/words.ts:109` |  |
| `levels` | `z.object({ global: WordsFile.nullable(), brand: WordsFile.nullable(), project: WordsFile.nullable() }) → src/words.WordsFile` | — | `src/words.ts:111` | Each level as found: its file, and `null` when that level has no file (or was not asked for). |
| `invalid` | `z.array(InvalidFile) → src/results.InvalidFile` | — | `src/words.ts:117` | Files that exist but could not be used. Their level counts as empty; never an error. |

### `src/words.WordsRead.levels` — zod-object — `src/words.ts:111`

| field | type | default | at |
|---|---|---|---|
| `global` | `WordsFile.nullable() → src/words.WordsFile` | — | `src/words.ts:112` |
| `brand` | `WordsFile.nullable() → src/words.WordsFile` | — | `src/words.ts:113` |
| `project` | `WordsFile.nullable() → src/words.WordsFile` | — | `src/words.ts:114` |

### `src/words.ReadWordsOptions` — interface — `src/words.ts:121-128`

| field | type | default | at | note |
|---|---|---|---|---|
| `globalFile` | `?: string` | — | `src/words.ts:123` | The global file (FliStudio: `~/.config/appydave/fli.words.json`). |
| `brandRoot` | `?: string` | — | `src/words.ts:125` | The brand folder, `v-<brand>/`. |
| `projectDir` | `?: string` | — | `src/words.ts:127` | The project folder. |

### `src/words.WriteWordsResult` — zod-discriminated-union on `kind` — `src/words.ts:287-295`

*aliases* `WriteWordsResult` `src/words.ts:296`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `z.object({ kind: z.literal('written'), path: z.string() })` | — | `src/words.ts:288` |
| `refused` | `z.object({ kind: z.literal('refused'), reason: z.enum(['invalid-input', 'io-error']), path: z.string(), message: z.string() })` | — | `src/words.ts:290` |

### `src/words.WriteWordsResult[kind=written]` — zod-object — `src/words.ts:288`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('written')` | — | `src/words.ts:288` |
| `path` | `z.string()` | — | `src/words.ts:288` |

### `src/words.WriteWordsResult[kind=refused]` — zod-object — `src/words.ts:289-294`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/words.ts:290` |
| `reason` | `z.enum(['invalid-input', 'io-error'])` | — | `src/words.ts:291` |
| `path` | `z.string()` | — | `src/words.ts:292` |
| `message` | `z.string()` | — | `src/words.ts:293` |

### `src/words.ChangeWordsResult` — zod-discriminated-union on `kind` — `src/words.ts:320-332`

*aliases* `ChangeWordsResult` `src/words.ts:333`

| variant | shape | default | at |
|---|---|---|---|
| `written` | `z.object({ kind: z.literal('written'), path: z.string(), words: WordsFile }) → src/words.WordsFile` | — | `src/words.ts:321` |
| `refused` | `z.object({ kind: z.literal('refused'), /** * `unusable-file`: the file exists but is not a usable word list — never overwritten, fix it by …` | — | `src/words.ts:323` |

### `src/words.ChangeWordsResult[kind=written]` — zod-object — `src/words.ts:321`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('written')` | — | `src/words.ts:321` |
| `path` | `z.string()` | — | `src/words.ts:321` |
| `words` | `WordsFile → src/words.WordsFile` | — | `src/words.ts:321` |

### `src/words.ChangeWordsResult[kind=refused]` — zod-object — `src/words.ts:322-331`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `z.literal('refused')` | — | `src/words.ts:323` |  |
| `reason` | `z.enum(['invalid-input', 'io-error', 'unusable-file', 'not-found', 'busy'])` | — | `src/words.ts:328` | `unusable-file`: the file exists but is not a usable word list — never overwritten, fix it by hand. |
| `path` | `z.string()` | — | `src/words.ts:329` |  |
| `message` | `z.string()` | — | `src/words.ts:330` |  |

### `src/words.ChangeWordsOptions` — interface — `src/words.ts:335-342`

| field | type | default | at | note |
|---|---|---|---|---|
| `createDir` | `?: boolean` | — | `src/words.ts:337` | Create the file's folder first (the global level only; a brand or project folder is never created). |
| `waitMs` | `?: number` | — | `src/words.ts:339` | How long to wait for another writer's lock (default 3 s). |
| `staleMs` | `?: number` | — | `src/words.ts:341` | A lock older than this is a crashed writer's and is broken (default 10 s). |

### `src/youtube.YouTubeChannel` — zod-object — `src/youtube.ts:36-49`

*aliases* `YouTubeChannel` `src/youtube.ts:50`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.string().min(1)` | — | `src/youtube.ts:37` |  |
| `handle` | `z.string()` | — | `src/youtube.ts:38` |  |
| `title` | `z.string()` | — | `src/youtube.ts:39` |  |
| `description` | `z.string()` | — | `src/youtube.ts:40` |  |
| `publishedAt` | `z.string()` | — | `src/youtube.ts:41` |  |
| `uploadsPlaylistId` | `z.string().min(1)` | — | `src/youtube.ts:42` |  |
| `subscriberCount` | `z.number()` | — | `src/youtube.ts:43` |  |
| `viewCount` | `z.number()` | — | `src/youtube.ts:44` |  |
| `videoCount` | `z.number()` | — | `src/youtube.ts:45` |  |
| `fetchedAt` | `z.string()` | — | `src/youtube.ts:46` |  |
| `avatarUrl` | `z.string().optional()` | — | `src/youtube.ts:48` | The channel's picture (snippet.thumbnails, largest); absent in files written before v0.21.0. |

### `src/youtube.YouTubePlaylistItem` — zod-object — `src/youtube.ts:52-58`

*aliases* `YouTubePlaylistItem` `src/youtube.ts:59`

| field | type | default | at | note |
|---|---|---|---|---|
| `videoId` | `z.string().min(1)` | — | `src/youtube.ts:53` |  |
| `position` | `z.number().int()` | — | `src/youtube.ts:54` |  |
| `addedAt` | `z.string().optional()` | — | `src/youtube.ts:56` | When the video was added to the playlist (`snippet.publishedAt` of the playlist item). |
| `videoPublishedAt` | `z.string().optional()` | — | `src/youtube.ts:57` |  |

### `src/youtube.YouTubePlaylist` — zod-object — `src/youtube.ts:61-73`

*aliases* `YouTubePlaylist` `src/youtube.ts:74`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.string().min(1)` | — | `src/youtube.ts:62` |  |
| `title` | `z.string()` | — | `src/youtube.ts:63` |  |
| `description` | `z.string()` | — | `src/youtube.ts:64` |  |
| `itemCount` | `z.number().int()` | — | `src/youtube.ts:65` |  |
| `privacy` | `z.string()` | — | `src/youtube.ts:67` | `public` \| `unlisted` \| `private`, as YouTube reports it. |
| `publishedAt` | `z.string()` | — | `src/youtube.ts:68` |  |
| `thumbnailUrl` | `z.string()` | — | `src/youtube.ts:69` |  |
| `itemsEtag` | `z.string().optional()` | — | `src/youtube.ts:71` | The playlistItems listing's HTTP ETag, sent back as If-None-Match on the next sync. |
| `items` | `z.array(YouTubePlaylistItem) → src/youtube.YouTubePlaylistItem` | — | `src/youtube.ts:72` |  |

### `src/youtube.YouTubePlaylistsFile` — zod-object — `src/youtube.ts:76-79`

*aliases* `YouTubePlaylistsFile` `src/youtube.ts:80`

| field | type | default | at |
|---|---|---|---|
| `fetchedAt` | `z.string()` | — | `src/youtube.ts:77` |
| `playlists` | `z.array(YouTubePlaylist) → src/youtube.YouTubePlaylist` | — | `src/youtube.ts:78` |

### `src/youtube.YouTubeVideo` — zod-object — `src/youtube.ts:83-100`

A mirrored video. The fields before `privacy` are the retired yt-mirror's shape, so its files still read.

*aliases* `YouTubeVideo` `src/youtube.ts:101`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.string().min(1)` | — | `src/youtube.ts:84` |  |
| `title` | `z.string()` | — | `src/youtube.ts:85` |  |
| `description` | `z.string()` | — | `src/youtube.ts:86` |  |
| `publishedAt` | `z.string()` | — | `src/youtube.ts:87` |  |
| `channelId` | `z.string()` | — | `src/youtube.ts:88` |  |
| `tags` | `z.array(z.string()).default([])` | `[]` | `src/youtube.ts:89` |  |
| `categoryId` | `z.string().optional()` | — | `src/youtube.ts:90` |  |
| `duration` | `z.string()` | — | `src/youtube.ts:92` | ISO 8601 duration (`PT12M3S`). |
| `viewCount` | `z.number()` | — | `src/youtube.ts:93` |  |
| `likeCount` | `z.number()` | — | `src/youtube.ts:94` |  |
| `commentCount` | `z.number()` | — | `src/youtube.ts:95` |  |
| `thumbnailUrl` | `z.string()` | — | `src/youtube.ts:96` |  |
| `fetchedAt` | `z.string()` | — | `src/youtube.ts:97` |  |
| `privacy` | `z.string().optional()` | — | `src/youtube.ts:99` | `public` \| `unlisted` \| `private`; absent in files written before playlists were mirrored. |

### `src/youtube.YouTubeSyncCounts` — zod-object — `src/youtube.ts:103-108`

*aliases* `YouTubeSyncCounts` `src/youtube.ts:109`

| field | type | default | at |
|---|---|---|---|
| `videos` | `z.number().int()` | — | `src/youtube.ts:104` |
| `playlists` | `z.number().int()` | — | `src/youtube.ts:105` |
| `memberships` | `z.number().int()` | — | `src/youtube.ts:106` |
| `thumbnailsDownloaded` | `z.number().int()` | — | `src/youtube.ts:107` |

### `src/youtube.YouTubeSyncRecord` — zod-object — `src/youtube.ts:111-123`

*aliases* `YouTubeSyncRecord` `src/youtube.ts:124`

| field | type | default | at | note |
|---|---|---|---|---|
| `lastSyncAt` | `z.string()` | — | `src/youtube.ts:112` |  |
| `ok` | `z.boolean()` | — | `src/youtube.ts:113` |  |
| `durationMs` | `z.number().int()` | — | `src/youtube.ts:114` |  |
| `quotaUnits` | `z.number().int()` | — | `src/youtube.ts:116` | API calls made, each 1 unit. |
| `channelId` | `z.string().optional()` | — | `src/youtube.ts:117` |  |
| `counts` | `YouTubeSyncCounts → src/youtube.YouTubeSyncCounts` | — | `src/youtube.ts:118` |  |
| `warnings` | `z.array(z.string())` | — | `src/youtube.ts:119` |  |
| `error` | `z.string().optional()` | — | `src/youtube.ts:121` | Why the sync stopped, when `ok` is false. The mirror keeps what the last good sync wrote. |
| `by` | `Stamp.optional() → src/stamp.Stamp` | — | `src/youtube.ts:122` |  |

### `src/youtube.YouTubeVideoListing` — zod-object — `src/youtube.ts:160-170`

*aliases* `YouTubeVideoListing` `src/youtube.ts:171`

| field | type | default | at | note |
|---|---|---|---|---|
| `videos` | `z.array(YouTubeVideo.extend({ /** Absolute path of the thumbnail when one is mirrored. */ thumbnailPath: z.string().nullable(), hasTranscri… → src/youtube.YouTubeVideo` | — | `src/youtube.ts:161` |  |
| `issues` | `z.array(z.string())` | — | `src/youtube.ts:169` | Video folders whose metadata.json is missing or malformed, as `<id>: <message>`. |

### `src/youtube.YouTubeVideoListing.videos[]` — zod-object — `src/youtube.ts:161`

*extends* `YouTubeVideo`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `z.string().min(1)` | — | `src/youtube.ts:84` |  |
| `title` | `z.string()` | — | `src/youtube.ts:85` |  |
| `description` | `z.string()` | — | `src/youtube.ts:86` |  |
| `publishedAt` | `z.string()` | — | `src/youtube.ts:87` |  |
| `channelId` | `z.string()` | — | `src/youtube.ts:88` |  |
| `tags` | `z.array(z.string()).default([])` | `[]` | `src/youtube.ts:89` |  |
| `categoryId` | `z.string().optional()` | — | `src/youtube.ts:90` |  |
| `duration` | `z.string()` | — | `src/youtube.ts:92` | ISO 8601 duration (`PT12M3S`). |
| `viewCount` | `z.number()` | — | `src/youtube.ts:93` |  |
| `likeCount` | `z.number()` | — | `src/youtube.ts:94` |  |
| `commentCount` | `z.number()` | — | `src/youtube.ts:95` |  |
| `thumbnailUrl` | `z.string()` | — | `src/youtube.ts:96` |  |
| `fetchedAt` | `z.string()` | — | `src/youtube.ts:97` |  |
| `privacy` | `z.string().optional()` | — | `src/youtube.ts:99` | `public` \| `unlisted` \| `private`; absent in files written before playlists were mirrored. |
| `thumbnailPath` | `z.string().nullable()` | — | `src/youtube.ts:164` | Absolute path of the thumbnail when one is mirrored. |
| `hasTranscript` | `z.boolean()` | — | `src/youtube.ts:165` |  |

### `src/youtube.SyncYouTubeOptions` — interface — `src/youtube.ts:445-456`

| field | type | default | at | note |
|---|---|---|---|---|
| `mirrorRoot` | `string` | — | `src/youtube.ts:446` |  |
| `brandKey` | `string` | — | `src/youtube.ts:447` |  |
| `channel` | `{ id: string } \| { handle: string }` | — | `src/youtube.ts:449` | The channel's id from the brand registry (preferred), or its handle. |
| `apiKey` | `string` | — | `src/youtube.ts:450` |  |
| `fetch` | `?: YouTubeFetch → src/youtube.YouTubeFetch` | — | `src/youtube.ts:451` |  |
| `download` | `?: (url: string) => Promise<Response> → Response (@types/node)` | — | `src/youtube.ts:453` | Downloads thumbnails; defaults to `fetch`. |
| `now` | `?: () => Date` | — | `src/youtube.ts:454` |  |
| `by` | `?: Stamp → src/stamp.Stamp` | — | `src/youtube.ts:455` |  |

### `src/youtube.SyncYouTubeResult` — zod-union on `kind` — `src/youtube.ts:458-462`

*aliases* `SyncYouTubeResult` `src/youtube.ts:463`

| variant | shape | default | at |
|---|---|---|---|
| `synced` | `z.object({ kind: z.literal('synced'), record: YouTubeSyncRecord }) → src/youtube.YouTubeSyncRecord` | — | `src/youtube.ts:459` |
| `failed` | `z.object({ kind: z.literal('failed'), record: YouTubeSyncRecord }) → src/youtube.YouTubeSyncRecord` | — | `src/youtube.ts:460` |
| `busy` | `z.object({ kind: z.literal('busy'), message: z.string() })` | — | `src/youtube.ts:461` |

### `src/youtube.SyncYouTubeResult[kind=synced]` — zod-object — `src/youtube.ts:459`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('synced')` | — | `src/youtube.ts:459` |
| `record` | `YouTubeSyncRecord → src/youtube.YouTubeSyncRecord` | — | `src/youtube.ts:459` |

### `src/youtube.SyncYouTubeResult[kind=failed]` — zod-object — `src/youtube.ts:460`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('failed')` | — | `src/youtube.ts:460` |
| `record` | `YouTubeSyncRecord → src/youtube.YouTubeSyncRecord` | — | `src/youtube.ts:460` |

### `src/youtube.SyncYouTubeResult[kind=busy]` — zod-object — `src/youtube.ts:461`

| field | type | default | at |
|---|---|---|---|
| `kind` | `z.literal('busy')` | — | `src/youtube.ts:461` |
| `message` | `z.string()` | — | `src/youtube.ts:461` |

## Cannot be mirrored

These were looked at and could not be resolved to an authority. **Nothing is guessed for them.** Each is a real gap in this page.

| subject | why | looked at |
|---|---|---|
| schemas built by `OneLine(...)` (1 use) | built by calling `OneLine(...)`, which does not return a single zod expression this reader can follow | `OneLine('a note').optional() (src/gitignore-rules.ts:41)` |
| schemas built by `Refused(...)` (6 uses) | built by calling the schema factory `Refused(...)`; the factory's own shape is mirrored as `src/identity.Refused()`, but each parameterised result is not expanded here | `Refused('invalid-input') (src/identity.ts:67)`<br>`Refused('existing-invalid') (src/identity.ts:69)`<br>`Refused('io-error') (src/identity.ts:70)`<br>`Refused('invalid-input') (src/identity.ts:185)`<br>`Refused('existing-invalid') (src/identity.ts:187)`<br>`Refused('io-error') (src/identity.ts:188)` |
| schemas built by `guideDocWith(...)` (1 use) | built by calling the schema factory `guideDocWith(...)`; the factory's own shape is mirrored as `src/guide-doc.guideDocWith()`, but each parameterised result is not expanded here | `guideDocWith(GUIDE_DOC_TYPES) (src/guide-doc.ts:116)` |
| schemas built by `promisify(...)` (1 use) | built by calling `promisify(...)` imported from `node:util`; package helpers are not expanded - see that package's own mirror | `promisify(execFile) (src/gitignore.ts:17)` |
| schemas built by `readFileResult(...)` (8 uses) | built by calling the schema factory `readFileResult(...)`; the factory's own shape is mirrored as `src/results.readFileResult()`, but each parameterised result is not expanded here | `readFileResult(BrandSettings) (src/brand-settings.ts:107)`<br>`readFileResult(ProjectIdentity) (src/identity.ts:49)`<br>`readFileResult(ResourcesFile) (src/resources.ts:135)`<br>`readFileResult(SeriesFile) (src/series.ts:44)`<br>`readFileResult(WordsFile) (src/words.ts:68)`<br>`readFileResult(YouTubeChannel) (src/youtube.ts:126)`<br>`readFileResult(YouTubePlaylistsFile) (src/youtube.ts:128)`<br>`readFileResult(YouTubeSyncRecord) (src/youtube.ts:130)` |
| schemas built by `scanned(...)` (3 uses) | built by calling the schema factory `scanned(...)`; the factory's own shape is mirrored as `src/estate.scanned()`, but each parameterised result is not expanded here | `scanned(MemberProject) (src/estate.ts:70)`<br>`scanned(OtherFolder) (src/estate.ts:71)`<br>`scanned(ArchivedEntry) (src/estate.ts:72)` |
| schemas built by `validFile(...)` (1 use) | built by calling the schema factory `validFile(...)`; the factory's own shape is mirrored as `src/results.validFile()`, but each parameterised result is not expanded here | `validFile(value) (src/results.ts:20)` |
| src/event-schema.publishEventSchema | shape computed by `.omit(...)` - a transform of another schema, not expanded | `wireEventSchema.omit({ seq: true, receivedAt: true, sourceId: true }) (src/event-schema.ts:60)` |
| src/resources.GroupInput | shape computed by `.omit(...)` - a transform of another schema, not expanded | `ResourceGroup.omit({ changed: true }) (src/resources.ts:460)` |
| src/resources.KindInput | shape computed by `.omit(...)` - a transform of another schema, not expanded | `ResourceKind.omit({ changed: true }) (src/resources.ts:458)` |
| src/resources.RegistryLevel | a z.enum whose members are computed or imported - this reader could not reach a literal list | `z.enum(['core', ...WordLevel.options])` |

### Declared but not read

The census found these top-level declarations and the extractor did not mirror them. Nothing else about them is on this page.

| family | count | declarations |
|---|---|---|
| array constant | 16 | `src/brand-folders.BRAND_PACK_FILES` `src/brand-folders.ts:57`<br>`src/brand-folders.BRAND_SETTINGS_FOLDERS` `src/brand-folders.ts:30`<br>`src/colour/fallback.SDR709_ENCODE_ARGS` `src/colour/fallback.ts:238`<br>`src/colour/grade.BRADFORD` `src/colour/grade.ts:25`<br>`src/colour/lab.D65` `src/colour/lab.ts:19`<br>`src/gitignore-rules.GITIGNORE_BASE` `src/gitignore-rules.ts:55`<br>`src/guide-doc.GUIDE_DOC_TYPES` `src/guide-doc.ts:28`<br>`src/guide-doc.GUIDE_META_KEYS` `src/guide-doc.ts:60`<br>`src/identity.DEFAULT_LANGUAGES` `src/identity.ts:29`<br>`src/log-safe.USUAL_ID_PARAMS` `src/log-safe.ts:19`<br>`src/mcp-server.MCP_HANDSHAKE_VERSIONS` `src/mcp-server.ts:24`<br>`src/note-record.NOTE_REFUSALS` `src/note-record.ts:476`<br>`src/publish.PUBLISH_PIECES` `src/publish.ts:33`<br>`src/publish.READY_STATES` `src/publish.ts:68`<br>`src/publish.SUGGESTION_STATES` `src/publish.ts:70`<br>`src/transport.FORWARD_SPEEDS` `src/transport.ts:25` |
| object constant | 16 | `src/capability.onWordInput` `src/capability.ts:144`<br>`src/classify.LAYOUT_DIRS` `src/classify.ts:344`<br>`src/classify.SET_DIRS` `src/classify.ts:324`<br>`src/colour/grade.CLAMPS` `src/colour/grade.ts:32`<br>`src/colour/loop.STOP_RULE` `src/colour/loop.ts:17`<br>`src/colour/recipe.IDENTITY_GRADE` `src/colour/recipe.ts:23`<br>`src/colour/report.COLOUR_LIMITS` `src/colour/report.ts:14`<br>`src/failure-codes.FAILURE_CODE_RANGE` `src/failure-codes.ts:31`<br>`src/failure-codes.JSONRPC_CODES` `src/failure-codes.ts:22`<br>`src/guide-doc.GUIDE_TYPE_ALIASES` `src/guide-doc.ts:33`<br>`src/help.HELP_SCREENS` `src/help.ts:36`<br>`src/lifecycle.LIFECYCLE_CAPABILITIES` `src/lifecycle.ts:48`<br>`src/open-args.OPEN_ENV` `src/open-args.ts:47`<br>`src/renders.FOLDER_HEAVY` `src/renders.ts:47`<br>`src/resources.EMPTY_RESOURCES` `src/resources.ts:127`<br>`src/words.EMPTY_WORDS` `src/words.ts:151` |
| class | 10 | `src/failure-codes.CapabilityRefusal` `src/failure-codes.ts:175`<br>`src/groups.RuleError` `src/groups.ts:483`<br>`src/mcp-server.RpcError` `src/mcp-server.ts:72`<br>`src/mcp-server.Unparseable` `src/mcp-server.ts:68`<br>`src/publish.NoFinalVideo` `src/publish.ts:819`<br>`src/resources.ResourceNotFound` `src/resources.ts:381`<br>`src/results.FliCoreError` `src/results.ts:25`<br>`src/usage.UsageTelemetry` `src/usage.ts:45`<br>`src/youtube.YouTubeApiError` `src/youtube.ts:220`<br>`src/youtube.YouTubeReader` `src/youtube.ts:236` |
| const built by a call (helper or non-zod call) | 8 | `src/brand-folders.BRAND_PACK_USER_CONFIG` `src/brand-folders.ts:59`<br>`src/failure-codes.SUITE_FAILURE_CODES` `src/failure-codes.ts:34`<br>`src/failure-codes.SUITE_REFUSAL_DETAILS` `src/failure-codes.ts:168`<br>`src/gitignore-rules.GitignorePattern` `src/gitignore-rules.ts:32`<br>`src/groups.GROUP_CAPABILITIES` `src/groups.ts:536`<br>`src/publish.AUDIO_TREATMENTS` `src/publish.ts:187`<br>`src/resources.CORE_KINDS` `src/resources.ts:195`<br>`src/series.SERIES_CAPABILITIES` `src/series.ts:257` |
| utility-type alias (`Pick` / `Omit` / `Record` / generic instance) | 8 | `src/colour/report.ColourValues` `src/colour/report.ts:162`<br>`src/manifest-index.ManifestIndex` `src/manifest-index.ts:18`<br>`src/mcp-server.Params` `src/mcp-server.ts:82`<br>`src/notes.Refused` `src/notes.ts:55`<br>`src/serve.ServeHeaders` `src/serve.ts:18`<br>`src/skill-files.Frontmatter` `src/skill-files.ts:42`<br>`src/ui/remembered-speed.SpeedStorage` `src/ui/remembered-speed.ts:4`<br>`src/youtube.Thumbs` `src/youtube.ts:231` |
| generic type alias | 5 | `src/capability.ContractInput` `src/capability.ts:229`<br>`src/capability.HumanOnlyPolicy` `src/capability.ts:107`<br>`src/estate.Scanned` `src/estate.ts:29`<br>`src/results.ReadFileResult` `src/results.ts:22`<br>`src/results.ValidFile` `src/results.ts:16` |
| tuple / array type | 4 | `src/colour/lab.Matrix` `src/colour/lab.ts:12`<br>`src/colour/lab.Triple` `src/colour/lab.ts:11`<br>`src/colour/lab.Xy` `src/colour/lab.ts:14`<br>`src/colour/regions.FramePoint` `src/colour/regions.ts:22` |
| union of named or mixed types | 4 | `src/announce.AnnounceOwner` `src/announce.ts:13`<br>`src/gitignore-rules.BlockLocation` `src/gitignore-rules.ts:206`<br>`src/manifest-index.ObserverManifest` `src/manifest-index.ts:11`<br>`src/wire.WireHeaders` `src/wire.ts:18` |
| alias of another type (`X = Y`) | 2 | `src/colour/regions.Mask` `src/colour/regions.ts:33`<br>`src/event-schema.ToolEvent` `src/event-schema.ts:121` |
| alias of another value (`X = Y`) | 2 | `src/event-schema.ToolEvent` `src/event-schema.ts:120`<br>`src/guide-doc.GuideDocType` `src/guide-doc.ts:30` |
| derived type (`keyof typeof`, indexed access, `typeof`) | 2 | `src/failure-codes.SuiteFailureMode` `src/failure-codes.ts:49`<br>`src/mcp-tools.ManifestMethod` `src/mcp-tools.ts:49` |
| constant (other form) | 1 | `src/colour/regions.CLIP_LEVEL` `src/colour/regions.ts:127` |
| z.infer alias | 1 | `src/guide-doc.GuideDocType` `src/guide-doc.ts:31` |

## Findings — changes needed in the target application

These are refactors of the **application**, not of this mirror. Each one converts a derived section into a declared one.

1. `src/classify.ts:72` — REFACTOR (minor): `ASSEMBLY_FOLDERS` at src/classify.ts:72 names the set but does not type it. A z.enum or `as const` + `typeof ASSEMBLY_FOLDERS[number]` would make a wrong value a static error rather than a runtime miss.
2. `src/classify.ts:75-82` — REFACTOR (minor): `LEGACY_FOLDERS` at src/classify.ts:75 names the set but does not type it. A z.enum or `as const` + `typeof LEGACY_FOLDERS[number]` would make a wrong value a static error rather than a runtime miss.
3. `src/classify.ts:146-153` — REFACTOR (minor): `MOTION_MACHINERY` at src/classify.ts:146 names the set but does not type it. A z.enum or `as const` + `typeof MOTION_MACHINERY[number]` would make a wrong value a static error rather than a runtime miss.
4. `src/conversations.ts:94` — REFACTOR (minor): `AT_PROMPT_STATUSES` at src/conversations.ts:94 names the set but does not type it. A z.enum or `as const` + `typeof AT_PROMPT_STATUSES[number]` would make a wrong value a static error rather than a runtime miss.
5. `src/describe.ts:217` — REFACTOR: `type` is a closed set enforced only by control flow at src/describe.ts:217. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.
6. `src/fs-utils.ts:44` — REFACTOR (minor): `NO_HARD_LINKS` at src/fs-utils.ts:44 names the set but does not type it. A z.enum or `as const` + `typeof NO_HARD_LINKS[number]` would make a wrong value a static error rather than a runtime miss.
7. `src/mcp-server.ts:105-112` — REFACTOR (minor): `CACHEABLE` at src/mcp-server.ts:105 names the set but does not type it. A z.enum or `as const` + `typeof CACHEABLE[number]` would make a wrong value a static error rather than a runtime miss.
8. `src/mcp-server.ts:362` — REFACTOR: `method` is a closed set enforced only by control flow at src/mcp-server.ts:362. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.
9. `src/publish.ts:216` — REFACTOR (minor): `LIVE` at src/publish.ts:216 names the set but does not type it. A z.enum or `as const` + `typeof LIVE[number]` would make a wrong value a static error rather than a runtime miss.
10. `src/publisher.ts:63` — REFACTOR (minor): `LOOPBACK_HOSTS` at src/publisher.ts:63 names the set but does not type it. A z.enum or `as const` + `typeof LOOPBACK_HOSTS[number]` would make a wrong value a static error rather than a runtime miss.
11. `src/publisher.ts:100` — REFACTOR (minor): `NOT_THERE` at src/publisher.ts:100 names the set but does not type it. A z.enum or `as const` + `typeof NOT_THERE[number]` would make a wrong value a static error rather than a runtime miss.
12. `src/recipe-paths.ts:77` — REFACTOR (minor): `SKIP` at src/recipe-paths.ts:77 names the set but does not type it. A z.enum or `as const` + `typeof SKIP[number]` would make a wrong value a static error rather than a runtime miss.
13. `src/skill-files.ts:13` — REFACTOR (minor): `NOT_SERVED` at src/skill-files.ts:13 names the set but does not type it. A z.enum or `as const` + `typeof NOT_SERVED[number]` would make a wrong value a static error rather than a runtime miss.

---

Regenerate: `schema-mirror` skill → `extract_typescript.py` + `render_mirror.py`. Check for drift: `verify_mirror.py`.
