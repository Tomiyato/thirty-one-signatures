// One real procedure: outgoing academic mobility for a master's student.
// Roles and sheets come from a real 2025 packet. No names, rooms or hours are stored.
export type Text = { en: string; ru: string; kk: string }

export const SHEETS = {
  application: { en: 'Application to the rector', ru: 'Заявление ректору', kk: 'Ректордың атына өтініш' },
  schedule: { en: 'Study schedule', ru: 'График обучения', kk: 'Оқу кестесі' },
  agreementEn: { en: 'Learning agreement, English', ru: 'Соглашение на обучение, английский', kk: 'Оқу келісімі, ағылшынша' },
  agreementRu: { en: 'Learning agreement, Russian', ru: 'Соглашение на обучение, русский', kk: 'Оқу келісімі, орысша' },
  plan: { en: 'Individual study plan', ru: 'Индивидуальный учебный план', kk: 'Жеке оқу жоспары' },
  deptMinutes: { en: 'Department meeting extract', ru: 'Выписка из протокола кафедры', kk: 'Кафедра мәжілісінің хаттамасынан көшірме' },
  councilMinutes: { en: 'Academic council extract', ru: 'Выписка из протокола Учёного совета', kk: 'Ғылыми кеңес хаттамасынан көшірме' },
} satisfies Record<string, Text>
export type SheetId = keyof typeof SHEETS

export const OFFICES = {
  head: { en: 'Head of department', ru: 'Заведующий кафедрой', kk: 'Кафедра меңгерушісі' },
  viceDean: { en: 'Vice dean for research and international cooperation', ru: 'Замдекана по науке и международному сотрудничеству', kk: 'Ғылыми-инновациялық қызмет және халықаралық ынтымақтастық жөніндегі декан орынбасары' },
  dean: { en: 'Dean', ru: 'Декан', kk: 'Факультет деканы' },
  deptSecretary: { en: 'Department secretary', ru: 'Секретарь кафедры', kk: 'Кафедра хатшысы' },
  councilSecretary: { en: 'Academic council secretary', ru: 'Учёный секретарь совета', kk: 'Ғылыми кеңестің ғалым хатшысы' },
  adviser: { en: 'Academic adviser', ru: 'Эдвайзер', kk: 'Эдвайзер' },
  teacherA: { en: 'Teacher of remote course 1', ru: 'Преподаватель дистанционной дисциплины 1', kk: '1-қашықтан оқытылатын пәннің оқытушысы' },
  teacherB: { en: 'Teacher of remote course 2', ru: 'Преподаватель дистанционной дисциплины 2', kk: '2-қашықтан оқытылатын пәннің оқытушысы' },
  registrar: { en: 'Registrar', ru: 'Офис регистратора', kk: 'Тіркеуші кеңсесі' },
  intlCoordinator: { en: 'University mobility coordinator', ru: 'Координатор мобильности вуза', kk: 'Университеттің ұтқырлық үйлестірушісі' },
  digital: { en: 'Academic and digital innovation office', ru: 'Офис академических и цифровых инноваций', kk: 'Академиялық және цифрлық инновациялар кеңсесі' },
  process: { en: 'Educational process office', ru: 'Офис организации образовательного процесса', kk: 'Білім беру үдерісін ұйымдастыру кеңсесі' },
  academic: { en: 'Academic affairs department', ru: 'Департамент по академическим вопросам', kk: 'Академиялық мәселелер жөніндегі департамент' },
  staff: { en: 'Research staff training office', ru: 'Управление подготовки научных кадров', kk: 'Ғылыми кадрларды даярлау және аттестаттау басқармасы' },
  science: { en: 'Science and innovation department', ru: 'Департамент науки и инноваций', kk: 'Ғылым және инновациялық қызмет жөніндегі департамент' },
  infosec: { en: 'Information security sector', ru: 'Сектор защиты информации', kk: 'Ақпаратты қорғау жөніндегі сектор' },
  planning: { en: 'Planning and economics office', ru: 'Планово-экономический отдел', kk: 'Жоспарлау-экономикалық бөлімі' },
  accounting: { en: 'Accounting', ru: 'Бухгалтерия', kk: 'Бухгалтерия' },
} satisfies Record<string, Text>
export type OfficeId = keyof typeof OFFICES

