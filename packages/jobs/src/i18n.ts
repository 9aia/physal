/**
 * Jobs plugin copy, one typed catalog per locale. Plugins cannot
 * import the host's Paraglide output (arch lint); the host injects the
 * active locale (view props / loader data) and the views resolve their
 * strings here. A locale catalog must implement its messages
 * interface in full — a missing key is a type error, not an English
 * fallback at runtime.
 */

import { paramMessage } from "../../i18n/src/index.ts";

export const JOB_LOCALES = ["en", "pt-BR", "es"] as const;

/** DB namespace this catalog imports into (Phase 4). */
export const I18N_NAMESPACE = "jobs";

/** Locale→merged messages accessor the baseline importer discovers
 * (catalogs share the namespace; keys are disjoint). */
export const i18nMessagesFor = (locale: string): Record<string, unknown> => ({
  ...opsMessages(locale),
  ...queueMessages(locale),
});
export type JobLocale = (typeof JOB_LOCALES)[number];
export const BASE_LOCALE: JobLocale = "en";

export const isJobLocale = (locale: string): locale is JobLocale =>
  (JOB_LOCALES as readonly string[]).includes(locale);

/* -------------------- /platform/jobs console (ops signals) -------------- */

/** Copy for the ops-signal sections of the /platform/jobs console —
 * same catalog rules: every locale implements
 * the interface in full. Page-level title/description live on
 * {@link QueueMessages} (the console header counts job runs). */
export interface OpsMessages {
  readonly runtimeTitle: string;
  readonly unavailableTitle: string;
  readonly unavailableDescription: string;
  readonly queueTitle: string;
  readonly queueDescription: string;
  readonly queuePending: string;
  readonly queueProcessing: string;
  readonly queueDone: string;
  readonly queueFailed: string;
  readonly storageTitle: string;
  readonly storageDescription: string;
  readonly storageObjects: (n: number) => string;
  readonly storageTruncated: string;
  readonly webhooksTitle: string;
  readonly webhooksDescription: string;
  readonly webhooksUnavailable: string;
}

const opsEn: OpsMessages = {
  runtimeTitle: "Runtime",
  unavailableTitle: "Signal unavailable",
  unavailableDescription: "This signal cannot be read in the current environment.",
  queueTitle: "Transcription queue",
  queueDescription: "Pending and in-flight deliveries in the job queue.",
  queuePending: "Pending",
  queueProcessing: "Processing",
  queueDone: "Done",
  queueFailed: "Failed",
  storageTitle: "Audio storage",
  storageDescription: "Objects in the consultation audio bucket.",
  storageObjects: paramMessage("en", "{n, plural, =1{{n} object} other{{n} objects}}", ["n"]),
  storageTruncated: "Listing capped — counts are a lower bound.",
  webhooksTitle: "Bot webhooks",
  webhooksDescription: "Recent transcript deliveries from the meeting bot.",
  webhooksUnavailable:
    "Delivery logging is not instrumented yet — the bot webhook does not record deliveries, so there is nothing to show.",
};

const opsPtBR: OpsMessages = {
  runtimeTitle: "Runtime",
  unavailableTitle: "Sinal indisponível",
  unavailableDescription: "Este sinal não pode ser lido no ambiente atual.",
  queueTitle: "Fila de transcrição",
  queueDescription: "Entregas pendentes e em andamento na fila de tarefas.",
  queuePending: "Pendentes",
  queueProcessing: "Processando",
  queueDone: "Concluídas",
  queueFailed: "Falhas",
  storageTitle: "Armazenamento de áudio",
  storageDescription: "Objetos no bucket de áudio das consultas.",
  storageObjects: paramMessage("pt-BR", "{n, plural, =1{{n} objeto} other{{n} objetos}}", ["n"]),
  storageTruncated: "Listagem limitada — as contagens são um limite inferior.",
  webhooksTitle: "Webhooks do bot",
  webhooksDescription: "Entregas recentes de transcrição do bot de reunião.",
  webhooksUnavailable:
    "O registro de entregas ainda não está instrumentado — o webhook do bot não grava entregas, então não há nada para mostrar.",
};

