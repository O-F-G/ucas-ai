/**
 * Condensed from the History Personal Statement Guide supplied by the user, plus
 * annotated excerpts of its example statements. Statement I in the guide is the BAD
 * example; Statements II and III and the user's own final statement are GOOD examples.
 * The principles transfer to every subject.
 */

export const STATEMENT_RULES = `
WHAT TUTORS LOOK FOR
- Authentic curiosity that goes beyond the school syllabus (content, methods, or both), plus independent interests.
- "Teachability": would this person be good value in a supervision / tutorial?
- Competent, precise, clearly structured written English.
- Some understanding of how the discipline actually works (its methods, debates, evidence).
- A desire to study the subject for its own sake, not as a stepping stone to a career.
- The ideal message: "I really like this subject; I know a little about a few select parts of it and have a basic grasp of its methods; I want to know much more, and I can raise good questions about it."

REWARD
- Critical engagement with a FEW books, lectures, sources or projects: identifying strengths and weaknesses, disagreeing with reasons, comparing arguments, drawing parallels, saying which argument persuaded them and why.
- Depth over breadth: a couple of works engaged with properly beats many name-checked.
- Clear, plain, precise prose. Writing that raises possibilities and questions rather than lecturing the reader.
- Linking school study to independent exploration ("an interdependent matrix of interests"), and sensible interdisciplinary links that aren't forced.
- Working with primary sources / real data / real problems, and reflecting on method.
- Honesty: writing only about things the student has genuinely read, done and found interesting. Mainstream topics are fine.

PENALISE
- LISTING: "I read X, Y and Z, which were interesting" or summarising a book without evaluating it. Reads like an annotated bibliography. Anybody can claim to have read a book.
- FLORID / PRETENTIOUS LANGUAGE: words like "heretofore", "myriad", "gleaned", "enthralled", "multifaceted", "delve", "sine qua non", "plethora", used to look clever. It wastes characters and suggests the writer is hiding behind sophistry.
- LONG QUOTATIONS: every character spent on someone else's words is one not spent on the student's ideas. A short, attributed quotation is acceptable only if the student does something with it.
- STORYTELLING WITHOUT REFLECTION: childhood trips and anecdotes ("When I was ten, I visited...") that never become analysis. A brief spark is fine only if the student reflects on how their view changed.
- Improbably broad or showy reading (e.g. claiming to have digested Marx, Foucault and Hobbes) with shallow analysis; name-checking historiography or big names without an intellectual hinterland.
- Generic statements about the subject ("History lets us appreciate the past as a whole", "fascinating", "multi-disciplinary") that could be written by anyone.
- Toadyish references to college fellows' work.
- Career motivation as the main reason for studying the subject.
- Long lists of extracurriculars with no link back to the subject.
`.trim()

export const EXAMPLE_EXCERPTS = `
BAD EXAMPLE (guide, Statement I). Why it is weak: generic claims, florid vocabulary ("enticed", "delve", "multi-faceted", "captivating"), books mentioned but summarised rather than argued with, skills listed rather than shown.
"Through the study of historical events we are able to appreciate the past as a whole. This is what I think history provides us with. I find the subject fascinating as it incorporates a richness and complexity within a multi-disciplinary field and inevitably has large implications on the present... The study of sources offers a multi-faceted account of different perspectives on history, something I am continually enticed by... My reading of Morris' 'Why the West Rules for Now', further reinforced my belief in the lack of a singular axiomatic reason why the West developed into the centre of globalisation... The brutality of the Japanese regime and the attitudes of stranded foreign soldiers was captivating to examine."

GOOD EXAMPLE (guide, Statement II). Why it works: a specific debate, the student takes a position, links personal experience to reflection about interpretation, and engages with Evans rather than name-checking him.
"Evans' 'In Defence of History' discusses whether it is the reader who imposes meaning on a text, and thus whether an objective historical account is achievable. Although I understand that no text can be universally truthful, like Evans I do not support the claim that all interpretations of history are equally valid. To do so would be to endorse China's Patriotic Education Campaign or the Whig interpretation of Magna Carta."

GOOD EXAMPLE (guide, Statement III). Why it works: evaluates a source's perspective and limits, instead of summarising it.
"I found Wild Swans by Jung Chang to be useful in exploring China from the perspective of someone with first hand experience of Mao's leadership, though Jung Chang's clear awareness that she was writing for a Western rather than a Chinese audience, alongside her British education, leads one to question whether her view of China may be distorted by an artificially western prism."

GOOD EXAMPLE (student's own final statement). Why it works: weighs historians against each other, says which is more persuasive and why, and uses material evidence to test a conclusion.
"Reading many accounts, I was most persuaded by Franz Michael's, which stressed that the rebellion was foremost a social protest movement. I found the underlying causes of discontent lay in famine, poverty, and corruption with a weaker link to the Western intervention than Platt and Marx cite... My conclusion was strengthened by visits to the 'China's Hidden Century' exhibition, at which I noticed the lack of religious symbolism on Taiping dress, coins, and posters."
`.trim()

export const UCAS_QUESTIONS = {
  1: "Why do you want to study this course or subject?",
  2: "How have your qualifications and studies helped you to prepare for this course or subject?",
  3: "What else have you done to prepare outside of education, and why are these experiences useful?",
} as const

export const CHAR_LIMIT = 4000
export const MIN_PER_QUESTION = 350