/** `lines` counts signature lines: an adviser may sign two rows of one table. */
export type Signature = { id: string; sheet: SheetId; office: OfficeId; lines: number; after: string[] }

const id = (sheet: SheetId, office: OfficeId) => `${sheet}:${office}`
const sig = (sheet: SheetId, office: OfficeId, after: string[] = [], lines = 1): Signature =>
  ({ id: id(sheet, office), sheet, office, lines, after })

const headApp = id('application', 'head')
const viceApp = id('application', 'viceDean')
const deanApp = id('application', 'dean')

// The student confirmed one strict order: the three faculty signatures on the application,
// then everybody else on that sheet in any order. Nothing else is assumed to be ordered.
export const SIGNATURES: Signature[] = [
  sig('application', 'head'),
  sig('application', 'viceDean', [headApp]),
  sig('application', 'dean', [viceApp]),
  ...(['digital', 'process', 'academic', 'staff', 'science', 'infosec', 'planning', 'accounting'] as const)
    .map((o) => sig('application', o, [deanApp])),
  sig('schedule', 'teacherA'), sig('schedule', 'teacherB'), sig('schedule', 'adviser', [], 2),
  sig('schedule', 'head'), sig('schedule', 'dean'),
  sig('schedule', 'digital'), sig('schedule', 'process'), sig('schedule', 'academic'),
  sig('agreementEn', 'viceDean'), sig('agreementRu', 'viceDean'),
  sig('agreementEn', 'intlCoordinator'), sig('agreementRu', 'intlCoordinator'),
  sig('plan', 'dean'), sig('plan', 'adviser'), sig('plan', 'registrar'),
  sig('deptMinutes', 'head'), sig('deptMinutes', 'deptSecretary'),
  sig('councilMinutes', 'dean'), sig('councilMinutes', 'councilSecretary'),
]

/** Extracts exist only after a meeting has been held. In the real packet one of them took a month. */
export const MEETING_SHEETS: SheetId[] = ['deptMinutes', 'councilMinutes']

// The first four are why the real packet was sent back.
export const REASONS = {
  dates: { en: 'Dates differ between sheets', ru: 'Даты в листах не совпадают', kk: 'Парақтардағы күндер сәйкес емес' },
  credits: { en: 'Credits do not add up', ru: 'Не сходятся кредиты', kk: 'Кредит саны сәйкес емес' },
  courses: { en: 'Too few courses for credit transfer', ru: 'Мало предметов на перезачёт', kk: 'Қайта есептелетін пән аз' },
  damaged: { en: 'Stained or damaged paper', ru: 'Лист испачкан или повреждён', kk: 'Парақ кірлеген немесе бүлінген' },
  wording: { en: 'Wrong wording or course name', ru: 'Не та формулировка или название дисциплины', kk: 'Тұжырым немесе пән атауы дұрыс емес' },
  form: { en: 'Outdated or wrong form', ru: 'Старый или не тот бланк', kk: 'Бланк ескі немесе басқа үлгіде' },
  missingSheet: { en: 'A sheet or attachment is missing', ru: 'Не хватает листа или приложения', kk: 'Парақ немесе қосымша жетіспейді' },
  missingSignature: { en: 'Another signature was needed first', ru: 'Сначала нужна другая подпись', kk: 'Алдымен басқа қол қойылуы керек' },
  translation: { en: 'Translation problem', ru: 'Ошибка в переводе', kk: 'Аудармада қате бар' },
} satisfies Record<string, Text>
export type ReasonId = keyof typeof REASONS
