import type { SubjectId, University } from "./types"

export type SubjectKind = "humanities" | "stem"

export interface UniCourse {
  available: boolean
  courseEn: string
  courseZh: string
  /** Pre-interview or offer-stage admissions test, if any. */
  test?: { name: string; whenEn: string; whenZh: string }
  noTestNoteEn?: string
  noTestNoteZh?: string
  writtenWork: boolean
  typicalAlevel?: string
  typicalIb?: string
  url: string
}

export interface Subject {
  id: SubjectId
  en: string
  zh: string
  kind: SubjectKind
  oxford: UniCourse
  cambridge: UniCourse
  /** Short phrase used in coaching prompts, e.g. what "going beyond the syllabus" looks like. */
  supercurricularEn: string
  supercurricularZh: string
}

const OX_TEST_WHEN_EN = "October, the year before entry (registration usually closes late Sept / early Oct)"
const OX_TEST_WHEN_ZH = "入学前一年 10 月（报名通常在 9 月底 / 10 月初截止）"
const CAM_TEST_WHEN_EN = "October, the year before entry (register in September)"
const CAM_TEST_WHEN_ZH = "入学前一年 10 月（9 月报名）"

export const SUBJECTS: Subject[] = [
  {
    id: "history",
    en: "History",
    zh: "历史",
    kind: "humanities",
    supercurricularEn: "read a few history books in depth, look at primary sources, and form your own view on historians' arguments",
    supercurricularZh: "深入读几本历史著作，接触一手史料，并对史学家的观点形成自己的判断",
    oxford: {
      available: true,
      courseEn: "History",
      courseZh: "历史",
      test: { name: "HAT (History Aptitude Test)", whenEn: OX_TEST_WHEN_EN, whenZh: OX_TEST_WHEN_ZH },
      writtenWork: true,
      typicalAlevel: "AAA",
      typicalIb: "38 (666 at HL)",
      url: "https://www.ox.ac.uk/admissions/undergraduate/courses/course-listing/history",
    },
    cambridge: {
      available: true,
      courseEn: "History",
      courseZh: "历史",
      noTestNoteEn: "No pre-interview test; some colleges set a written assessment at interview",
      noTestNoteZh: "无面试前笔试；部分学院会在面试时安排笔试",
      writtenWork: true,
      typicalAlevel: "A*AA",
      typicalIb: "40–42 (776 at HL)",
      url: "https://www.undergraduate.study.cam.ac.uk/courses/history",
    },
  },
  {
    id: "english",
    en: "English",
    zh: "英语语言文学",
    kind: "humanities",
    supercurricularEn: "read widely across periods, then write closely about a few texts you have genuine opinions on",
    supercurricularZh: "广泛阅读不同时期的作品，再针对少数真正有想法的文本做细读",
    oxford: {
      available: true,
      courseEn: "English Language and Literature",
      courseZh: "英语语言文学",
      noTestNoteEn: "No admissions test; written work required",
      noTestNoteZh: "无笔试；需提交写作样本",
      writtenWork: true,
      typicalAlevel: "AAA",
      typicalIb: "38 (666 at HL)",
      url: "https://www.ox.ac.uk/admissions/undergraduate/courses/course-listing/english-language-and-literature",
    },
    cambridge: {
      available: true,
      courseEn: "English",
      courseZh: "英语",
      noTestNoteEn: "No pre-interview test; some colleges set an assessment at interview",
      noTestNoteZh: "无面试前笔试；部分学院会在面试时安排测试",
      writtenWork: true,
      typicalAlevel: "A*AA",
      typicalIb: "40–42 (776 at HL)",
      url: "https://www.undergraduate.study.cam.ac.uk/courses/english",
    },
  },
  {
    id: "ppe",
    en: "PPE",
    zh: "哲学、政治与经济 (PPE)",
    kind: "humanities",
    supercurricularEn: "engage with an argument in philosophy, politics or economics and test it against real cases",
    supercurricularZh: "选取哲学、政治或经济中的一个论证，用现实案例检验它",
    oxford: {
      available: true,
      courseEn: "Philosophy, Politics and Economics",
      courseZh: "哲学、政治与经济",
      test: { name: "TSA (Thinking Skills Assessment)", whenEn: OX_TEST_WHEN_EN, whenZh: OX_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "AAA",
      typicalIb: "39 (766 at HL)",
      url: "https://www.ox.ac.uk/admissions/undergraduate/courses/course-listing/philosophy-politics-and-economics",
    },
    cambridge: {
      available: false,
      courseEn: "Not offered at Cambridge (closest: HSPS or Economics)",
      courseZh: "剑桥不开设（相近专业：HSPS 或经济学）",
      writtenWork: false,
      url: "https://www.undergraduate.study.cam.ac.uk/courses",
    },
  },
  {
    id: "economics",
    en: "Economics / E&M",
    zh: "经济学 / 经济与管理",
    kind: "humanities",
    supercurricularEn: "take one economic idea further than the syllabus, test it with data, and say where it breaks down",
    supercurricularZh: "把一个经济学概念研究得比课本更深入，用数据检验，并指出它的局限",
    oxford: {
      available: true,
      courseEn: "Economics and Management",
      courseZh: "经济与管理",
      test: { name: "TSA (Thinking Skills Assessment)", whenEn: OX_TEST_WHEN_EN, whenZh: OX_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "A*AA",
      typicalIb: "40 (766 at HL)",
      url: "https://www.ox.ac.uk/admissions/undergraduate/courses/course-listing/economics-and-management",
    },
    cambridge: {
      available: true,
      courseEn: "Economics",
      courseZh: "经济学",
      test: { name: "TMUA (Test of Mathematics for University Admission)", whenEn: CAM_TEST_WHEN_EN, whenZh: CAM_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "A*A*A (A* in Maths)",
      typicalIb: "40–42 (776 at HL, Maths AA HL)",
      url: "https://www.undergraduate.study.cam.ac.uk/courses/economics",
    },
  },
  {
    id: "maths",
    en: "Mathematics",
    zh: "数学",
    kind: "stem",
    supercurricularEn: "work on problems beyond the syllabus and explain which ideas you found genuinely hard or surprising",
    supercurricularZh: "做超纲题目，并说明哪些思想真正让你觉得难或出乎意料",
    oxford: {
      available: true,
      courseEn: "Mathematics",
      courseZh: "数学",
      test: { name: "MAT (Mathematics Admissions Test)", whenEn: OX_TEST_WHEN_EN, whenZh: OX_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "A*A*A (A* in Maths and Further Maths)",
      typicalIb: "40 (766 at HL, 7 in Maths AA HL)",
      url: "https://www.ox.ac.uk/admissions/undergraduate/courses/course-listing/mathematics",
    },
    cambridge: {
      available: true,
      courseEn: "Mathematics",
      courseZh: "数学",
      test: { name: "STEP (offer condition)", whenEn: "June of the entry year, as part of the offer", whenZh: "入学当年 6 月，作为录取条件" },
      writtenWork: false,
      typicalAlevel: "A*A*A + STEP",
      typicalIb: "41–42 (776 at HL) + STEP",
      url: "https://www.undergraduate.study.cam.ac.uk/courses/mathematics",
    },
  },
  {
    id: "computer_science",
    en: "Computer Science",
    zh: "计算机科学",
    kind: "stem",
    supercurricularEn: "build or analyse something non-trivial and connect it to the underlying maths or theory",
    supercurricularZh: "做一个有深度的项目或分析，并联系背后的数学或理论",
    oxford: {
      available: true,
      courseEn: "Computer Science",
      courseZh: "计算机科学",
      test: { name: "MAT (Mathematics Admissions Test)", whenEn: OX_TEST_WHEN_EN, whenZh: OX_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "A*AA (A* in Maths, Further Maths or CS)",
      typicalIb: "39 (766 at HL, 7 in Maths AA HL)",
      url: "https://www.ox.ac.uk/admissions/undergraduate/courses/course-listing/computer-science",
    },
    cambridge: {
      available: true,
      courseEn: "Computer Science",
      courseZh: "计算机科学",
      test: { name: "TMUA (Test of Mathematics for University Admission)", whenEn: CAM_TEST_WHEN_EN, whenZh: CAM_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "A*A*A",
      typicalIb: "40–42 (776 at HL)",
      url: "https://www.undergraduate.study.cam.ac.uk/courses/computer-science",
    },
  },
  {
    id: "physics",
    en: "Physics / Natural Sciences",
    zh: "物理 / 自然科学",
    kind: "stem",
    supercurricularEn: "go beyond the syllabus on one area of physics and show how you reasoned through a hard problem",
    supercurricularZh: "在物理某个领域超越课本，展示你如何推理解决一道难题",
    oxford: {
      available: true,
      courseEn: "Physics",
      courseZh: "物理",
      test: { name: "PAT (Physics Aptitude Test)", whenEn: OX_TEST_WHEN_EN, whenZh: OX_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "A*AA (A* in Physics or Maths)",
      typicalIb: "39 (766 at HL)",
      url: "https://www.ox.ac.uk/admissions/undergraduate/courses/course-listing/physics",
    },
    cambridge: {
      available: true,
      courseEn: "Natural Sciences (Physical)",
      courseZh: "自然科学（物理方向）",
      test: { name: "ESAT (Engineering and Science Admissions Test)", whenEn: CAM_TEST_WHEN_EN, whenZh: CAM_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "A*A*A",
      typicalIb: "40–42 (776 at HL)",
      url: "https://www.undergraduate.study.cam.ac.uk/courses/natural-sciences",
    },
  },
  {
    id: "engineering",
    en: "Engineering",
    zh: "工程",
    kind: "stem",
    supercurricularEn: "design, build or analyse something and explain the trade-offs and the physics behind it",
    supercurricularZh: "设计、制作或分析一个东西，解释其中的权衡取舍和物理原理",
    oxford: {
      available: true,
      courseEn: "Engineering Science",
      courseZh: "工程科学",
      test: { name: "PAT (Physics Aptitude Test)", whenEn: OX_TEST_WHEN_EN, whenZh: OX_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "A*A*A (in Maths, Physics and one other)",
      typicalIb: "40 (776 at HL)",
      url: "https://www.ox.ac.uk/admissions/undergraduate/courses/course-listing/engineering-science",
    },
    cambridge: {
      available: true,
      courseEn: "Engineering",
      courseZh: "工程",
      test: { name: "ESAT (Engineering and Science Admissions Test)", whenEn: CAM_TEST_WHEN_EN, whenZh: CAM_TEST_WHEN_ZH },
      writtenWork: false,
      typicalAlevel: "A*A*A",
      typicalIb: "40–42 (776 at HL)",
      url: "https://www.undergraduate.study.cam.ac.uk/courses/engineering",
    },
  },
]

export function getSubject(id: SubjectId): Subject {
  return SUBJECTS.find((s) => s.id === id) ?? SUBJECTS[0]
}

export function getCourse(id: SubjectId, uni: University): UniCourse {
  return getSubject(id)[uni]
}

export const UNI_NAMES: Record<University, { en: string; zh: string }> = {
  oxford: { en: "Oxford", zh: "牛津" },
  cambridge: { en: "Cambridge", zh: "剑桥" },
}