const opsEs: OpsMessages = {
  runtimeTitle: "Runtime",
  unavailableTitle: "Señal no disponible",
  unavailableDescription: "Esta señal no se puede leer en el entorno actual.",
  queueTitle: "Cola de transcripción",
  queueDescription: "Entregas pendientes y en curso en la cola de tareas.",
  queuePending: "Pendientes",
  queueProcessing: "Procesando",
  queueDone: "Completadas",
  queueFailed: "Fallidas",
  storageTitle: "Almacenamiento de audio",
  storageDescription: "Objetos en el bucket de audio de las consultas.",
  storageObjects: paramMessage("es", "{n, plural, =1{{n} objeto} other{{n} objetos}}", ["n"]),
  storageTruncated: "Listado limitado — los recuentos son un límite inferior.",
  webhooksTitle: "Webhooks del bot",
  webhooksDescription: "Entregas recientes de transcripción del bot de reunión.",
  webhooksUnavailable:
    "El registro de entregas aún no está instrumentado — el webhook del bot no guarda entregas, así que no hay nada que mostrar.",
};

const OPS_CATALOGS: Record<JobLocale, OpsMessages> = { en: opsEn, "pt-BR": opsPtBR, es: opsEs };

/** Catalog for a locale tag; unknown tags get the base locale. */
export const opsMessages = (locale: string): OpsMessages =>
  OPS_CATALOGS[isJobLocale(locale) ? locale : BASE_LOCALE];

/* ---------------- /platform/jobs console (queue side) ------------------ */

/**
 * Queue-side copy for the /platform/jobs console — ported from the
 * retired plugins/queue catalog. Keys that would collide with
 * {@link OpsMessages} in the shared `jobs` namespace are renamed:
 * `unavailable*` → `signalUnavailable*`, run-status labels →
 * `runStatus*`, `noMatch` → `runsNoMatch`. `title`/`description`
 * double as the console page header (the description counts job runs).
 */
export interface QueueMessages {
  readonly title: string;
  readonly description: (n: number) => string;
  readonly queuesTitle: string;
  readonly queuesDescription: string;
  readonly qColQueue: string;
  readonly qColTransport: string;
  readonly qColConsumer: string;
  readonly qColPending: string;
  readonly qColProcessing: string;
  readonly qColDone: string;
  readonly qColFailed: string;
  readonly transportCloudflare: string;
  readonly transportRedis: string;
  readonly transportSqlite: string;
  readonly transportUnknown: string;
  readonly consumerInApp: string;
  readonly consumerJobsWorker: string;
  readonly consumerExternal: string;
  readonly consumerNone: string;
  readonly emptyQueuesTitle: string;
  readonly emptyQueuesDescription: string;
  readonly signalUnavailableTitle: string;
  readonly signalUnavailableDescription: string;
  readonly runsTitle: string;
  readonly runsDescription: string;
  readonly rColId: string;
  readonly rColKind: string;
  readonly rColStatus: string;
  readonly rColError: string;
  readonly rColCreated: string;
  readonly rColPayloadRef: string;
  readonly filterKind: string;
  readonly filterStatus: string;
  readonly kindAll: string;
  readonly statusAll: string;
  readonly runStatusQueued: string;
  readonly runStatusProcessing: string;
  readonly runStatusDone: string;
  readonly runStatusFailed: string;
  readonly emptyRunsTitle: string;
  readonly emptyRunsDescription: string;
  readonly runsNoMatch: string;
  readonly enqueueTitle: string;
  readonly enqueueDescription: string;
  readonly enqueueKind: string;
  readonly selectKind: string;
  readonly payloadLabel: string;
  readonly payloadPlaceholder: string;
  readonly payloadHint: string;
  readonly enqueueSubmit: string;
  readonly enqueueSuccess: string;
  readonly enqueueError: string;
  readonly payloadInvalid: string;
  readonly noKinds: string;
}

const queueEn: QueueMessages = {
  title: "Jobs",
  description: paramMessage(
    "en",
    "{n, plural, =1{{n} job run tracked.} other{{n} job runs tracked.}}",
    ["n"],
  ),
  queuesTitle: "Bound queues",
  queuesDescription: "Every queue transport this deployment binds, with best-effort depth.",
  qColQueue: "Queue",
  qColTransport: "Transport",
  qColConsumer: "Consumer",
  qColPending: "Pending",
  qColProcessing: "Processing",
  qColDone: "Done",
  qColFailed: "Failed",
  transportCloudflare: "Cloudflare Queue",
  transportRedis: "Redis",
  transportSqlite: "SQLite (dev)",
  transportUnknown: "Unknown",
  consumerInApp: "In-app worker",
  consumerJobsWorker: "Jobs worker",
  consumerExternal: "External",
  consumerNone: "None",
  emptyQueuesTitle: "No queues bound",
  emptyQueuesDescription: "This deployment has no queue transports configured.",
  signalUnavailableTitle: "Signal unavailable",
  signalUnavailableDescription: "This signal cannot be read in the current environment.",
  runsTitle: "Job runs",
  runsDescription: "Latest job_runs projection rows across all transports.",
  rColId: "Run",
  rColKind: "Kind",
  rColStatus: "Status",
  rColError: "Error",
  rColCreated: "Created",
  rColPayloadRef: "Payload ref",
  filterKind: "Filter by kind",
  filterStatus: "Filter by status",
  kindAll: "All kinds",
  statusAll: "All statuses",
  runStatusQueued: "Queued",
  runStatusProcessing: "Processing",
  runStatusDone: "Done",
  runStatusFailed: "Failed",
  emptyRunsTitle: "No job runs",
  emptyRunsDescription: "Enqueued jobs will appear here once the projection records them.",
  runsNoMatch: "No runs match the filters.",
  enqueueTitle: "Enqueue test job",
  enqueueDescription: "Send a job envelope through the bound Jobs port — lands in job_runs.",
  enqueueKind: "Job kind",
  selectKind: "Select a kind",
  payloadLabel: "Payload (JSON, optional)",
  payloadPlaceholder: '{"key": "value"}',
  payloadHint: "Must be valid JSON; defaults to {} when empty.",
  enqueueSubmit: "Enqueue",
  enqueueSuccess: "Job enqueued.",
  enqueueError: "Enqueue failed — the job could not be sent.",
  payloadInvalid: "Payload is not valid JSON.",
  noKinds: "No job kinds registered.",
};

const queuePtBR: QueueMessages = {
  title: "Tarefas",
  description: paramMessage(
    "pt-BR",
    "{n, plural, =1{{n} execução de tarefa registrada.} other{{n} execuções de tarefa registradas.}}",
    ["n"],
  ),
  queuesTitle: "Filas vinculadas",
  queuesDescription: "Todos os transportes de fila desta implantação, com profundidade aproximada.",
  qColQueue: "Fila",
  qColTransport: "Transporte",
  qColConsumer: "Consumidor",
  qColPending: "Pendentes",
  qColProcessing: "Processando",
  qColDone: "Concluídas",
  qColFailed: "Falhas",
  transportCloudflare: "Cloudflare Queue",
  transportRedis: "Redis",
  transportSqlite: "SQLite (dev)",
  transportUnknown: "Desconhecido",
  consumerInApp: "Worker interno",
  consumerJobsWorker: "Worker de tarefas",
  consumerExternal: "Externo",
  consumerNone: "Nenhum",
  emptyQueuesTitle: "Nenhuma fila vinculada",
  emptyQueuesDescription: "Esta implantação não tem transportes de fila configurados.",
  signalUnavailableTitle: "Sinal indisponível",
  signalUnavailableDescription: "Este sinal não pode ser lido no ambiente atual.",
  runsTitle: "Execuções de tarefas",
  runsDescription: "Últimas linhas da projeção job_runs em todos os transportes.",
  rColId: "Execução",
  rColKind: "Tipo",
  rColStatus: "Status",
  rColError: "Erro",
  rColCreated: "Criada em",
  rColPayloadRef: "Ref. do payload",
  filterKind: "Filtrar por tipo",
  filterStatus: "Filtrar por status",
  kindAll: "Todos os tipos",
  statusAll: "Todos os status",
  runStatusQueued: "Na fila",
  runStatusProcessing: "Processando",
  runStatusDone: "Concluído",
  runStatusFailed: "Falhou",
  emptyRunsTitle: "Nenhuma execução de tarefa",
  emptyRunsDescription: "Tarefas enfileiradas aparecerão aqui quando a projeção as registrar.",
  runsNoMatch: "Nenhuma execução corresponde aos filtros.",
  enqueueTitle: "Enfileirar tarefa de teste",
  enqueueDescription:
    "Enviar um envelope de tarefa pela porta Jobs vinculada — registrado em job_runs.",
  enqueueKind: "Tipo de tarefa",
  selectKind: "Selecione um tipo",
  payloadLabel: "Payload (JSON, opcional)",
  payloadPlaceholder: '{"key": "value"}',
  payloadHint: "Deve ser JSON válido; assume {} quando vazio.",
  enqueueSubmit: "Enfileirar",
  enqueueSuccess: "Tarefa enfileirada.",
  enqueueError: "Falha ao enfileirar — a tarefa não pôde ser enviada.",
  payloadInvalid: "O payload não é JSON válido.",
  noKinds: "Nenhum tipo de tarefa registrado.",
};

const queueEs: QueueMessages = {
  title: "Tareas",
  description: paramMessage(
    "es",
    "{n, plural, =1{{n} ejecución de tarea registrada.} other{{n} ejecuciones de tarea registradas.}}",
    ["n"],
  ),
  queuesTitle: "Colas vinculadas",
  queuesDescription:
    "Todos los transportes de cola de este despliegue, con profundidad aproximada.",
  qColQueue: "Cola",
  qColTransport: "Transporte",
  qColConsumer: "Consumidor",
  qColPending: "Pendientes",
  qColProcessing: "Procesando",
  qColDone: "Completadas",
  qColFailed: "Fallidas",
  transportCloudflare: "Cloudflare Queue",
  transportRedis: "Redis",
  transportSqlite: "SQLite (dev)",
  transportUnknown: "Desconocido",
  consumerInApp: "Worker interno",
  consumerJobsWorker: "Worker de tareas",
  consumerExternal: "Externo",
  consumerNone: "Ninguno",
  emptyQueuesTitle: "Ninguna cola vinculada",
  emptyQueuesDescription: "Este despliegue no tiene transportes de cola configurados.",
  signalUnavailableTitle: "Señal no disponible",
  signalUnavailableDescription: "Esta señal no se puede leer en el entorno actual.",
  runsTitle: "Ejecuciones de tareas",
  runsDescription: "Últimas filas de la proyección job_runs en todos los transportes.",
  rColId: "Ejecución",
  rColKind: "Tipo",
  rColStatus: "Estado",
  rColError: "Error",
  rColCreated: "Creada",
  rColPayloadRef: "Ref. del payload",
  filterKind: "Filtrar por tipo",
  filterStatus: "Filtrar por estado",
  kindAll: "Todos los tipos",
  statusAll: "Todos los estados",
  runStatusQueued: "En cola",
  runStatusProcessing: "Procesando",
  runStatusDone: "Completado",
  runStatusFailed: "Falló",
  emptyRunsTitle: "Ninguna ejecución de tarea",
  emptyRunsDescription: "Las tareas encoladas aparecerán aquí cuando la proyección las registre.",
  runsNoMatch: "Ninguna ejecución coincide con los filtros.",
  enqueueTitle: "Encolar tarea de prueba",
  enqueueDescription:
    "Enviar un envelope de tarea por el puerto Jobs vinculado — queda en job_runs.",
  enqueueKind: "Tipo de tarea",
  selectKind: "Selecciona un tipo",
  payloadLabel: "Payload (JSON, opcional)",
  payloadPlaceholder: '{"key": "value"}',
  payloadHint: "Debe ser JSON válido; usa {} cuando está vacío.",
  enqueueSubmit: "Encolar",
  enqueueSuccess: "Tarea encolada.",
  enqueueError: "Error al encolar — la tarea no se pudo enviar.",
  payloadInvalid: "El payload no es JSON válido.",
  noKinds: "Ningún tipo de tarea registrado.",
};

const QUEUE_CATALOGS: Record<JobLocale, QueueMessages> = {
  en: queueEn,
  "pt-BR": queuePtBR,
  es: queueEs,
};

/** Catalog for a locale tag; unknown tags get the base locale. */
export const queueMessages = (locale: string): QueueMessages =>
  QUEUE_CATALOGS[isJobLocale(locale) ? locale : BASE_LOCALE];
